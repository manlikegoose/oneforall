
import { Router } from "express";
import {
  OrderStatus,
  PaymentStatus,
} from "@prisma/client";

import { requireAdmin } from "../middleware/auth.js";
import { prisma } from "../lib/prisma.js";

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
      orderBy: {
        createdAt: "desc",
      },
    });

    res.json({ orders });
  } catch (error) {
    next(error);
  }
});

// Manually verify or reject a submitted Pochi payment
router.patch(
  "/:orderId/payments/:paymentId/verify",
  async (req, res) => {
    try {
      const { orderId, paymentId } = req.params;
      const { decision } = req.body as {
        decision?: string;
      };

      if (
        decision !== "SUCCESSFUL" &&
        decision !== "FAILED"
      ) {
        res.status(400).json({
          message: "Decision must be SUCCESSFUL or FAILED.",
        });
        return;
      }

      const result = await prisma.$transaction(async (tx) => {
        const payment = await tx.payment.findFirst({
          where: {
            id: paymentId,
            orderId,
            provider: "POCHI",
          },
          include: {
            order: true,
          },
        });

        if (!payment) {
          return { error: "NOT_FOUND" as const };
        }

        if (!payment.providerReference || !payment.payerPhone) {
          return { error: "NOT_SUBMITTED" as const };
        }

        if (payment.status !== "PENDING") {
          return { error: "ALREADY_REVIEWED" as const };
        }

        if (payment.order.status !== "PENDING") {
          return { error: "ORDER_CHANGED" as const };
        }

        const updated = await tx.payment.updateMany({
          where: {
            id: payment.id,
            status: "PENDING",
            provider: "POCHI",
            providerReference: payment.providerReference,
          },
          data: {
            status: decision as PaymentStatus,
          },
        });

        if (updated.count !== 1) {
          return { error: "ALREADY_REVIEWED" as const };
        }

        const verifiedPayment = await tx.payment.findUnique({
          where: { id: payment.id },
        });

        return { payment: verifiedPayment };
      });

      if ("error" in result) {
        let message = "Unable to verify payment.";
        let statusCode = 409;

        switch (result.error) {
          case "NOT_FOUND":
            message = "Pochi payment not found.";
            statusCode = 404;
            break;
          case "NOT_SUBMITTED":
            message = "The customer has not submitted payment details.";
            break;
          case "ALREADY_REVIEWED":
            message = "This payment has already been reviewed.";
            break;
          case "ORDER_CHANGED":
            message = "This order is no longer pending.";
            break;
        }

        res.status(statusCode).json({ message });
        return;
      }

      res.json({
        message:
          decision === "SUCCESSFUL"
            ? "Payment verified successfully."
            : "Payment marked as unsuccessful.",
        payment: result.payment,
      });
    } catch (error) {
      console.error("Pochi verification error:", error);

      res.status(500).json({
        message: "Unable to verify payment.",
      });
    }
  },
);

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
      res.status(400).json({
        message: "Invalid order status.",
      });
      return;
    }

    const result = await prisma.$transaction(async (tx) => {
      const existingOrder = await tx.order.findUnique({
        where: {
          id: req.params.id,
        },
        include: {
          items: true,
          payments: true,
        },
      });

      if (!existingOrder) {
        return {
          error: "NOT_FOUND" as const,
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
          error: "CONFLICT" as const,
          message: "This order can no longer be changed.",
        };
      }

      // Cancel only before either payment method has been initiated.
      if (status === "CANCELLED") {
        if (existingOrder.status !== "PENDING") {
          return {
            error: "CONFLICT" as const,
            message:
              "Only pending orders can be cancelled through this action.",
          };
        }

        const paymentStarted =
          existingOrder.payments.length === 0 ||
          existingOrder.payments.some(
            (payment) =>
              payment.status !== "PENDING" ||
              payment.providerReference !== null ||
              payment.stkRequestedAt !== null ||
              payment.checkoutRequestId !== null,
          );

        if (paymentStarted) {
          return {
            error: "CONFLICT" as const,
            message:
              "This order has an active or completed payment process. It cannot be cancelled here.",
          };
        }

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
            error: "CONFLICT" as const,
            message:
              "The order was changed by another request. Refresh and try again.",
          };
        }

        // Restore reserved stock exactly once.
        for (const item of existingOrder.items) {
          await tx.product.update({
            where: {
              id: item.productId,
            },
            data: {
              stock: {
                increment: item.quantity,
              },
            },
          });
        }

        const order = await tx.order.findUnique({
          where: {
            id: existingOrder.id,
          },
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

      // When admin selects CONFIRMED, their action represents
      // manual verification of a submitted Pochi transaction.
      if (status === "CONFIRMED") {
        const hasSuccessfulPayment =
          existingOrder.payments.some(
            (payment) => payment.status === "SUCCESSFUL",
          );

        if (!hasSuccessfulPayment) {
          const submittedPochiPayments =
            existingOrder.payments.filter(
              (payment) =>
                payment.provider === "POCHI" &&
                payment.status === "PENDING" &&
                Boolean(payment.providerReference) &&
                Boolean(payment.payerPhone),
            );

          if (submittedPochiPayments.length !== 1) {
            return {
              error: "CONFLICT" as const,
              message:
                "A submitted Pochi payment is required. Check the transaction details before confirming this order.",
            };
          }

          const pochiPayment = submittedPochiPayments[0];

          // Mark payment successful as part of the same transaction.
          const paymentUpdated = await tx.payment.updateMany({
            where: {
              id: pochiPayment.id,
              orderId: existingOrder.id,
              provider: "POCHI",
              status: "PENDING",
              providerReference: pochiPayment.providerReference,
              payerPhone: pochiPayment.payerPhone,
            },
            data: {
              status: "SUCCESSFUL",
            },
          });

          if (paymentUpdated.count !== 1) {
            return {
              error: "CONFLICT" as const,
              message:
                "The payment was changed by another request. Refresh and check again.",
            };
          }
        }
      }

      // All fulfilment statuses require a successful payment.
      if (
        status === "CONFIRMED" ||
        status === "PROCESSING" ||
        status === "SHIPPED" ||
        status === "DELIVERED"
      ) {
        const hasSuccessfulPayment =
          existingOrder.payments.some(
            (payment) => payment.status === "SUCCESSFUL",
          ) ||
          status === "CONFIRMED" &&
          existingOrder.payments.some(
            (payment) =>
              payment.provider === "POCHI" &&
              payment.status === "PENDING" &&
              Boolean(payment.providerReference) &&
              Boolean(payment.payerPhone),
          );

        if (!hasSuccessfulPayment) {
          return {
            error: "CONFLICT" as const,
            message:
              "Payment must be verified before this order can enter fulfilment.",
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
          error: "CONFLICT" as const,
          message:
            `Invalid status transition from ${existingOrder.status} to ${status}.`,
        };
      }

      const updated = await tx.order.updateMany({
        where: {
          id: existingOrder.id,
          status: existingOrder.status,
        },
        data: {
          status: status as OrderStatus,
        },
      });

      if (updated.count !== 1) {
        return {
          error: "CONFLICT" as const,
          message:
            "The order was changed by another request. Refresh and try again.",
        };
      }

      const order = await tx.order.findUnique({
        where: {
          id: existingOrder.id,
        },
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
      res.status(
        result.error === "NOT_FOUND" ? 404 : 409,
      ).json({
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
