// Icon and colour of each booking type.

import {
  IconFlight, IconHotel, IconPackage, IconTransport, IconVisa,
} from "@/src/components/portal/NavIcons";
import { ALL_KINDS, BOOKING_KINDS, type BookingKind } from "@/src/lib/bookingKinds";

const LOOKS: Record<BookingKind, { color: string; Icon: () => React.ReactNode }> = {
  package: { color: "#6A4CE2", Icon: IconPackage },
  hotel: { color: "#D9480F", Icon: IconHotel },
  transport: { color: "#0B8F74", Icon: IconTransport },
  flight: { color: "#1F74D6", Icon: IconFlight },
  visa: { color: "#C7317A", Icon: IconVisa },
};

export const BOOKING_TYPES = ALL_KINDS.map((kind) => ({ kind, ...BOOKING_KINDS[kind], ...LOOKS[kind] }));

// "own" = the type's own colour, "brand" = the agency's colour.
export function KindIcon({ kind, tone }: { kind: BookingKind; tone: "own" | "brand" }) {
  const type = LOOKS[kind];
  return <IconTile color={tone === "own" ? type.color : "var(--brand)"}><type.Icon /></IconTile>;
}

// An icon on a soft tint of its own colour.
export function IconTile({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span
      aria-hidden
      className="flex size-9 shrink-0 items-center justify-center rounded-lg"
      style={{ color, backgroundColor: `color-mix(in srgb, ${color} 12%, white)` }}
    >
      {children}
    </span>
  );
}
