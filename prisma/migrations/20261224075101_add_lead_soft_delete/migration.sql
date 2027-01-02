-- AlterTable
ALTER TABLE "leads" ADD COLUMN     "deleted_at" TIMESTAMPTZ(3),
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "leads_is_deleted_received_at_id_idx" ON "leads"("is_deleted", "received_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "leads_is_deleted_status_received_at_id_idx" ON "leads"("is_deleted", "status", "received_at" DESC, "id" DESC);
