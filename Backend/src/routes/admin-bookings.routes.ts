
import { Router } from "express";
import { requireAdmin } from "../middleware/auth.js";
import { prisma } from "../lib/prisma.js";

const router = Router();

router.use(requireAdmin);

// List all consultation bookings
router.get("/", async (_req, res, next) => {
  try {
    const bookings = await prisma.booking.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json({ bookings });
  } catch (error) {
    next(error);
  }
});

// Update booking status
router.patch("/:id/status", async (req, res, next) => {
  try {
    const { status } = req.body;

    const allowedStatuses = [
      "PENDING",
      "CONFIRMED",
      "COMPLETED",
      "CANCELLED",
    ];

    if (!allowedStatuses.includes(status)) {
      res.status(400).json({ message: "Invalid booking status." });
      return;
    }

    const existing = await prisma.booking.findUnique({
      where: { id: req.params.id },
    });

    if (!existing) {
      res.status(404).json({ message: "Booking not found." });
      return;
    }

    const booking = await prisma.booking.update({
      where: { id: req.params.id },
      data: { status },
    });

    res.json({
      message: "Booking status updated.",
      booking,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
