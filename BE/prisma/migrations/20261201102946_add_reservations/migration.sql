/*
  Warnings:

  - You are about to drop the `Chargers` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropTable
DROP TABLE "Chargers";

-- CreateTable
CREATE TABLE "chargers" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chargers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reservations" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "chargerId" TEXT NOT NULL,
    "start" TIMESTAMP(3) NOT NULL,
    "end" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reservations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "reservations_chargerId_start_end_idx" ON "reservations"("chargerId", "start", "end");

-- AddForeignKey
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_chargerId_fkey" FOREIGN KEY ("chargerId") REFERENCES "chargers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
