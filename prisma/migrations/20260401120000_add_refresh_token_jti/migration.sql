-- AlterTable
ALTER TABLE "refresh_tokens" ADD COLUMN "jti" TEXT;

-- Backfill legacy rows (starter: typically empty)
UPDATE "refresh_tokens" SET "jti" = "id" WHERE "jti" IS NULL;

-- AlterTable
ALTER TABLE "refresh_tokens" ALTER COLUMN "jti" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_jti_key" ON "refresh_tokens"("jti");
