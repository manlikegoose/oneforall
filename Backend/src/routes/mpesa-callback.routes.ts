
import { Router, type Request, type Response } from "express";
import { timingSafeEqual } from "node:crypto";
import { prisma } from "../lib/prisma.js";
import { normalizeMpesaPhone } from "../lib/mpesa.js";

const router = Router();

type CallbackItem = {
  Name: string;
  Value?: string | number;
};

type MpesaCallback = {
  Body?: {
    stkCallback?: {
      CheckoutRequestID?: string;
      ResultCode?: number;
      ResultDesc?: string;
      CallbackMetadata?: {
        Item?: CallbackItem[];
      };
    };
  };
};

function validCallbackToken(token: unknown): boolean {
  const expected = process.env.MPESA_CALLBACK_TOKEN;

  if (
    typeof token !== "string" ||
    !expected ||
    !/^[a-zA-Z0-9_-]{32,}$/.test(expected)
  ) {
    return false;
  }

  const supplied = Buffer.from(token);
  const configured = Buffer.from(expected);

  return (
    supplied.length === configured.length &&
    timingSafeEqual(supplied, configured)
  );
}

function getMetadataValue(
  items: CallbackItem[],
  name: string,
): string | number | undefined {
  return items.find((item) => item.Name === name)?.Value;
}

router.post("/mpesa-callback", async (req: Request, res: Response) => {
  if (!validCallbackToken(req.query.token)) {
    return res.status(401).json({
      ResultCode: 1,
      ResultDesc: "Unauthorized callback.",
    });
  }

  try {
    const callback = req.body as MpesaCallback;
    const stk = callback.Body?.stkCallback;
    const checkoutRequestId = stk?.CheckoutRequestID;

    if (
      !stk ||
      typeof checkoutRequestId !== "string" ||
      typeof stk.ResultCode !== "number"
    ) {
      return res.status(400).json({
        ResultCode: 1,
        ResultDesc: "Invalid callback payload.",
      });
    }

    const payment = await prisma.payment.findUnique({
      where: { checkoutRequestId },
      include: {
        order: {
          include: { items: true },
        },
      },
    });

    // Acknowledge unknown callback IDs without changing any records.
    if (!payment) {
      return res.status(200).json({
        ResultCode: 0,
        ResultDesc: "Accepted",
      });
    }

    const successful = stk.ResultCode === 0;

    if (successful) {
      const metadata = stk.CallbackMetadata?.Item ?? [];

      const amountValue = getMetadataValue(metadata, "Amount");
      const receiptValue = getMetadataValue(
        metadata,
        "MpesaReceiptNumber",
      );
      const phoneValue = getMetadataValue(metadata, "PhoneNumber");

      if (
        (typeof amountValue !== "number" &&
          typeof amountValue !== "string") ||
        !Number.isFinite(Number(amountValue)) ||
        typeof receiptValue !== "string" ||
        !/^[A-Z0-9]{8,20}$/i.test(receiptValue) ||
        (typeof phoneValue !== "number" &&
          typeof phoneValue !== "string")
      ) {
        throw new Error("Required M-Pesa callback metadata is missing.");
      }

      const callbackPhone = normalizeMpesaPhone(String(phoneValue));

      if (
        !payment.payerPhone ||
        callbackPhone !== payment.payerPhone ||
        !payment.amount.equals(String(amountValue))
      ) {
        throw new Error("M-Pesa amount or payer phone does not match.");
      }

      await prisma.$transaction(async (tx) => {
        if (payment.status === "PENDING") {
          const changed = await tx.payment.updateMany({
            where: {
              id: payment.id,
              status: "PENDING",
            },
            data: {
              status: "SUCCESSFUL",
              providerReference: receiptValue,
            },
          });

          if (changed.count === 1) {
            await tx.order.update({
              where: { id: payment.orderId },
              data: { status: "CONFIRMED" },
            });
          }

          return;
        }

        // A late success after a failure must still be recorded.
        // Keep the order cancelled for manual reconciliation because
        // its stock may already have been returned to inventory.
        if (payment.status === "FAILED") {
          await tx.payment.updateMany({
            where: {
              id: payment.id,
              status: "FAILED",
            },
            data: {
              status: "SUCCESSFUL",
              providerReference: receiptValue,
            },
          });
        }
      });
    } else {
      await prisma.$transaction(async (tx) => {
        const changed = await tx.payment.updateMany({
          where: {
            id: payment.id,
            status: "PENDING",
          },
          data: { status: "FAILED" },
        });

        // Restore stock only when this callback changed the payment
        // from PENDING to FAILED for the first time.
        if (changed.count === 1) {
          await tx.order.update({
            where: { id: payment.orderId },
            data: { status: "CANCELLED" },
          });

          for (const item of payment.order.items) {
            await tx.product.update({
              where: { id: item.productId },
              data: {
                stock: { increment: item.quantity },
              },
            });
          }
        }
      });
    }

    return res.status(200).json({
      ResultCode: 0,
      ResultDesc: "Accepted",
    });
  } catch (error) {
    console.error("M-Pesa callback processing error:", error);

    return res.status(500).json({
      ResultCode: 1,
      ResultDesc: "Callback processing failed.",
    });
  }
});

export default router;
