
import { Router, type Request, type Response } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { processMpesaCallbacks } from "../lib/mpesa-callback.service.js";
import {
  initiateStkPush,
  normalizeMpesaPhone,
} from "../lib/mpesa.js";

const router = Router();

router.use(requireAuth);

router.post("/stk-push", async (req: Request, res: Response) => {
  let stkRequestAccepted = false;

  try {
    const userId = res.locals.user?.id;

    const { orderId, phone } = req.body as {
      orderId?: string;
      phone?: string;
    };

    if (!userId) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    if (
      typeof orderId !== "string" ||
      !orderId.trim() ||
      typeof phone !== "string"
    ) {
      return res.status(400).json({
        message: "Order ID and phone number are required.",
      });
    }

    const normalizedPhone = normalizeMpesaPhone(phone);

    if (!normalizedPhone) {
      return res.status(400).json({
        message: "Enter a valid Kenyan M-Pesa phone number.",
      });
    }

    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        userId,
        status: "PENDING",
      },
      include: {
        payments: true,
      },
    });

    if (!order) {
      return res.status(404).json({
        message: "Pending order not found.",
      });
    }

    const payment = order.payments.find(
      (item) =>
        item.provider === "MPESA" &&
        item.status === "PENDING" &&
        !item.checkoutRequestId &&
        !item.stkRequestedAt,
    );

    if (!payment) {
      return res.status(409).json({
        message:
          "A payment attempt already exists or no pending payment is available.",
      });
    }

    const amount = Number(order.total.toString());

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      return res.status(400).json({
        message:
          "Payment amount must be a positive whole number of shillings.",
      });
    }

    // Atomically claim the payment to prevent duplicate STK requests.
    const claimed = await prisma.payment.updateMany({
      where: {
        id: payment.id,
        status: "PENDING",
        checkoutRequestId: null,
        stkRequestedAt: null,
      },
      data: {
        stkRequestedAt: new Date(),
        payerPhone: normalizedPhone,
      },
    });

    if (claimed.count !== 1) {
      return res.status(409).json({
        message: "A payment request is already being processed.",
      });
    }

    // Send the STK push request to Safaricom.
    const result = await initiateStkPush({
      phone: normalizedPhone,
      amount,
      accountReference: order.orderNumber,
      transactionDescription: `Order ${order.orderNumber}`,
    });

    // Safaricom accepted the request.
    stkRequestAccepted = true;

    // Validate the checkout reference before using it.
    const checkoutRequestId = result.CheckoutRequestID;

    if (
      typeof checkoutRequestId !== "string" ||
      !checkoutRequestId.trim()
    ) {
      console.error(
        "Safaricom accepted the STK request but returned no valid CheckoutRequestID.",
      );

      return res.status(502).json({
        message:
          "Safaricom may have accepted the payment request, but its confirmation reference is missing. Do not retry; contact the studio to check the payment status.",
      });
    }

    // Save Safaricom's references.
    await prisma.payment.update({
      where: {
        id: payment.id,
      },
      data: {
        checkoutRequestId,
        providerReference: result.MerchantRequestID,
      },
    });

    // Process callbacks that arrived before the checkout ID was saved.
    // A callback-processing failure must not make an accepted STK request
    // appear to have failed.
    try {
      await processMpesaCallbacks(checkoutRequestId);
    } catch (callbackError) {
      console.error(
        "Could not process an early M-Pesa callback:",
        callbackError,
      );
    }

    return res.status(200).json({
      message: "Payment prompt sent. Check your phone.",
      paymentId: payment.id,
      checkoutRequestId,
      customerMessage: result.CustomerMessage,
    });
  } catch (error) {
    console.error("STK Push error:", error);

    if (stkRequestAccepted) {
      return res.status(200).json({
        message:
          "Your payment prompt was accepted. Check your phone. Payment confirmation is still being processed.",
      });
    }

    return res.status(502).json({
      message:
        "The payment request could not be confirmed. Do not retry immediately; contact the studio to check its status.",
    });
  }
});

export default router;
