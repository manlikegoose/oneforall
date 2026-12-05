
import { Router } from "express";
import { requireAdmin } from "../middleware/auth.js";
import { prisma } from "../lib/prisma.js";

const router = Router();

router.use(requireAdmin);

// List all orders
router.get("/", async (_req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      include: {
        items: true,
        payments: true,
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

    res.json({ orders });
  } catch (error) {
    next(error);
  }
});

// Update order status
router.patch("/:id/status", async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowedStatuses = [
      "PENDING",
      "CONFIRMED",
      "PROCESSING",
      "SHIPPED",
      "DELIVERED",
      "CANCELLED",
    ];

    if (!allowedStatuses.includes(status)) {
      res.status(400).json({ message: "Invalid order status." });
      return;
    }

    const existingOrder = await prisma.order.findUnique({
      where: { id: req.params.id },
    });

    if (!existingOrder) {
      res.status(404).json({ message: "Order not found." });
      return;
    }

    const order = await prisma.order.update({
      where: { id: req.params.id },
      data: { status },
    });

    res.json({ message: "Order status updated.", order });
  } catch (error) {
    next(error);
  }
});

export default router;
