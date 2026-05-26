-- CreateTable
CREATE TABLE "Penalty" (
    "id" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "amount" BIGINT NOT NULL,
    "penaltyDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "paid" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Penalty_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Penalty_playerId_penaltyDate_idx" ON "Penalty"("playerId", "penaltyDate");

-- CreateIndex
CREATE INDEX "Penalty_paid_idx" ON "Penalty"("paid");

-- AddForeignKey
ALTER TABLE "Penalty" ADD CONSTRAINT "Penalty_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
