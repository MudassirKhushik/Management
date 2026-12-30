// The full package form. It adds a booking, or (mode "quotation") saves the same
// details as a quotation. Given a saved quotation it starts filled in.

"use client";

import { useAgencyTheme } from "@/src/hooks/useAgencyTheme";
import { todayInPakistan } from "@/src/lib/subscription";
import { useState } from "react";
import { useRouter } from "next/navigation";
import GlobalHeaderFields from "@/src/components/booking/GlobalHeaderFields";
import PricingFooterFields from "@/src/components/booking/PricingFooterFields";
import FlightSegmentFields from "@/src/components/booking/FlightSegmentFields";
import {
  HotelRowFields,
  TransportRowFields,
  VisaRowFields,
  SectionCard,
} from "@/src/components/booking/PackageSections";
import {
  emptyGlobalHeader,
  emptyFooterData,
  GlobalHeaderData,
  FooterData,
} from "@/src/lib/sharedBookingFields";
import { HotelRow, emptyHotelRow } from "@/src/lib/hotelBookingTypes";
import { TransportRow, emptyTransportRow } from "@/src/lib/transportBookingTypes";
import { FlightRow, emptyFlightRow } from "@/src/lib/flightBookingTypes";
import { VisaRow, emptyVisaRow } from "@/src/lib/visaBookingTypes";
import type { SavedQuotation } from "@/src/lib/quotations";
import { sendJson } from "@/src/lib/sendJson";
import { calculatePackageLineItems, sumLineItems } from "@/src/lib/pricingCalculations";

const inputClass =
  "w-full border bg-white text-sm";
const labelClass = "mb-1.5 block text-sm font-medium text-gray-700";

const TRIP = { title: "", people: "1", validUntil: "" };
type Props = {
  mode?: "booking" | "quotation";
  saved?: SavedQuotation; // where the details come from
  editing?: boolean; // quotation mode: change `saved` instead of adding a new one
};

export function PackageBookingForm({ mode = "booking", saved, editing = false }: Props) {
  const router = useRouter();
  const { agencyName } = useAgencyTheme();
  const isQuote = mode === "quotation";
  const data = saved?.data;
  const [trip, setTrip] = useState(saved ? { title: saved.title, people: String(saved.people), validUntil: editing ? saved.validUntil : "" } : TRIP);
  const [header, setHeader] = useState<GlobalHeaderData>({ ...emptyGlobalHeader, agentName: agencyName, currency: "PKR", guestName: saved?.clientName ?? "", mobileNo: saved?.mobileNo ?? "" });
  const [footer, setFooter] = useState<FooterData>({ ...emptyFooterData, discount: data?.discount ?? 0, vatPercent: data?.vatPercent ?? 0, note: data?.note ?? "" });
  const [exchangeRate, setExchangeRate] = useState(data ? String(data.exchangeRate) : "");
  const [showBreakdown, setShowBreakdown] = useState(false);

  const [includeHotels, setIncludeHotels] = useState(data?.includeHotels ?? false);
  const [includeTransports, setIncludeTransports] = useState(data?.includeTransports ?? false);
  const [includeFlights, setIncludeFlights] = useState(data?.includeFlights ?? false);
  const [includeVisas, setIncludeVisas] = useState(data?.includeVisas ?? false);

  const [hotels, setHotels] = useState<HotelRow[]>(() => startRows(data?.hotels, emptyHotelRow));
  const [transportSegments, setTransportSegments] = useState<TransportRow[]>(() => startRows(data?.transportSegments, emptyTransportRow));
  const [flightSegments, setFlightSegments] = useState<FlightRow[]>(() => startRows(data?.flightSegments, emptyFlightRow));
  const [visaEntries, setVisaEntries] = useState<VisaRow[]>(() => startRows(data?.visaEntries, emptyVisaRow));

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [initialPaidAmount, setInitialPaidAmount] = useState("");
  const [initialBankAccountId, setInitialBankAccountId] = useState("");

  const rate = parseFloat(exchangeRate) || 1;

  const lines = calculatePackageLineItems(
    {
      hotels: includeHotels ? hotels : [],
      transportSegments: includeTransports ? transportSegments : [],
      flightSegments: includeFlights ? flightSegments : [],
      visaEntries: includeVisas ? visaEntries : [],
    },
    rate
  );
  const { grossBuying, grossSelling } = sumLineItems(lines);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!includeHotels && !includeTransports && !includeFlights && !includeVisas) {
      setError("Select at least one section to include in this package.");
      return;
    }
    if (includeHotels && (!exchangeRate || parseFloat(exchangeRate) <= 0)) {
      setError("Enter an exchange rate — hotel prices are in SAR and need converting to PKR.");
      return;
    }

    const details = { exchangeRate: rate, includeHotels, includeTransports, includeFlights, includeVisas, hotels, transportSegments, flightSegments, visaEntries };
    setSaving(true);

    if (isQuote) {
      try {
        const body = { ...trip, clientName: header.guestName, mobileNo: header.mobileNo, ...details, discount: footer.discount, vatPercent: footer.vatPercent, note: footer.note };
        await sendJson(editing ? `/api/quotations/${saved!.id}` : "/api/quotations", editing ? "PUT" : "POST", body);
        router.push("/portal/quotations");
        router.refresh();
      } catch (err) {
        setError((err as Error).message);
        setSaving(false);
      }
      return;
    }

    try {
      const res = await fetch("/api/travelers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...header,
          ...footer,
          ...details,
          showBreakdown,
          quotationId: saved?.id,
        }),
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Server rejected the booking");
      }
      const created = await res.json();

      const paid = parseFloat(initialPaidAmount);
      if (paid > 0) {
        const payRes = await fetch("/api/payments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bookingType: "package",
            bookingId: created.id,
            amount: paid,
            paidOn: todayInPakistan(),
            bankAccountId: initialBankAccountId || null,
          }),
        });
        if (!payRes.ok) {
          alert("Booking saved, but the initial payment could not be recorded. Please add it from the Edit page.");
        }
      }

      router.push("/portal/travelers/manage");
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Could not save the booking. Please check the fields and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl p-4 md:p-8">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight text-brand">{isQuote ? (editing ? "Edit Quotation" : "New Quotation") : "Full Package Booking"}</h1>

      {!isQuote && saved && (
        <p className="-mt-3 mb-6 text-sm text-gray-600">Filled in from quotation {saved.quoteNumber}. Complete what is missing, such as passport numbers, then save.</p>
      )}

      {/* A quotation may leave out what is not known yet, so the browser does not insist. */}
      <form onSubmit={handleSubmit} noValidate={isQuote} className="space-y-5">
        {isQuote ? (
          <QuoteFields trip={trip} setTrip={setTrip} header={header} setHeader={setHeader} />
        ) : (
          <GlobalHeaderFields
            value={header}
            onChange={(field, value) => setHeader((h) => ({ ...h, [field]: value }))}
          />
        )}

        <section className="rounded-xl border border-ink/10 bg-white shadow-xs p-5">
          <h2 className="text-base font-semibold text-ink mb-4">
            Exchange Rate
          </h2>
          <div>
            <label className={labelClass}>Exchange Rate (1 SAR = ? PKR)</label>
            <input
              type="number"
              step="0.01"
              className={inputClass}
              placeholder="e.g. 75"
              value={exchangeRate}
              onChange={(e) => setExchangeRate(e.target.value)}
              required={includeHotels}
            />
            <p className="text-xs text-gray-600 mt-1">
              Converts hotel prices (entered in SAR) into the package's PKR total. Vendors are picked per hotel/transfer/flight/applicant below.
            </p>
          </div>
        </section>

        <SectionCard
          title="Hotels"
          enabled={includeHotels}
          onToggle={setIncludeHotels}
          onAdd={() => setHotels((r) => [...r, emptyHotelRow()])}
          addLabel="+ Add Another Hotel"
        >
          {hotels.map((row, i) => (
            <HotelRowFields
              key={row.id}
              row={row}
              index={i}
              exchangeRate={rate}
              onChange={(field, value) =>
                setHotels((rows) => rows.map((r) => (r.id === row.id ? { ...r, [field]: value } : r)))
              }
              onRemove={() => setHotels((rows) => (rows.length > 1 ? rows.filter((r) => r.id !== row.id) : rows))}
            />
          ))}
        </SectionCard>

        <SectionCard
          title="Transport"
          enabled={includeTransports}
          onToggle={setIncludeTransports}
          onAdd={() => setTransportSegments((r) => [...r, emptyTransportRow()])}
          addLabel="+ Add Another Transfer"
        >
          {transportSegments.map((row, i) => (
            <TransportRowFields
              key={row.id}
              row={row}
              index={i}
              currency={header.currency}
              onChange={(field, value) =>
                setTransportSegments((rows) => rows.map((r) => (r.id === row.id ? { ...r, [field]: value } : r)))
              }
              onRemove={() =>
                setTransportSegments((rows) => (rows.length > 1 ? rows.filter((r) => r.id !== row.id) : rows))
              }
            />
          ))}
        </SectionCard>

        <SectionCard
          title="Flights"
          enabled={includeFlights}
          onToggle={setIncludeFlights}
          onAdd={() => setFlightSegments((r) => [...r, emptyFlightRow()])}
          addLabel="+ Add Another Flight"
        >
          {flightSegments.map((row, i) => (
            <FlightSegmentFields
              key={row.id}
              row={row}
              index={i}
              currency={header.currency}
              onChange={(field, value) =>
                setFlightSegments((rows) => rows.map((r) => (r.id === row.id ? { ...r, [field]: value } : r)))
              }
              onRemove={() =>
                setFlightSegments((rows) => (rows.length > 1 ? rows.filter((r) => r.id !== row.id) : rows))
              }
            />
          ))}
        </SectionCard>

        <SectionCard
          title="Visas"
          enabled={includeVisas}
          onToggle={setIncludeVisas}
          onAdd={() => setVisaEntries((r) => [...r, emptyVisaRow()])}
          addLabel="+ Add Another Applicant"
        >
          {visaEntries.map((row, i) => (
            <VisaRowFields
              key={row.id}
              row={row}
              index={i}
              currency={header.currency}
              onChange={(field, value) =>
                setVisaEntries((rows) => rows.map((r) => (r.id === row.id ? { ...r, [field]: value } : r)))
              }
              onRemove={() => setVisaEntries((rows) => (rows.length > 1 ? rows.filter((r) => r.id !== row.id) : rows))}
            />
          ))}
        </SectionCard>

        {!isQuote && (
        <section className="rounded-xl border border-ink/10 bg-white shadow-xs p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink">
                Show Breakdown on Invoice
              </h2>
              <p className="text-xs text-gray-600 mt-1">
                When off, the client's Invoice shows only the overall total. Turn on to also show each line's Sell Total.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowBreakdown((v) => !v)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${showBreakdown ? "" : "bg-gray-200"}`}
              style={showBreakdown ? { backgroundColor: "var(--brand)" } : undefined}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${showBreakdown ? "translate-x-6" : "translate-x-1"}`} />
            </button>
          </div>
        </section>
        )}

        <PricingFooterFields
          value={footer}
          onChange={(field, value) => setFooter((f) => ({ ...f, [field]: value }))}
          grossBuying={grossBuying}
          grossSelling={grossSelling}
          initialPaidAmount={initialPaidAmount}
          onInitialPaidAmountChange={setInitialPaidAmount}
          forQuotation={isQuote}
          initialBankAccountId={initialBankAccountId}
          onInitialBankAccountIdChange={setInitialBankAccountId}
        />

        {error && <p className="text-red-700 text-sm font-medium">{error}</p>}

        <button
          type="submit"
          className="w-full rounded-lg py-3 text-white font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
          style={{ backgroundColor: "var(--brand)" }}
          disabled={saving}
        >
          {saving ? "Saving..." : isQuote ? "Save Quotation" : "Save Package Booking"}
        </button>
      </form>
    </div>
  );
}

// Saved rows get new ids: React needs them, and they are not the ids of any booking.
function startRows<T extends { id: string }>(rows: T[] | undefined, empty: () => T): T[] {
  return rows?.length ? rows.map((row) => ({ ...row, id: crypto.randomUUID() })) : [empty()];
}

function QuoteFields({ trip, setTrip, header, setHeader }: {
  trip: typeof TRIP;
  setTrip: React.Dispatch<React.SetStateAction<typeof TRIP>>;
  header: GlobalHeaderData;
  setHeader: React.Dispatch<React.SetStateAction<GlobalHeaderData>>;
}) {
  const label = "block text-sm font-medium text-gray-700";
  const input = "mt-1.5 w-full border bg-white text-sm font-normal";
  return (
    <section className="rounded-xl border border-ink/10 bg-white p-5 shadow-xs">
      <h2 className="text-base font-semibold text-ink">Client and trip</h2>
      <p className="mb-4 mt-0.5 text-sm text-gray-600">Below, fill in only what the price needs. Names and passport numbers can wait until the client says yes.</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className={label}>Client name<input className={input} maxLength={120} value={header.guestName} onChange={(e) => setHeader((h) => ({ ...h, guestName: e.target.value }))} /></label>
        <label className={label}>Mobile / WhatsApp<input type="tel" className={input} maxLength={40} placeholder="+92 300 1234567" value={header.mobileNo} onChange={(e) => setHeader((h) => ({ ...h, mobileNo: e.target.value }))} /></label>
        <label className={label}>Trip<input className={input} maxLength={120} placeholder="e.g. 15 days Umrah" value={trip.title} onChange={(e) => setTrip((t) => ({ ...t, title: e.target.value }))} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className={label}>People<input type="number" min="1" className={input} value={trip.people} onChange={(e) => setTrip((t) => ({ ...t, people: e.target.value }))} /></label>
          <label className={label}>Price valid until<input type="date" className={input} value={trip.validUntil} onChange={(e) => setTrip((t) => ({ ...t, validUntil: e.target.value }))} /></label>
        </div>
      </div>
    </section>
  );
}
