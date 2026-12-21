
import { Router, type Request, type Response } from "express";
import { timingSafeEqual } from "node:crypto";
import { prisma } from "../lib/prisma.js";
import { processMpesaCallbacks } from "../lib/mpesa-callback.service.js";

const router = Router();

type MpesaCallback = {
  Body?: {
    stkCallback?: {
      CheckoutRequestID?: string;
      ResultCode?: number;
      ResultDesc?: string;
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
      !checkoutRequestId.trim() ||
      typeof stk.ResultCode !== "number"
    ) {
      return res.status(400).json({
        ResultCode: 1,
        ResultDesc: "Invalid callback payload.",
      });
    }

    // Store the callback before attempting to process it.
    // This also preserves callbacks arriving before the STK route
    // has saved the CheckoutRequestID.
    await prisma.mpesaCallback.upsert({
      where: {
        checkoutRequestId_resultCode: {
          checkoutRequestId,
          resultCode: stk.ResultCode,
        },
      },
      create: {
        checkoutRequestId,
        resultCode: stk.ResultCode,
        payload: req.body,
      },
      update: {},
    });

    // If the payment is already identifiable, process the callback.
    await processMpesaCallbacks(checkoutRequestId);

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
