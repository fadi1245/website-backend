-- CreateEnum
CREATE TYPE "application_status" AS ENUM ('pending', 'contacted', 'rejected', 'onboarded');

-- AlterTable
ALTER TABLE "applications" ADD COLUMN     "deleted_at" TIMESTAMPTZ(3),
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "status" "application_status" NOT NULL DEFAULT 'pending';

-- CreateIndex
CREATE INDEX "applications_is_deleted_applied_at_id_idx" ON "applications"("is_deleted", "applied_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "applications_is_deleted_status_applied_at_id_idx" ON "applications"("is_deleted", "status", "applied_at" DESC, "id" DESC);
