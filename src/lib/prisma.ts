import { PrismaClient } from "@prisma/client";

// Money is stored as exact decimals. Prisma hands those out as Decimal objects;
// the rest of the app adds them up and sends them to the browser, so these fields
// are turned into plain numbers here, once. (Sums from groupBy and aggregate are
// not covered by this: wrap those in Number().)
const exact = <F extends string>(field: F) => ({
  needs: { [field]: true } as Record<F, true>,
  compute: (row: Record<F, unknown>) => Number(row[field]),
});

const createClient = () =>
  new PrismaClient().$extends({
    result: {
      payment: { amount: exact("amount") },
      vendorPayment: { amount: exact("amount") },
      packageBooking: {
        exchangeRate: exact("exchangeRate"),
        discount: exact("discount"),
        vatPercent: exact("vatPercent"),
        commissionValue: exact("commissionValue"),
      },
      hotelBooking: {
        discount: exact("discount"),
        vatPercent: exact("vatPercent"),
        exchangeRate: exact("exchangeRate"),
        commissionValue: exact("commissionValue"),
      },
      hotelBookingEntry: { buyingRatePerNight: exact("buyingRatePerNight"), sellingRatePerNight: exact("sellingRatePerNight") },
      transportBooking: { discount: exact("discount"), vatPercent: exact("vatPercent"), commissionValue: exact("commissionValue") },
      transportSegment: { buyingCost: exact("buyingCost"), sellingPrice: exact("sellingPrice") },
      flightBooking: { discount: exact("discount"), vatPercent: exact("vatPercent"), commissionValue: exact("commissionValue") },
      flightSegment: {
        adultBuyingPricePerLeg: exact("adultBuyingPricePerLeg"),
        adultSellingPricePerLeg: exact("adultSellingPricePerLeg"),
        childBuyingPricePerLeg: exact("childBuyingPricePerLeg"),
        childSellingPricePerLeg: exact("childSellingPricePerLeg"),
        infantBuyingPricePerLeg: exact("infantBuyingPricePerLeg"),
        infantSellingPricePerLeg: exact("infantSellingPricePerLeg"),
      },
      visaBooking: { discount: exact("discount"), vatPercent: exact("vatPercent"), commissionValue: exact("commissionValue") },
      visaEntry: { buyingCost: exact("buyingCost"), sellingPrice: exact("sellingPrice") },
      agent: { commissionValue: exact("commissionValue") },
      cancellation: { exchangeRate: exact("exchangeRate") },
    },
  });

// Why this weird global trick? Next.js reloads code a lot during
// development. Without this, it would open a NEW database connection
// every time you save a file, and eventually crash from too many
// connections. This keeps ONE connection reused everywhere.
const globalForPrisma = globalThis as unknown as { prisma?: ReturnType<typeof createClient> };

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
