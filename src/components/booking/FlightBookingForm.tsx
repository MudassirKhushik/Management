"use client";

import { useAgencyTheme } from "@/src/hooks/useAgencyTheme";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CopyNote } from "@/src/components/booking/CopyNote";
import FlightSegmentFields from "@/src/components/booking/FlightSegmentFields";
import GlobalHeaderFields from "@/src/components/booking/GlobalHeaderFields";
import PaymentHistorySection from "@/src/components/booking/PaymentHistorySection";
import PricingFooterFields from "@/src/components/booking/PricingFooterFields";
import { PageBody, PageHeader } from "@/src/components/portal/ui";
import Spinner from "@/src/components/ui/Spinner";
import { emptyFlightRow, flightRowFrom, type FlightRow } from "@/src/lib/flightBookingTypes";
import { calculateFlightSegmentTotals, calculateFooterTotals, sumLineItems } from "@/src/lib/pricingCalculations";
import { sendJson } from "@/src/lib/sendJson";
import { agentFieldsFrom, emptyFooterData, emptyGlobalHeader, type FooterData, type GlobalHeaderData } from "@/src/lib/sharedBookingFields";
import { todayInPakistan } from "@/src/lib/subscription";

// Adds a flight booking, or edits one when `id` is given. With `copyId` the form
// starts filled from that booking and saves a new one.
export function FlightBookingForm({ id, copyId }: { id?: string; copyId?: string }) {
  const sourceId = id ?? copyId;
  const router = useRouter();
  const { agencyName } = useAgencyTheme();
  const [header, setHeader] = useState<GlobalHeaderData>({ ...emptyGlobalHeader, agentName: agencyName, currency: "PKR" });
  const [footer, setFooter] = useState<FooterData>(emptyFooterData);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [segments, setSegments] = useState<FlightRow[]>(() => (sourceId ? [] : [emptyFlightRow()]));
  const [paidNow, setPaidNow] = useState("");
  const [bankAccountId, setBankAccountId] = useState("");
  const [loading, setLoading] = useState(!!sourceId);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!sourceId) return;
    fetch(`/api/flight-bookings/${sourceId}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("Could not load this booking."))))
      .then((b) => {
        setHeader({
          agentName: b.agentName, guestName: b.guestName, nationality: b.nationality,
          mobileNo: b.mobileNo || "", referenceNo: copyId ? "" : b.referenceNo || "", currency: b.currency,
        });
        setFooter({ discount: b.discount, vatPercent: b.vatPercent, paymentType: b.paymentType || "", note: b.note || "", ...agentFieldsFrom(b) });
        setShowBreakdown(b.showBreakdown);
        setSegments(b.segments.map(flightRowFrom).map((f: FlightRow) => (copyId ? { ...f, pnr: "" } : f)));
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [sourceId, copyId]);

  const { grossBuying, grossSelling } = sumLineItems(
    segments.map(calculateFlightSegmentTotals).map((t) => ({ buyingCost: t.buyingTotal, sellingPrice: t.sellingTotal }))
  );
  const { netTotal } = calculateFooterTotals({ grossBuying, grossSelling, discount: footer.discount, vatPercent: footer.vatPercent });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const body = { ...header, ...footer, showBreakdown, segments };
    try {
      if (id) {
        await sendJson(`/api/flight-bookings/${id}`, "PUT", body);
      } else {
        const created = await sendJson<{ id: string }>("/api/flight-bookings", "POST", body);
        const amount = parseFloat(paidNow);
        if (amount > 0) {
          await sendJson("/api/payments", "POST", {
            bookingType: "flight", bookingId: created.id, amount, paidOn: todayInPakistan(), bankAccountId: bankAccountId || null,
          }).catch(() => alert("Booking saved, but the initial payment could not be recorded. Please add it from the Edit page."));
        }
      }
      router.push("/portal/flight-bookings/manage");
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  if (loading) return <Spinner label="Loading booking..." />;
  if (sourceId && segments.length === 0 && error) return <p className="p-8 text-red-700">{error}</p>;

  return (
    <PageBody>
      <PageHeader title={`${id ? "Edit" : copyId ? "Copy" : "Add"} Flight Booking`} />
      {copyId && <CopyNote />}
      <form onSubmit={save} className="space-y-5">
        <GlobalHeaderFields value={header} onChange={(field, value) => setHeader((h) => ({ ...h, [field]: value }))} />

        <section className="rounded-xl border border-ink/10 bg-white p-5 shadow-xs">
          <h2 className="mb-4 text-base font-semibold text-ink">Flights</h2>
          <div className="space-y-4">
            {segments.map((row, i) => (
              <FlightSegmentFields
                key={row.id}
                row={row}
                index={i}
                currency="PKR"
                onChange={(field, value) => setSegments((rows) => rows.map((r) => (r.id === row.id ? { ...r, [field]: value } : r)))}
                onRemove={() => setSegments((rows) => (rows.length > 1 ? rows.filter((r) => r.id !== row.id) : rows))}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => setSegments((rows) => [...rows, emptyFlightRow()])}
            className="mt-4 w-full rounded-lg border-2 border-dashed border-brand py-2.5 text-sm font-semibold text-brand transition-colors hover:bg-black/[0.02]"
          >
            + Add Another Flight
          </button>
        </section>

        <label className="flex items-start gap-3 rounded-xl border border-ink/10 bg-white p-5 shadow-xs">
          <input type="checkbox" checked={showBreakdown} onChange={(e) => setShowBreakdown(e.target.checked)} className="mt-1 size-4 accent-brand" />
          <span>
            <span className="block text-base font-semibold text-ink">Show Breakdown on Invoice</span>
            <span className="text-xs font-normal text-gray-600">When off, the client&apos;s invoice shows only the total. Turn on to show the price of each flight too.</span>
          </span>
        </label>

        <PricingFooterFields
          value={footer}
          onChange={(field, value) => setFooter((f) => ({ ...f, [field]: value }))}
          grossBuying={grossBuying}
          grossSelling={grossSelling}
          {...(id
            ? { bookingId: id, bookingType: "flight" as const }
            : {
                initialPaidAmount: paidNow, onInitialPaidAmountChange: setPaidNow,
                initialBankAccountId: bankAccountId, onInitialBankAccountIdChange: setBankAccountId,
              })}
        />

        {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
        <button disabled={saving} className="w-full rounded-lg bg-brand py-3 font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50">
          {saving ? "Saving..." : id ? "Save Changes" : copyId ? "Save as New Booking" : "Save Flight Booking"}
        </button>
      </form>
      {id && <PaymentHistorySection bookingType="flight" bookingId={id} netTotal={netTotal} currency="PKR" />}
    </PageBody>
  );
}
