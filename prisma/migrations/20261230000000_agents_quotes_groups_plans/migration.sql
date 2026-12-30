-- Only adds columns and tables. No existing row is changed or removed.
-- Every agency starts on "advanced", so nobody loses anything they have today.

ALTER TABLE "Agency" ADD COLUMN "plan" TEXT NOT NULL DEFAULT 'advanced';

ALTER TABLE "PackageBooking" ADD COLUMN "agentId" TEXT,
  ADD COLUMN "commissionType" TEXT,
  ADD COLUMN "commissionValue" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "HotelBooking" ADD COLUMN "agentId" TEXT,
  ADD COLUMN "commissionType" TEXT,
  ADD COLUMN "commissionValue" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "TransportBooking" ADD COLUMN "agentId" TEXT,
  ADD COLUMN "commissionType" TEXT,
  ADD COLUMN "commissionValue" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "FlightBooking" ADD COLUMN "agentId" TEXT,
  ADD COLUMN "commissionType" TEXT,
  ADD COLUMN "commissionValue" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "VisaBooking" ADD COLUMN "agentId" TEXT,
  ADD COLUMN "commissionType" TEXT,
  ADD COLUMN "commissionValue" DOUBLE PRECISION NOT NULL DEFAULT 0;

CREATE TABLE "Agent" (
    "id" TEXT NOT NULL,
    "agencyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "commissionType" TEXT,
    "commissionValue" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Agent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AgentPayment" (
    "id" TEXT NOT NULL,
    "agencyId" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "paidOn" TIMESTAMP(3) NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AgentPayment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Quotation" (
    "id" TEXT NOT NULL,
    "agencyId" TEXT NOT NULL,
    "quoteNumber" TEXT NOT NULL,
    "clientName" TEXT NOT NULL,
    "mobileNo" TEXT NOT NULL DEFAULT '',
    "title" TEXT NOT NULL,
    "people" INTEGER NOT NULL DEFAULT 1,
    "validUntil" TIMESTAMP(3) NOT NULL,
    "total" DECIMAL(14,2) NOT NULL,
    "data" JSONB NOT NULL,
    "bookingId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Quotation_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "UmrahGroup" (
    "id" TEXT NOT NULL,
    "agencyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "departOn" TIMESTAMP(3) NOT NULL,
    "returnOn" TIMESTAMP(3) NOT NULL,
    "stays" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UmrahGroup_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "GroupPassenger" (
    "id" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "age" INTEGER,
    "passportNumber" TEXT NOT NULL DEFAULT '',
    "passportExpiry" TIMESTAMP(3),
    "visaStatus" TEXT NOT NULL DEFAULT 'Not sent',
    "roomNumber" INTEGER,
    "roomType" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GroupPassenger_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Cancellation" (
    "id" TEXT NOT NULL,
    "agencyId" TEXT NOT NULL,
    "bookingType" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "voucherNumber" TEXT,
    "guestName" TEXT NOT NULL,
    "mobileNo" TEXT NOT NULL DEFAULT '',
    "currency" TEXT NOT NULL,
    "exchangeRate" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "paidAmount" DECIMAL(14,2) NOT NULL,
    "refundAmount" DECIMAL(14,2) NOT NULL,
    "note" TEXT,
    "cancelledOn" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Cancellation_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DocumentUse" (
    "agencyId" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "document" TEXT NOT NULL,

    CONSTRAINT "DocumentUse_pkey" PRIMARY KEY ("agencyId", "month", "document")
);

CREATE UNIQUE INDEX "Agent_agencyId_name_key" ON "Agent"("agencyId", "name");
CREATE UNIQUE INDEX "Quotation_agencyId_quoteNumber_key" ON "Quotation"("agencyId", "quoteNumber");
CREATE UNIQUE INDEX "Cancellation_bookingId_key" ON "Cancellation"("bookingId");
CREATE INDEX "AgentPayment_agentId_idx" ON "AgentPayment"("agentId");
CREATE INDEX "AgentPayment_agencyId_paidOn_idx" ON "AgentPayment"("agencyId", "paidOn");
CREATE INDEX "Quotation_agencyId_createdAt_idx" ON "Quotation"("agencyId", "createdAt");
CREATE INDEX "UmrahGroup_agencyId_departOn_idx" ON "UmrahGroup"("agencyId", "departOn");
CREATE INDEX "GroupPassenger_groupId_idx" ON "GroupPassenger"("groupId");
CREATE INDEX "Cancellation_agencyId_cancelledOn_idx" ON "Cancellation"("agencyId", "cancelledOn");
CREATE INDEX "PackageBooking_agentId_idx" ON "PackageBooking"("agentId");
CREATE INDEX "HotelBooking_agentId_idx" ON "HotelBooking"("agentId");
CREATE INDEX "TransportBooking_agentId_idx" ON "TransportBooking"("agentId");
CREATE INDEX "FlightBooking_agentId_idx" ON "FlightBooking"("agentId");
CREATE INDEX "VisaBooking_agentId_idx" ON "VisaBooking"("agentId");

ALTER TABLE "Agent" ADD CONSTRAINT "Agent_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AgentPayment" ADD CONSTRAINT "AgentPayment_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Quotation" ADD CONSTRAINT "Quotation_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "UmrahGroup" ADD CONSTRAINT "UmrahGroup_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Cancellation" ADD CONSTRAINT "Cancellation_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "DocumentUse" ADD CONSTRAINT "DocumentUse_agencyId_fkey" FOREIGN KEY ("agencyId") REFERENCES "Agency"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AgentPayment" ADD CONSTRAINT "AgentPayment_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "Agent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GroupPassenger" ADD CONSTRAINT "GroupPassenger_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "UmrahGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PackageBooking" ADD CONSTRAINT "PackageBooking_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "Agent"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "HotelBooking" ADD CONSTRAINT "HotelBooking_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "Agent"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "TransportBooking" ADD CONSTRAINT "TransportBooking_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "Agent"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "FlightBooking" ADD CONSTRAINT "FlightBooking_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "Agent"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "VisaBooking" ADD CONSTRAINT "VisaBooking_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "Agent"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Agent" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AgentPayment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Quotation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "UmrahGroup" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "GroupPassenger" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Cancellation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DocumentUse" ENABLE ROW LEVEL SECURITY;
