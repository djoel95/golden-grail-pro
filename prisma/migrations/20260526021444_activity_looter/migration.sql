-- AlterTable
ALTER TABLE "Activity" ADD COLUMN     "looterPlayerId" TEXT;

-- CreateIndex
CREATE INDEX "Activity_looterPlayerId_idx" ON "Activity"("looterPlayerId");

-- AddForeignKey
ALTER TABLE "Activity" ADD CONSTRAINT "Activity_looterPlayerId_fkey" FOREIGN KEY ("looterPlayerId") REFERENCES "Player"("id") ON DELETE SET NULL ON UPDATE CASCADE;
