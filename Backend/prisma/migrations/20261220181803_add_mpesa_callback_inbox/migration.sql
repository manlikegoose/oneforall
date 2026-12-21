-- CreateTable
CREATE TABLE "MpesaCallback" (
    "id" TEXT NOT NULL,
    "checkoutRequestId" TEXT NOT NULL,
    "resultCode" INTEGER NOT NULL,
    "payload" JSONB NOT NULL,
    "processedAt" TIMESTAMP(3),
    "processingError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MpesaCallback_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MpesaCallback_checkoutRequestId_processedAt_idx" ON "MpesaCallback"("checkoutRequestId", "processedAt");

-- CreateIndex
CREATE UNIQUE INDEX "MpesaCallback_checkoutRequestId_resultCode_key" ON "MpesaCallback"("checkoutRequestId", "resultCode");
