import { Router, type Request, type Response } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/:orderId", async (req: Request, res: Response) => {
  try {
    const userId = res.locals.user?.id;
    const orderId = req.params.orderId;

    if (!userId) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    if (typeof orderId !== "string" || !orderId.trim()) {
      return res.status(400).json({
        message: "Invalid order ID.",
      });
    }

    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        userId,
      },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        total: true,
        payments: {
          where: {
            provider: "POCHI",
          },
          orderBy: {
            createdAt: "desc",
          },
          take: 1,
          select: {
            status: true,
            amount: true,
            createdAt: true,
            providerReference: true,
            payerPhone: true,
          },
        },
      },
    });

    if (!order) {
      return res.status(404).json({
        message: "Order not found.",
      });
    }

    const payment = order.payments[0];

    return res.json({
      orderId: order.id,
      orderNumber: order.orderNumber,
      orderStatus: order.status,
      paymentStatus: payment?.status ?? "PENDING",
      amount: payment?.amount.toString() ?? order.total.toString(),
      submitted: Boolean(payment?.providerReference),
    });
  } catch (error) {
    console.error("Payment status error:", error);

    return res.status(500).json({
      message: "Could not retrieve payment status.",
    });
  }
});

export default router;
