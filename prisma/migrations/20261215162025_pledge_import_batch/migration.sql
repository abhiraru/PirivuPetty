-- AlterTable
ALTER TABLE "Pledge" ADD COLUMN     "importBatchId" TEXT;

-- CreateIndex
CREATE INDEX "Pledge_importBatchId_idx" ON "Pledge"("importBatchId");

-- AddForeignKey
ALTER TABLE "Pledge" ADD CONSTRAINT "Pledge_importBatchId_fkey" FOREIGN KEY ("importBatchId") REFERENCES "ImportBatch"("id") ON DELETE SET NULL ON UPDATE CASCADE;
