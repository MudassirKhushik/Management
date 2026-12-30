"use client";

import { useRef } from "react";
import { IconAction } from "@/src/components/portal/IconAction";
import { IconChat } from "@/src/components/portal/NavIcons";
import { useAgencyTheme } from "@/src/hooks/useAgencyTheme";
import { BOOKING_KINDS, type BookingKind } from "@/src/lib/bookingKinds";
import type { BookingListRow } from "@/src/lib/bookingList";
import { reminderMessage, voucherMessage, whatsAppUrl } from "@/src/lib/clientMessages";

// The chat icon of a booking. With something left to pay it asks "voucher or
// reminder?" in a small menu that floats over the list; otherwise the voucher
// message opens at once.
export function SendOnWhatsApp({ kind, row }: { kind: BookingKind; row: BookingListRow }) {
  const { agencyName } = useAgencyTheme();
  const place = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const { name, api } = BOOKING_KINDS[kind];
  const about = {
    guestName: row.guestName,
    agencyName,
    booking: [name.toLowerCase(), "booking", row.voucherNumber].filter(Boolean).join(" "),
  };
  const amount = `${row.currency} ${row.remaining.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

  function send(text: string) {
    menu.current?.hidePopover();
    window.open(whatsAppUrl(row.waNumber, text), "_blank", "noopener");
  }
  const sendVoucher = () =>
    send(voucherMessage(about, `${window.location.origin}${api}/${row.id}/pdf?type=voucher&key=${row.voucherKey}`));

  function openMenu() {
    const icon = place.current!.getBoundingClientRect();
    menu.current!.style.top = `${icon.bottom + 4}px`;
    menu.current!.style.right = `${document.documentElement.clientWidth - icon.right}px`;
    menu.current!.showPopover();
  }

  const item = "block w-full whitespace-nowrap rounded-md px-3 py-2.5 text-left text-sm font-medium text-ink hover:bg-paper";
  return (
    <div ref={place}>
      <IconAction label="Send on WhatsApp" onClick={row.remaining >= 1 ? openMenu : sendVoucher} disabled={!row.voucherKey}><IconChat /></IconAction>
      <div ref={menu} popover="auto" className="fixed inset-auto m-0 rounded-lg border border-ink/15 bg-white p-1 shadow-lg">
        <button type="button" className={item} onClick={sendVoucher}>Voucher</button>
        <button type="button" className={item} onClick={() => send(reminderMessage(about, amount))}>
          Payment reminder, {amount}
        </button>
      </div>
    </div>
  );
}
