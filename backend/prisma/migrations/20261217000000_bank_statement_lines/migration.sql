-- Bank statement lines for manual reconciliation against recorded payments.
CREATE TABLE "BankStatementLine" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "txnDate" TIMESTAMP(3) NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "reference" TEXT NOT NULL DEFAULT '',
    "amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "direction" TEXT NOT NULL DEFAULT 'credit',
    "balance" DECIMAL(14,2),
    "matchedPaymentId" TEXT,
    "matchedAt" TIMESTAMP(3),
    "importedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BankStatementLine_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "BankStatementLine_organizationId_txnDate_idx" ON "BankStatementLine"("organizationId", "txnDate");
CREATE INDEX "BankStatementLine_organizationId_matchedPaymentId_idx" ON "BankStatementLine"("organizationId", "matchedPaymentId");

ALTER TABLE "BankStatementLine" ADD CONSTRAINT "BankStatementLine_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
