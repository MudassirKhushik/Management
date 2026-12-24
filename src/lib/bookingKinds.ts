// src/lib/bookingKinds.ts
// Names and addresses of the booking types. Safe to import in browser code.

export type BookingKind = "package" | "hotel" | "transport" | "flight" | "visa";

export const BOOKING_KINDS: Record<BookingKind, { name: string; path: string; api: string }> = {
  package: { name: "Package", path: "/portal/travelers", api: "/api/travelers" },
  hotel: { name: "Hotel", path: "/portal/hotel-bookings", api: "/api/hotel-bookings" },
  transport: { name: "Transport", path: "/portal/transport-bookings", api: "/api/transport-bookings" },
  flight: { name: "Flight", path: "/portal/flight-bookings", api: "/api/flight-bookings" },
  visa: { name: "Visa", path: "/portal/visa-bookings", api: "/api/visa-bookings" },
};

export const ALL_KINDS = Object.keys(BOOKING_KINDS) as BookingKind[];
