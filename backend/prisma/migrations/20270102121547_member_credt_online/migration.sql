-- Aman dijalankan ulang: kolom dan constraint yang sudah ada dilewati atau diganti.

ALTER TABLE "Invoice"
ADD COLUMN IF NOT EXISTS "credit_markup" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "Invoice"
DROP CONSTRAINT IF EXISTS "Invoice_credit_markup_chk";

ALTER TABLE "Invoice"
ADD CONSTRAINT "Invoice_credit_markup_chk" CHECK ("credit_markup" >= 0);

ALTER TABLE "Invoice"
ADD COLUMN IF NOT EXISTS "online_markup" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "Invoice"
DROP CONSTRAINT IF EXISTS "Invoice_online_markup_chk";

ALTER TABLE "Invoice"
ADD CONSTRAINT "Invoice_online_markup_chk" CHECK ("online_markup" >= 0);

ALTER TABLE "Store"
ADD COLUMN IF NOT EXISTS "member_card_bg_url" TEXT;

ALTER TABLE "Store"
ADD COLUMN IF NOT EXISTS "member_card_back_bg_url" TEXT;

ALTER TABLE "Store"
ADD COLUMN IF NOT EXISTS "member_card_theme" TEXT NOT NULL DEFAULT 'light';

ALTER TABLE "Store"
DROP CONSTRAINT IF EXISTS "Store_member_card_theme_chk";

ALTER TABLE "Store"
ADD CONSTRAINT "Store_member_card_theme_chk" CHECK (
    "member_card_theme" IN ('light', 'dark')
);