-- AlterTable
ALTER TABLE "Inquiry" ADD COLUMN "readAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "Expense" (
    "id" TEXT NOT NULL,
    "agencyId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "spentOn" TIMESTAMP(3) NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Expense_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notice" (
    "id" TEXT NOT NULL,
    "agencyId" TEXT,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NoticeRead" (
    "noticeId" TEXT NOT NULL,
    "agencyId" TEXT NOT NULL,
    "readAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NoticeRead_pkey" PRIMARY KEY ("noticeId","agencyId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Agency_customDomain_key" ON "Agency"("customDomain");
CREATE INDEX "BankAccount_agencyId_idx" ON "BankAccount"("agencyId");
CREATE INDEX "Payment_agencyId_paidOn_idx" ON "Payment"("agencyId", "paidOn");
CREATE INDEX "Payment_bankAccountId_idx" ON "Payment"("bankAccountId");
CREATE INDEX "VendorPayment_agencyId_paidOn_idx" ON "VendorPayment"("agencyId", "paidOn");
CREATE INDEX "User_agencyId_idx" ON "User"("agencyId");
CREATE INDEX "Package_agencyId_createdAt_idx" ON "Package"("agencyId", "createdAt");
CREATE INDEX "Inquiry_agencyId_createdAt_idx" ON "Inquiry"("agencyId", "createdAt");
CREATE INDEX "Inquiry_packageId_idx" ON "Inquiry"("packageId");
CREATE INDEX "Media_agencyId_section_position_idx" ON "Media"("agencyId", "section", "position");
CREATE UNIQUE INDEX "PackageBooking_agencyId_voucherNumber_key" ON "PackageBooking"("agencyId", "voucherNumber");
CREATE INDEX "PackageBooking_agencyId_createdAt_idx" ON "PackageBooking"("agencyId", "createdAt");
CREATE INDEX "PackageBooking_agencyId_paymentStatus_idx" ON "PackageBooking"("agencyId", "paymentStatus");
CREATE UNIQUE INDEX "HotelBooking_agencyId_voucherNumber_key" ON "HotelBooking"("agencyId", "voucherNumber");
CREATE INDEX "HotelBooking_agencyId_createdAt_idx" ON "HotelBooking"("agencyId", "createdAt");
CREATE INDEX "HotelBooking_agencyId_paymentStatus_idx" ON "HotelBooking"("agencyId", "paymentStatus");
CREATE UNIQUE INDEX "TransportBooking_agencyId_voucherNumber_key" ON "TransportBooking"("agencyId", "voucherNumber");
CREATE INDEX "TransportBooking_agencyId_createdAt_idx" ON "TransportBooking"("agencyId", "createdAt");
CREATE INDEX "TransportBooking_agencyId_paymentStatus_idx" ON "TransportBooking"("agencyId", "paymentStatus");
CREATE UNIQUE INDEX "FlightBooking_agencyId_voucherNumber_key" ON "FlightBooking"("agencyId", "voucherNumber");
CREATE INDEX "FlightBooking_agencyId_createdAt_idx" ON "FlightBooking"("agencyId", "createdAt");
CREATE INDEX "FlightBooking_agencyId_paymentStatus_idx" ON "FlightBooking"("agencyId", "paymentStatus");
CREATE UNIQUE INDEX "VisaBooking_agencyId_voucherNumber_key" ON "VisaBooking"("agencyId", "voucherNumber");
CREATE INDEX "VisaBooking_agencyId_createdAt_idx" ON "VisaBooking"("agencyId", "createdAt");
CREATE INDEX "VisaBooking_agencyId_paymentStatus_idx" ON "VisaBooking"("agencyId", "paymentStatus");
CREATE INDEX "HotelBookingEntry_hotelBookingId_idx" ON "HotelBookingEntry"("hotelBookingId");
CREATE INDEX "HotelBookingEntry_packageBookingId_idx" ON "HotelBookingEntry"("packageBookingId");
CREATE INDEX "HotelBookingEntry_vendorId_idx" ON "HotelBookingEntry"("vendorId");
CREATE INDEX "TransportSegment_transportBookingId_idx" ON "TransportSegment"("transportBookingId");
CREATE INDEX "TransportSegment_packageBookingId_idx" ON "TransportSegment"("packageBookingId");
CREATE INDEX "TransportSegment_vendorId_idx" ON "TransportSegment"("vendorId");
CREATE INDEX "FlightSegment_flightBookingId_idx" ON "FlightSegment"("flightBookingId");
CREATE INDEX "FlightSegment_packageBookingId_idx" ON "FlightSegment"("packageBookingId");
CREATE INDEX "FlightSegment_vendorId_idx" ON "FlightSegment"("vendorId");
CREATE INDEX "VisaEntry_visaBookingId_idx" ON "VisaEntry"("visaBookingId");
CREATE INDEX "VisaEntry_packageBookingId_idx" ON "VisaEntry"("packageBookingId");
CREATE INDEX "VisaEntry_vendorId_idx" ON "VisaEntry"("vendorId");
CREATE INDEX "Expense_agencyId_spentOn_idx" ON "Expense"("agencyId", "spentOn");
CREATE INDEX "Notice_agencyId_createdAt_idx" ON "Notice"("agencyId", "createdAt");

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Notice" ADD CONSTRAINT "Notice_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "NoticeRead" ADD CONSTRAINT "NoticeRead_noticeId_fkey" FOREIGN KEY ("noticeId") REFERENCES "Notice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "NoticeRead" ADD CONSTRAINT "NoticeRead_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Keep the public Data API closed for the new tables
ALTER TABLE "Expense" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Notice" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "NoticeRead" ENABLE ROW LEVEL SECURITY;
