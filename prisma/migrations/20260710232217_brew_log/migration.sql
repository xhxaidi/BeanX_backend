-- CreateTable
CREATE TABLE "BrewLog" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "passportId" UUID,
    "brewMethod" TEXT,
    "durationSec" INTEGER NOT NULL,
    "targetSec" INTEGER,
    "steps" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrewLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BrewLog_userId_createdAt_idx" ON "BrewLog"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "BrewLog" ADD CONSTRAINT "BrewLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrewLog" ADD CONSTRAINT "BrewLog_passportId_fkey" FOREIGN KEY ("passportId") REFERENCES "Passport"("id") ON DELETE SET NULL ON UPDATE CASCADE;
