-- CreateTable
CREATE TABLE "GuildTreasury" (
    "id" TEXT NOT NULL DEFAULT 'main',
    "premiosSpent" BIGINT NOT NULL DEFAULT 0,
    "notes" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GuildTreasury_pkey" PRIMARY KEY ("id")
);
