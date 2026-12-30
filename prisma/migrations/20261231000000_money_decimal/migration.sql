-- Money, exchange rates and percentages: from approximate numbers to exact ones.
-- Every value stays the same; only the column type changes. Payment amounts get
-- more room because of a few very large entries from September 2026.

ALTER TABLE "Payment"
  ALTER COLUMN "amount" TYPE DECIMAL(20,2);

ALTER TABLE "VendorPayment"
  ALTER COLUMN "amount" TYPE DECIMAL(20,2);

ALTER TABLE "PackageBooking"
  ALTER COLUMN "exchangeRate" TYPE DECIMAL(14,6),
  ALTER COLUMN "discount" TYPE DECIMAL(14,2),
  ALTER COLUMN "vatPercent" TYPE DECIMAL(14,4),
  ALTER COLUMN "commissionValue" TYPE DECIMAL(14,2);

ALTER TABLE "HotelBooking"
  ALTER COLUMN "discount" TYPE DECIMAL(14,2),
  ALTER COLUMN "vatPercent" TYPE DECIMAL(14,4),
  ALTER COLUMN "exchangeRate" TYPE DECIMAL(14,6),
  ALTER COLUMN "commissionValue" TYPE DECIMAL(14,2);

ALTER TABLE "HotelBookingEntry"
  ALTER COLUMN "buyingRatePerNight" TYPE DECIMAL(14,4),
  ALTER COLUMN "sellingRatePerNight" TYPE DECIMAL(14,4);

ALTER TABLE "TransportBooking"
  ALTER COLUMN "discount" TYPE DECIMAL(14,2),
  ALTER COLUMN "vatPercent" TYPE DECIMAL(14,4),
  ALTER COLUMN "commissionValue" TYPE DECIMAL(14,2);

ALTER TABLE "TransportSegment"
  ALTER COLUMN "buyingCost" TYPE DECIMAL(14,2),
  ALTER COLUMN "sellingPrice" TYPE DECIMAL(14,2);

ALTER TABLE "FlightBooking"
  ALTER COLUMN "discount" TYPE DECIMAL(14,2),
  ALTER COLUMN "vatPercent" TYPE DECIMAL(14,4),
  ALTER COLUMN "commissionValue" TYPE DECIMAL(14,2);

ALTER TABLE "FlightSegment"
  ALTER COLUMN "adultBuyingPricePerLeg" TYPE DECIMAL(14,2),
  ALTER COLUMN "adultSellingPricePerLeg" TYPE DECIMAL(14,2),
  ALTER COLUMN "childBuyingPricePerLeg" TYPE DECIMAL(14,2),
  ALTER COLUMN "childSellingPricePerLeg" TYPE DECIMAL(14,2),
  ALTER COLUMN "infantBuyingPricePerLeg" TYPE DECIMAL(14,2),
  ALTER COLUMN "infantSellingPricePerLeg" TYPE DECIMAL(14,2);

ALTER TABLE "VisaBooking"
  ALTER COLUMN "discount" TYPE DECIMAL(14,2),
  ALTER COLUMN "vatPercent" TYPE DECIMAL(14,4),
  ALTER COLUMN "commissionValue" TYPE DECIMAL(14,2);

ALTER TABLE "VisaEntry"
  ALTER COLUMN "buyingCost" TYPE DECIMAL(14,2),
  ALTER COLUMN "sellingPrice" TYPE DECIMAL(14,2);

ALTER TABLE "Agent"
  ALTER COLUMN "commissionValue" TYPE DECIMAL(14,2);

ALTER TABLE "Cancellation"
  ALTER COLUMN "exchangeRate" TYPE DECIMAL(14,6);
