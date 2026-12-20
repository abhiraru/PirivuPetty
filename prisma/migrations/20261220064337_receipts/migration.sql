-- CreateEnum
CREATE TYPE "ReceiptStatus" AS ENUM ('ISSUED', 'CANCELLED');

-- AlterTable
ALTER TABLE "Festival" ADD COLUMN     "receiptSeq" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "Receipt" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "householdId" TEXT NOT NULL,
    "seq" INTEGER NOT NULL,
    "number" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "token" TEXT NOT NULL,
    "snapshot" JSONB NOT NULL,
    "status" "ReceiptStatus" NOT NULL DEFAULT 'ISSUED',
    "cancelReason" TEXT,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "issuedById" TEXT,
    "cancelledAt" TIMESTAMP(3),

    CONSTRAINT "Receipt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Receipt_token_key" ON "Receipt"("token");

-- CreateIndex
CREATE INDEX "Receipt_festivalId_householdId_idx" ON "Receipt"("festivalId", "householdId");

-- CreateIndex
CREATE UNIQUE INDEX "Receipt_festivalId_seq_key" ON "Receipt"("festivalId", "seq");

-- AddForeignKey
ALTER TABLE "Receipt" ADD CONSTRAINT "Receipt_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "Festival"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Receipt" ADD CONSTRAINT "Receipt_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "Household"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- A household has at most one live receipt per festival. Cancelled ones stay as history.
-- Prisma cannot describe a partial index, so it is added here by hand.
CREATE UNIQUE INDEX "Receipt_one_issued_per_household" ON "Receipt"("festivalId", "householdId") WHERE "status" = 'ISSUED';
