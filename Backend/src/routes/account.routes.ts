
import { Router, type Request, type Response } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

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
      orderBy: { createdAt: "desc" },
    });

    return res.json({ bookings });
  } catch (error) {
    console.error("Customer bookings error:", error);

    return res.status(500).json({
      message: "Could not retrieve your bookings.",
    });
  }
});

export default router;
