-- CreateEnum
CREATE TYPE "PlayerRole" AS ENUM ('CALLER', 'DPS', 'HEALER', 'SUPPORT', 'TANK', 'GA', 'OTHER');

-- CreateEnum
CREATE TYPE "ActivityPaymentStatus" AS ENUM ('PENDING', 'PARTIAL', 'PAID');

-- CreateTable
CREATE TABLE "Player" (
    "id" TEXT NOT NULL,
    "nick" TEXT NOT NULL,
    "role" "PlayerRole" NOT NULL DEFAULT 'OTHER',
    "cofreGroup" TEXT,
    "penaltyLevel" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Player_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Activity" (
    "id" TEXT NOT NULL,
    "legacyId" INTEGER,
    "activityDate" TIMESTAMP(3) NOT NULL,
    "lootSilverTotal" BIGINT NOT NULL DEFAULT 0,
    "lootItemsTotal" BIGINT NOT NULL DEFAULT 0,
    "playersCountMeta" INTEGER,
    "scoutExtra" INTEGER NOT NULL DEFAULT 0,
    "paymentStatus" "ActivityPaymentStatus" NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Activity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActivityParticipant" (
    "id" TEXT NOT NULL,
    "activityId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "attended" BOOLEAN NOT NULL DEFAULT true,
    "includedInLootSplit" BOOLEAN NOT NULL DEFAULT true,
    "payoutSilver" BIGINT NOT NULL DEFAULT 0,
    "payoutItems" BIGINT NOT NULL DEFAULT 0,
    "silverPaid" BOOLEAN NOT NULL DEFAULT false,
    "itemsPaid" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ActivityParticipant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminTax" (
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "rate" DECIMAL(5,4) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminTax_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "Player_nick_key" ON "Player"("nick");

-- CreateIndex
CREATE UNIQUE INDEX "Activity_legacyId_key" ON "Activity"("legacyId");

-- CreateIndex
CREATE INDEX "Activity_activityDate_idx" ON "Activity"("activityDate");

-- CreateIndex
CREATE INDEX "ActivityParticipant_playerId_silverPaid_itemsPaid_idx" ON "ActivityParticipant"("playerId", "silverPaid", "itemsPaid");

-- CreateIndex
CREATE UNIQUE INDEX "ActivityParticipant_activityId_playerId_key" ON "ActivityParticipant"("activityId", "playerId");

-- AddForeignKey
ALTER TABLE "ActivityParticipant" ADD CONSTRAINT "ActivityParticipant_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "Activity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityParticipant" ADD CONSTRAINT "ActivityParticipant_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
