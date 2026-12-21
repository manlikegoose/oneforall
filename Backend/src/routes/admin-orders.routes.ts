
import { Router } from "express";
import { requireAdmin } from "../middleware/auth.js";
import { prisma } from "../lib/prisma.js";
import { OrderStatus } from "@prisma/client";

const router = Router();

router.use(requireAdmin);

// List all orders
router.get("/", async (_req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      include: {
        items: {
          include: {
            product: {
              select: {
                name: true,
              },
            },
          },
        },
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

    if (
      typeof status !== "string" ||
      !allowedStatuses.includes(status)
    ) {
      res.status(400).json({ message: "Invalid order status." });
      return;
    }

    const result = await prisma.$transaction(async (tx) => {
      const existingOrder = await tx.order.findUnique({
        where: { id: req.params.id },
        include: {
          items: true,
          payments: true,
        },
      });

      if (!existingOrder) {
        return {
          error: "NOT_FOUND",
          message: "Order not found.",
        };
      }

      if (existingOrder.status === status) {
        return {
          order: existingOrder,
          unchanged: true,
        };
      }

      if (
        existingOrder.status === "CANCELLED" ||
        existingOrder.status === "DELIVERED"
      ) {
        return {
          error: "CONFLICT",
          message: "This order can no longer be changed.",
        };
      }

      // Cancellation is only permitted before an M-Pesa
      // payment request has been initiated.
      if (status === "CANCELLED") {
        if (existingOrder.status !== "PENDING") {
          return {
            error: "CONFLICT",
            message:
              "Only pending orders can be cancelled through this action.",
          };
        }

        const payment = existingOrder.payments.find(
          (item) => item.provider === "MPESA",
        );

        if (
          !payment ||
          payment.status !== "PENDING" ||
          payment.stkRequestedAt !== null ||
          payment.checkoutRequestId !== null
        ) {
          return {
            error: "CONFLICT",
            message:
              "This order has an active or completed payment process. It cannot be cancelled here.",
          };
        }

        // Claim the cancellation first. Only the request that
        // successfully changes PENDING to CANCELLED restores stock.
        const updated = await tx.order.updateMany({
          where: {
            id: existingOrder.id,
            status: "PENDING",
          },
          data: {
            status: "CANCELLED",
          },
        });

        if (updated.count !== 1) {
          return {
            error: "CONFLICT",
            message:
              "The order was changed by another request. Refresh and try again.",
          };
        }

        // Restore each product's reserved stock exactly once.
        for (const item of existingOrder.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: {
              stock: {
                increment: item.quantity,
              },
            },
          });
        }

        const order = await tx.order.findUnique({
          where: { id: existingOrder.id },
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
        });

        return { order };
      }

      // Only successfully paid orders can enter fulfilment.
      if (
        status === "CONFIRMED" ||
        status === "PROCESSING" ||
        status === "SHIPPED" ||
        status === "DELIVERED"
      ) {
        const hasSuccessfulPayment =
          existingOrder.payments.some(
            (payment) => payment.status === "SUCCESSFUL",
          );

        if (!hasSuccessfulPayment) {
          return {
            error: "CONFLICT",
            message:
              "Payment must be confirmed before this order can enter fulfilment.",
          };
        }
      }

      // Enforce the normal fulfilment sequence.
      const nextStatus: Record<string, string> = {
        PENDING: "CONFIRMED",
        CONFIRMED: "PROCESSING",
        PROCESSING: "SHIPPED",
        SHIPPED: "DELIVERED",
      };

      if (nextStatus[existingOrder.status] !== status) {
        return {
          error: "CONFLICT",
          message:
            `Invalid status transition from ${existingOrder.status} to ${status}.`,
        };
      }

      // Conditional update protects against concurrent admin changes.
      const updated = await tx.order.updateMany({
        where: {
          id: existingOrder.id,
          status: existingOrder.status,
        },
        data: { status: status as OrderStatus },
      });

      if (updated.count !== 1) {
        return {
          error: "CONFLICT",
          message:
            "The order was changed by another request. Refresh and try again.",
        };
      }

      const order = await tx.order.findUnique({
        where: { id: existingOrder.id },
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
      });

      return { order };
    });

    if ("error" in result) {
      const statusCode =
        result.error === "NOT_FOUND" ? 404 : 409;

      res.status(statusCode).json({
        message: result.message,
      });
      return;
    }

    res.json({
      message: result.unchanged
        ? "Order status is unchanged."
        : "Order status updated.",
      order: result.order,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
