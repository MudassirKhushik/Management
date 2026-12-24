// src/lib/sectionBuilders.ts
//
// Row builders shared by the standalone booking routes AND the Package
// (travelers) routes. Moved out of api/travelers/route.ts because Next.js
// route files should only export HTTP handlers.
// Validation happens here, BEFORE any database write.

import { parseFlightTime } from "@/src/lib/flightTime";
import { BadRequestError, int, num, optDate, reqDate, str } from "@/src/lib/validation";

export function hotelRows(rows: any[] | undefined, defaultMealPlan: string | null) {
  return (rows || []).map((row, i) => {
    const n = i + 1;
    const checkIn = reqDate(row.checkIn, `Hotel ${n} check-in`);
    const checkOut = reqDate(row.checkOut, `Hotel ${n} check-out`);
    if (checkOut.getTime() < checkIn.getTime()) {
      throw new BadRequestError(`Hotel ${n}: check-out cannot be before check-in.`);
    }
    return {
      vendorId: row.vendorId || null,
      hotelName: str(row.hotelName),
      city: str(row.city),
      roomType: str(row.roomType),
      checkIn,
      checkOut,
      rooms: int(row.rooms, `Hotel ${n} rooms`, 1),
      adults: int(row.adults, `Hotel ${n} adults`, 1),
      children: int(row.children, `Hotel ${n} children`, 0),
      infants: int(row.infants, `Hotel ${n} infants`, 0),
      mealPlan: row.mealPlan || defaultMealPlan,
      confirmationNo: row.confirmationNo || null,
      buyingRatePerNight: num(row.buyingRatePerNight, `Hotel ${n} buying rate`),
      sellingRatePerNight: num(row.sellingRatePerNight, `Hotel ${n} selling rate`),
    };
  });
}

export function transportRows(rows: any[] | undefined) {
  return (rows || []).map((row, i) => {
    const n = i + 1;
    return {
      vendorId: row.vendorId || null,
      vehicle: str(row.vehicle),
      sector: str(row.sector),
      pickupDate: reqDate(row.pickupDate, `Transport ${n} pickup date`),
      pickupTime: row.pickupTime || "",
      qty: int(row.qty, `Transport ${n} quantity`, 1),
      driverContact: row.driverContact || null,
      buyingCost: num(row.buyingCost, `Transport ${n} buying cost`),
      sellingPrice: num(row.sellingPrice, `Transport ${n} selling price`),
    };
  });
}

export function flightRows(rows: any[] | undefined) {
  return (rows || []).map((row, i) => {
    const n = i + 1;
    return {
      vendorId: row.vendorId || null,
      airline: str(row.airline),
      flightNo: str(row.flightNo),
      pnr: row.pnr || null,
      departureAirport: str(row.departureAirport),
      arrivalAirport: str(row.arrivalAirport),
      departureDateTime: reqDate(parseFlightTime(row.departureDateTime), `Flight ${n} departure`),
      arrivalDateTime: reqDate(parseFlightTime(row.arrivalDateTime), `Flight ${n} arrival`),
      travelClass: row.travelClass || null,
      adults: int(row.adults, `Flight ${n} adults`, 0),
      children: int(row.children, `Flight ${n} children`, 0),
      infants: int(row.infants, `Flight ${n} infants`, 0),
      baggage: row.baggage || null,
      passengerNames: Array.isArray(row.passengerNames)
        ? row.passengerNames.map((x: string) => String(x).trim()).filter(Boolean).join("\n") || null
        : row.passengerNames || null,
      adultBuyingPricePerLeg: num(row.adultBuyingPricePerLeg, `Flight ${n} adult buying price`),
      adultSellingPricePerLeg: num(row.adultSellingPricePerLeg, `Flight ${n} adult selling price`),
      childBuyingPricePerLeg: num(row.childBuyingPricePerLeg, `Flight ${n} child buying price`),
      childSellingPricePerLeg: num(row.childSellingPricePerLeg, `Flight ${n} child selling price`),
      infantBuyingPricePerLeg: num(row.infantBuyingPricePerLeg, `Flight ${n} infant buying price`),
      infantSellingPricePerLeg: num(row.infantSellingPricePerLeg, `Flight ${n} infant selling price`),
    };
  });
}

// NOTE: processingType / submissionDate / expiryDate are changed in Batch 0B
// (Visa Processing Type removed, dates renamed). Untouched in 0A on purpose.
export function visaRows(rows: any[] | undefined) {
  return (rows || []).map((row, i) => {
    const n = i + 1;
    return {
      vendorId: row.vendorId || null,
      visaCategory: str(row.visaCategory),
      applicantName: str(row.applicantName),
      passportNumber: str(row.passportNumber),
      companyName: row.companyName || null,
      processingType: row.processingType || null,
      submissionDate: optDate(row.submissionDate, `Visa ${n} submission date`),
      expiryDate: optDate(row.expiryDate, `Visa ${n} expiry date`),
      buyingCost: num(row.buyingCost, `Visa ${n} buying cost`),
      sellingPrice: num(row.sellingPrice, `Visa ${n} selling price`),
    };
  });
}

// Package wizard: sections toggled off create nothing, so unticking a box
// and saving genuinely removes those rows.
export function buildSectionCreates(body: any) {
  return {
    hotels: { create: body.includeHotels ? hotelRows(body.hotels, null) : [] },
    transportSegments: { create: body.includeTransports ? transportRows(body.transportSegments) : [] },
    flightSegments: { create: body.includeFlights ? flightRows(body.flightSegments) : [] },
    visaEntries: { create: body.includeVisas ? visaRows(body.visaEntries) : [] },
  };
}

// Every row of every ENABLED section — used for the vendor ownership check.
export function packageRowsForVendorCheck(body: any) {
  return [
    ...(body.includeHotels ? body.hotels || [] : []),
    ...(body.includeTransports ? body.transportSegments || [] : []),
    ...(body.includeFlights ? body.flightSegments || [] : []),
    ...(body.includeVisas ? body.visaEntries || [] : []),
  ];
}
