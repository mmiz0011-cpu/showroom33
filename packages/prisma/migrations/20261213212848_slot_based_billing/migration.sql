-- CreateEnum
CREATE TYPE "Category" AS ENUM ('CLOTHING', 'SHOES', 'PERFUME');

-- CreateEnum
CREATE TYPE "PlacementMode" AS ENUM ('FULL_GRID', 'DEMO');

-- CreateEnum
CREATE TYPE "StorageStatus" AS ENUM ('ACTIVE', 'PAID', 'RETURNED', 'DISPOSED');

-- CreateTable
CREATE TABLE "slot_types" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "demo_allowed" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "slot_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "slot_rates" (
    "id" TEXT NOT NULL,
    "slot_type_id" TEXT NOT NULL,
    "duration_weeks" INTEGER NOT NULL,
    "base_price" DECIMAL(10,2) NOT NULL,
    "over_size_surcharge" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "demo_price" DECIMAL(10,2),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "slot_rates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "billing_config" (
    "id" TEXT NOT NULL DEFAULT 'global',
    "base_size_n" INTEGER NOT NULL DEFAULT 5,
    "storage_price_per_week" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "initial_demo_quota" INTEGER NOT NULL DEFAULT 3,
    "demo_cooldown_days" INTEGER NOT NULL DEFAULT 30,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "billing_config_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "size_values" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "sort" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "size_values_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_sizes" (
    "id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "sort" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "product_sizes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "booking_items" (
    "id" TEXT NOT NULL,
    "booking_id" TEXT NOT NULL,
    "slot_id" TEXT NOT NULL,
    "product_size_id" TEXT NOT NULL,
    "is_over_size" BOOLEAN NOT NULL DEFAULT false,
    "is_demo" BOOLEAN NOT NULL DEFAULT false,
    "base_amount" DECIMAL(10,2) NOT NULL,
    "surcharge_amount" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "line_total" DECIMAL(10,2) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "booking_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "storage_records" (
    "id" TEXT NOT NULL,
    "booking_id" TEXT NOT NULL,
    "start_date" TIMESTAMP(3) NOT NULL,
    "weeks_count" INTEGER NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "status" "StorageStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "storage_records_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "slot_types_code_key" ON "slot_types"("code");

-- CreateIndex
CREATE UNIQUE INDEX "slot_rates_slot_type_id_duration_weeks_key" ON "slot_rates"("slot_type_id", "duration_weeks");

-- CreateIndex
CREATE UNIQUE INDEX "size_values_label_key" ON "size_values"("label");

-- CreateIndex
CREATE UNIQUE INDEX "product_sizes_product_id_label_key" ON "product_sizes"("product_id", "label");

-- CreateIndex
CREATE UNIQUE INDEX "booking_items_booking_id_slot_id_key" ON "booking_items"("booking_id", "slot_id");

-- AlterTable
ALTER TABLE "products" ADD COLUMN "category" "Category" NOT NULL DEFAULT 'CLOTHING';

-- AlterTable
ALTER TABLE "products" ADD COLUMN "placement_mode" "PlacementMode" NOT NULL DEFAULT 'FULL_GRID';

-- AlterTable
ALTER TABLE "slots" ADD COLUMN "slot_type_id" TEXT;

-- AlterTable
ALTER TABLE "slots" ADD COLUMN "x" INTEGER;

-- AlterTable
ALTER TABLE "slots" ADD COLUMN "y" INTEGER;

-- DropIndex
DROP INDEX "slots_current_booking_id_key";

-- AlterTable
ALTER TABLE "bookings" ALTER COLUMN "slot_id" DROP NOT NULL;

-- AlterTable
ALTER TABLE "bookings" ALTER COLUMN "tariff_id" DROP NOT NULL;

-- AlterTable
ALTER TABLE "bookings" ADD COLUMN "duration_weeks" INTEGER;

-- AlterTable
ALTER TABLE "bookings" ADD COLUMN "is_demo" BOOLEAN NOT NULL DEFAULT false;

-- AddForeignKey
ALTER TABLE "slots" ADD CONSTRAINT "slots_slot_type_id_fkey" FOREIGN KEY ("slot_type_id") REFERENCES "slot_types"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "slot_rates" ADD CONSTRAINT "slot_rates_slot_type_id_fkey" FOREIGN KEY ("slot_type_id") REFERENCES "slot_types"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_sizes" ADD CONSTRAINT "product_sizes_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking_items" ADD CONSTRAINT "booking_items_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking_items" ADD CONSTRAINT "booking_items_slot_id_fkey" FOREIGN KEY ("slot_id") REFERENCES "slots"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking_items" ADD CONSTRAINT "booking_items_product_size_id_fkey" FOREIGN KEY ("product_size_id") REFERENCES "product_sizes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "storage_records" ADD CONSTRAINT "storage_records_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE CASCADE ON UPDATE CASCADE;
