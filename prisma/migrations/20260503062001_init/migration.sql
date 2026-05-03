-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "executionData" JSONB NOT NULL,
    "errorReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);
