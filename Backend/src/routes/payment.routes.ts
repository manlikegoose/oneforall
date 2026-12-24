
import { Router, type Request, type Response } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { normalizeMpesaPhone } from "../lib/mpesa.js";

const router = Router();

router.use(requireAuth);

// Customer submits the M-PESA transaction code after paying via Pochi.
router.post("/pochi/submit", async (req: Request, res: Response) => {
  try {
    const userId = res.locals.user?.id;
    const { orderId, phone, transactionCode } = req.body as {
      orderId?: string;
      phone?: string;
      transactionCode?: string;
    };

    if (!userId) {
      return res.status(401).json({ message: "Authentication required." });
    }

    if (
      typeof orderId !== "string" ||
      typeof phone !== "string" ||
      typeof transactionCode !== "string"
    ) {
      return res.status(400).json({
        message: "Order, phone number and transaction code are required.",
      });
    }

    const normalizedPhone = normalizeMpesaPhone(phone);
    const code = transactionCode.trim().toUpperCase();

    if (!normalizedPhone) {
      return res.status(400).json({
        message: "Enter a valid Kenyan M-PESA phone number.",
      });
    }

    if (!/^[A-Z0-9]{8,12}$/.test(code)) {
      return res.status(400).json({
        message: "Enter a valid M-PESA transaction code.",
      });
    }

    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        userId,
        status: "PENDING",
      },
      include: { payments: true },
    });

    if (!order) {
      return res.status(404).json({
        message: "Pending order not found.",
      });
    }

    const payment = order.payments.find(
      (item) => item.provider === "POCHI",
    );

    if (!payment || payment.status !== "PENDING") {
      return res.status(409).json({
        message: "No pending Pochi payment is available for this order.",
      });
    }

    if (payment.providerReference) {
      return res.status(409).json({
        message: "A transaction code has already been submitted for this order.",
      });
    }

    try {
      const updated = await prisma.payment.updateMany({
        where: {
          id: payment.id,
          provider: "POCHI",
          status: "PENDING",
          providerReference: null,
        },
        data: {
          payerPhone: normalizedPhone,
          providerReference: code,
        },
      });

      if (updated.count !== 1) {
        return res.status(409).json({
          message: "Payment details have already been submitted.",
        });
      }
    } catch (error) {
      // providerReference is unique in the existing Prisma schema.
      if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        error.code === "P2002"
      ) {
        return res.status(409).json({
          message: "This M-PESA transaction code has already been used.",
        });
      }

      throw error;
    }

    return res.json({
      message:
        "Payment details submitted. Your payment is awaiting verification.",
      paymentStatus: "PENDING",
      submitted: true,
    });
  } catch (error) {
    console.error("Pochi payment submission error:", error);

    return res.status(500).json({
      message: "Unable to submit payment details.",
    });
  }
});

export default router;
