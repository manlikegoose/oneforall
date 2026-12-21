
import { prisma } from "./prisma.js";
import { normalizeMpesaPhone } from "./mpesa.js";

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

function getMetadataValue(
  items: CallbackItem[],
  name: string,
): string | number | undefined {
  return items.find((item) => item.Name === name)?.Value;
}

export async function processMpesaCallbacks(
  checkoutRequestId: string,
): Promise<void> {
  const callbacks = await prisma.mpesaCallback.findMany({
    where: {
      checkoutRequestId,
      processedAt: null,
    },
    orderBy: {
      createdAt: "asc",
    },
    select: {
      id: true,
    },
  });

  for (const record of callbacks) {
    await prisma.$transaction(async (tx) => {
      // Lock this callback row. Concurrent processors must wait.
      const locked = await tx.$queryRaw<{ id: string }[]>`
        SELECT "id"
        FROM "MpesaCallback"
        WHERE "id" = ${record.id}
          AND "processedAt" IS NULL
        FOR UPDATE
      `;

      // Another processor may already have completed this callback.
      if (locked.length === 0) {
        return;
      }

      const currentCallback = await tx.mpesaCallback.findUnique({
        where: {
          id: record.id,
        },
      });

      if (!currentCallback || currentCallback.processedAt) {
        return;
      }

      const callback =
        currentCallback.payload as unknown as MpesaCallback;

      const stk = callback.Body?.stkCallback;

      if (
        !stk ||
        typeof stk.ResultCode !== "number" ||
        stk.CheckoutRequestID !== checkoutRequestId
      ) {
        await tx.mpesaCallback.update({
          where: {
            id: record.id,
          },
          data: {
            processedAt: new Date(),
            processingError: "Invalid stored callback payload.",
          },
        });

        return;
      }

      const payment = await tx.payment.findUnique({
        where: {
          checkoutRequestId,
        },
        include: {
          order: {
            include: {
              items: true,
            },
          },
        },
      });

      // Keep the callback pending until its payment can be identified.
      if (!payment) {
        return;
      }

      let processingError: string | null = null;

      if (stk.ResultCode === 0) {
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
          processingError =
            "Required successful-payment metadata is missing.";
        } else {
          const callbackPhone = normalizeMpesaPhone(
            String(phoneValue),
          );

          if (
            !payment.payerPhone ||
            callbackPhone !== payment.payerPhone ||
            !payment.amount.equals(String(amountValue))
          ) {
            processingError =
              "M-Pesa amount or payer phone does not match the order.";
          } else {
            // Normal PENDING -> SUCCESSFUL transition.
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
              const orderChanged = await tx.order.updateMany({
                where: {
                  id: payment.orderId,
                  status: "PENDING",
                },
                data: {
                  status: "CONFIRMED",
                },
              });

              if (orderChanged.count !== 1) {
                processingError =
                  "Payment succeeded, but the order was not pending. Manual reconciliation is required.";
              }
            } else if (payment.status === "FAILED") {
              // Record a late success, but never automatically reopen
              // a cancelled order.
              const lateSuccess = await tx.payment.updateMany({
                where: {
                  id: payment.id,
                  status: "FAILED",
                },
                data: {
                  status: "SUCCESSFUL",
                  providerReference: receiptValue,
                },
              });

              if (lateSuccess.count === 1) {
                processingError =
                  "Late successful payment after failure. Manual reconciliation is required.";
              }
            } else if (payment.status !== "SUCCESSFUL") {
              processingError =
                "Payment state changed unexpectedly. Manual reconciliation is required.";
            }
          }
        }
      } else {
        // Only one processor can transition PENDING -> FAILED.
        const changed = await tx.payment.updateMany({
          where: {
            id: payment.id,
            status: "PENDING",
          },
          data: {
            status: "FAILED",
          },
        });

        if (changed.count === 1) {
          const orderChanged = await tx.order.updateMany({
            where: {
              id: payment.orderId,
              status: "PENDING",
            },
            data: {
              status: "CANCELLED",
            },
          });

          // Restore stock only when this transaction actually cancels
          // the order. The transaction rolls back all changes on error.
          if (orderChanged.count === 1) {
            for (const item of payment.order.items) {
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
          } else {
            processingError =
              "Payment failed, but the order was not pending. Manual reconciliation is required.";
          }
        }
      }

      await tx.mpesaCallback.update({
        where: {
          id: record.id,
        },
        data: {
          processedAt: new Date(),
          processingError,
        },
      });
    });
  }
}
