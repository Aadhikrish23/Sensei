-- AlterTable
ALTER TABLE "Item" ADD COLUMN     "linkOk" BOOLEAN;

-- AlterTable
ALTER TABLE "BacklogEntry" ADD COLUMN     "sourceRef" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "BacklogEntry_userId_sourceRef_key" ON "BacklogEntry"("userId", "sourceRef");

