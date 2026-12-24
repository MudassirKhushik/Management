// One place for what each booking type is called, where it lives and its colour.

import {
  IconFlight, IconHotel, IconPackage, IconTransport, IconVisa,
} from "@/src/components/portal/NavIcons";
import type { BookingKind } from "@/src/lib/dashboard";

export const BOOKING_TYPES: {
  kind: BookingKind;
  name: string;
  path: string;
  color: string;
  Icon: () => React.ReactNode;
}[] = [
  { kind: "package", name: "Package", path: "/portal/travelers", color: "#6A4CE2", Icon: IconPackage },
  { kind: "hotel", name: "Hotel", path: "/portal/hotel-bookings", color: "#D9480F", Icon: IconHotel },
  { kind: "transport", name: "Transport", path: "/portal/transport-bookings", color: "#0B8F74", Icon: IconTransport },
  { kind: "flight", name: "Flight", path: "/portal/flight-bookings", color: "#1F74D6", Icon: IconFlight },
  { kind: "visa", name: "Visa", path: "/portal/visa-bookings", color: "#C7317A", Icon: IconVisa },
];

// "own" = the type's own colour, "brand" = soft agency colour, "solid" = full agency colour.
export function KindIcon({ kind, tone }: { kind: BookingKind; tone: "own" | "brand" | "solid" }) {
  const type = BOOKING_TYPES.find((t) => t.kind === kind)!;
  if (tone === "own") return <IconTile color={type.color}><type.Icon /></IconTile>;
  return (
    <span
      aria-hidden
      className={`flex size-8 shrink-0 items-center justify-center rounded ${
        tone === "solid" ? "bg-brand text-white" : "bg-brand-tint text-brand"
      }`}
    >
      <type.Icon />
    </span>
  );
}

export function IconTile({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span
      aria-hidden
      className="flex size-8 shrink-0 items-center justify-center rounded text-white"
      style={{ backgroundColor: color }}
    >
      {children}
    </span>
  );
}
