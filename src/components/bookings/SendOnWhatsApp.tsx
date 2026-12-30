"use client";

import { secondaryButton } from "@/src/components/portal/ui";
import { useAgencyTheme } from "@/src/hooks/useAgencyTheme";
import { BOOKING_KINDS, type BookingKind } from "@/src/lib/bookingKinds";
import type { BookingListRow } from "@/src/lib/bookingList";
import { reminderMessage, voucherMessage, whatsAppUrl } from "@/src/lib/clientMessages";

export function SendOnWhatsApp({ kind, row }: { kind: BookingKind; row: BookingListRow }) {
  const { agencyName } = useAgencyTheme();
  const { name, api } = BOOKING_KINDS[kind];
  const about = {
    guestName: row.guestName,
    agencyName,
    booking: [name.toLowerCase(), "booking", row.voucherNumber].filter(Boolean).join(" "),
  };
  const amount = `${row.currency} ${row.remaining.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
  const open = (text: string) => window.open(whatsAppUrl(row.waNumber, text), "_blank", "noopener");

  return (
    <div className="flex flex-wrap items-center gap-3">
      {row.voucherKey && (
        <button
          type="button"
          className={secondaryButton}
          onClick={() => open(voucherMessage(about, `${window.location.origin}${api}/${row.id}/pdf?type=voucher&key=${row.voucherKey}`))}
        >
          Send voucher
        </button>
      )}
      {row.remaining >= 1 && (
        <button type="button" className={secondaryButton} onClick={() => open(reminderMessage(about, amount))}>
          Send payment reminder ({amount})
        </button>
      )}
      <p className="text-sm text-gray-600">
        {row.waNumber
          ? `Opens WhatsApp for +${row.waNumber}. You can change the message before you send it.`
          : "This booking has no number with a country code, so WhatsApp will ask you who to send to."}
      </p>
    </div>
  );
}
