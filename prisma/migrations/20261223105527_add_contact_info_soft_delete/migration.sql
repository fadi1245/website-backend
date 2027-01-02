-- AlterTable
ALTER TABLE "contact_info" ADD COLUMN     "deleted_at" TIMESTAMPTZ(3),
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false;
