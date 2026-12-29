CREATE TABLE "Content" (
    "kind" TEXT NOT NULL,
    "id" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "data" JSONB NOT NULL,

    CONSTRAINT "Content_pkey" PRIMARY KEY ("kind","id")
);
