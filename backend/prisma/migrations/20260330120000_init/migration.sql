-- CreateTable
CREATE TABLE "transactions_local" (
    "transaction_id" VARCHAR(200) NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL,
    "date" DATE NOT NULL,
    "month" VARCHAR(7) NOT NULL,
    "account" VARCHAR(100) NOT NULL,
    "merchant" VARCHAR(255),
    "counterparty" VARCHAR(255),
    "category" VARCHAR(100),
    "subcategory" VARCHAR(100),
    "amount_rub" DECIMAL(12,2) NOT NULL,
    "currency" VARCHAR(10) NOT NULL,
    "direction" VARCHAR(20) NOT NULL,
    "channel" VARCHAR(50),
    "city" VARCHAR(100),
    "is_recurring" VARCHAR(10),
    "is_transfer" VARCHAR(10),
    "notes" TEXT,
    "balance_after_rub" DECIMAL(12,2),

    CONSTRAINT "transactions_local_pkey" PRIMARY KEY ("transaction_id")
);
