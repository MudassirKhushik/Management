"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { IconAction } from "@/src/components/portal/IconAction";
import { IconChat, IconCopy, IconEdit, IconInvoice, IconTrash } from "@/src/components/portal/NavIcons";
import { quotationMessage, whatsAppUrl } from "@/src/lib/clientMessages";
import { sendJson } from "@/src/lib/sendJson";

type Props = {
  quote: { id: string; quoteNumber: string; clientName: string; title: string };
  agencyName: string;
  shareKey: string | null;
  waNumber: string;
  canBook: boolean;
};

export function QuotationActions({ quote, agencyName, shareKey, waNumber, canBook }: Props) {
  const router = useRouter();
  const path = `/portal/quotations/${quote.id}`;
  const pdf = `/api/quotations/${quote.id}/pdf`;

  function send() {
    const about = { guestName: quote.clientName, agencyName, booking: quote.title };
    window.open(whatsAppUrl(waNumber, quotationMessage(about, `${window.location.origin}${pdf}?key=${shareKey}`)), "_blank", "noopener");
  }

  async function remove() {
    if (!confirm(`Delete quotation ${quote.quoteNumber}? This cannot be undone.`)) return;
    try {
      await sendJson(`/api/quotations/${quote.id}`, "DELETE");
      router.refresh();
    } catch (err) {
      alert((err as Error).message);
    }
  }

  return (
    <div className="flex items-center justify-end gap-1">
      {canBook && (
        <Link href={`/portal/travelers/add?quotation=${quote.id}`} className="mr-1 whitespace-nowrap rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-white hover:opacity-90">
          Make booking
        </Link>
      )}
      <IconAction label="Send on WhatsApp" onClick={send} disabled={!shareKey}><IconChat /></IconAction>
      <IconAction label="Quotation PDF" href={pdf} newTab><IconInvoice /></IconAction>
      <IconAction label="Edit" href={`${path}/edit`}><IconEdit /></IconAction>
      <IconAction label="Copy" href={`/portal/quotations/add?from=${quote.id}`}><IconCopy /></IconAction>
      <IconAction label="Delete" onClick={remove}><IconTrash /></IconAction>
    </div>
  );
}
