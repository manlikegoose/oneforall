
import { Router, type Request, type Response } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

const ALLOWED_TIMES = ["09:00", "11:00", "13:00", "15:00"] as const;
const CONSULTATION_DURATION_MINUTES = 90;
const NAIROBI_OFFSET = "+03:00";

// Customer order history
router.get("/orders", async (req: Request, res: Response) => {
  try {
    const userId = res.locals.user?.id;

    if (!userId) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    const orders = await prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                images: {
                  where: { isCover: true },
                  take: 1,
                  select: { url: true, altText: true },
                },
              },
            },
          },
        },
        payments: {
          where: { provider: "MPESA" },
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            status: true,
            provider: true,
            createdAt: true,
          },
        },
      },
    });

    return res.json({ orders });
  } catch (error) {
    console.error("Customer orders error:", error);

    return res.status(500).json({
      message: "Could not retrieve your orders.",
    });
  }
});

// Customer booking history
router.get("/bookings", async (req: Request, res: Response) => {
  try {
    const userId = res.locals.user?.id;

    if (!userId) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    const bookings = await prisma.booking.findMany({
      where: { userId },
      orderBy: { startsAt: "asc" },
    });

    return res.json({ bookings });
  } catch (error) {
    console.error("Customer bookings error:", error);

    return res.status(500).json({
      message: "Could not retrieve your bookings.",
    });
  }
});

// Create a studio consultation booking
router.post("/bookings", async (req: Request, res: Response, next) => {
  try {
    const userId = res.locals.user?.id;

    if (!userId) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    const {
      date,
      time,
      phone,
      projectLocation,
      projectDetails,
    } = req.body ?? {};

    if (
      typeof date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
      return res.status(400).json({
        message: "Please provide a valid appointment date.",
      });
    }

    const [year, month, day] = date.split("-").map(Number);
    const calendarCheck = new Date(Date.UTC(year, month - 1, day));

    if (
      calendarCheck.getUTCFullYear() !== year ||
      calendarCheck.getUTCMonth() !== month - 1 ||
      calendarCheck.getUTCDate() !== day
    ) {
      return res.status(400).json({
        message: "Please provide a valid calendar date.",
      });
    }

    if (
      typeof time !== "string" ||
      !ALLOWED_TIMES.includes(time as (typeof ALLOWED_TIMES)[number])
    ) {
      return res.status(400).json({
        message: "Please select one of the available consultation times.",
      });
    }

    if (typeof phone !== "string" || !phone.trim() || phone.length > 200) {
      return res.status(400).json({
        message: "Please provide a valid phone number.",
      });
    }

    if (
      typeof projectDetails !== "string" ||
      projectDetails.trim().length < 10 ||
      projectDetails.length > 5000
    ) {
      return res.status(400).json({
        message: "Please provide project details (at least 10 characters).",
      });
    }

    if (
      projectLocation !== undefined &&
      (typeof projectLocation !== "string" || projectLocation.length > 200)
    ) {
      return res.status(400).json({
        message: "Please provide a valid project location.",
      });
    }

    // Nairobi uses UTC+3. The client never supplies the actual start/end timestamps.
    const startsAt = new Date(`${date}T${time}:00${NAIROBI_OFFSET}`);

    if (Number.isNaN(startsAt.getTime()) || startsAt.getTime() <= Date.now()) {
      return res.status(400).json({
        message: "Please select a future appointment time.",
      });
    }

    const endsAt = new Date(
      startsAt.getTime() + CONSULTATION_DURATION_MINUTES * 60 * 1000
    );

    const notes = [
      "Studio Consultation — 90 minutes",
      `Customer phone: ${phone.trim()}`,
      projectLocation?.trim()
        ? `Project location: ${projectLocation.trim()}`
        : null,
      `Project details: ${projectDetails.trim()}`,
    ]
      .filter(Boolean)
      .join("\n\n");

    // Lock this exact slot while checking and creating the booking.
    // This prevents two simultaneous requests from reserving the same slot.
    const booking = await prisma.$transaction(async (tx) => {
      const lockKey = `oneforall-consultation:${startsAt.toISOString()}`;

      await tx.$queryRaw`
        SELECT pg_advisory_xact_lock(hashtext(${lockKey}))
      `;

      const existingBooking = await tx.booking.findFirst({
        where: {
          status: {
            in: ["PENDING", "CONFIRMED"],
          },
          startsAt: {
            lt: endsAt,
          },
          endsAt: {
            gt: startsAt,
          },
        },
        select: { id: true },
      });

      if (existingBooking) {
        return null;
      }

      return tx.booking.create({
        data: {
          userId,
          startsAt,
          endsAt,
          notes,
        },
      });
    });

    if (!booking) {
      return res.status(409).json({
        message: "That appointment slot has already been reserved. Please choose another time.",
      });
    }

    return res.status(201).json({
      message: "Your consultation booking request has been received.",
      booking,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
