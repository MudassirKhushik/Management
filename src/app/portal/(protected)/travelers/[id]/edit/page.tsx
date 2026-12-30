// src/app/portal/(protected)/travelers/[id]/edit/page.tsx

"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import GlobalHeaderFields from "@/src/components/booking/GlobalHeaderFields";
import PricingFooterFields from "@/src/components/booking/PricingFooterFields";
import { CopyNote } from "@/src/components/booking/CopyNote";
import PaymentHistorySection from "@/src/components/booking/PaymentHistorySection";
import FlightSegmentFields from "@/src/components/booking/FlightSegmentFields";
import Spinner from "@/src/components/ui/Spinner";
import {
  HotelRowFields,
  TransportRowFields,
  VisaRowFields,
  SectionCard,
} from "@/src/components/booking/PackageSections";
import {
  agentFieldsFrom,
  emptyGlobalHeader,
  emptyFooterData,
  GlobalHeaderData,
  FooterData,
} from "@/src/lib/sharedBookingFields";
import { HotelRow, emptyHotelRow } from "@/src/lib/hotelBookingTypes";
import { TransportRow, emptyTransportRow } from "@/src/lib/transportBookingTypes";
import { FlightRow, emptyFlightRow, flightRowFrom } from "@/src/lib/flightBookingTypes";
import { VisaRow, emptyVisaRow } from "@/src/lib/visaBookingTypes";
import { calculatePackageLineItems, sumLineItems, calculateFooterTotals } from "@/src/lib/pricingCalculations";

const inputClass =
  "w-full border bg-white text-sm";
const labelClass = "mb-1.5 block text-sm font-medium text-gray-700";

export default function EditPackageBookingPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  // "?copy=1": the same form filled from this booking, saved as a new one.
  const copying = useSearchParams().get("copy") === "1";

  const [header, setHeader] = useState<GlobalHeaderData>(emptyGlobalHeader);
  const [footer, setFooter] = useState<FooterData>(emptyFooterData);
  const [exchangeRate, setExchangeRate] = useState("");
  const [showBreakdown, setShowBreakdown] = useState(false);

  const [includeHotels, setIncludeHotels] = useState(false);
  const [includeTransports, setIncludeTransports] = useState(false);
  const [includeFlights, setIncludeFlights] = useState(false);
  const [includeVisas, setIncludeVisas] = useState(false);

  const [hotels, setHotels] = useState<HotelRow[]>([emptyHotelRow()]);
  const [transportSegments, setTransportSegments] = useState<TransportRow[]>([emptyTransportRow()]);
  const [flightSegments, setFlightSegments] = useState<FlightRow[]>([emptyFlightRow()]);
  const [visaEntries, setVisaEntries] = useState<VisaRow[]>([emptyVisaRow()]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadBooking() {
      try {
        const res = await fetch(`/api/travelers/${id}`);
        if (!res.ok) throw new Error("Failed to load");
        const data = await res.json();

        setHeader({
          agentName: data.agentName,
          guestName: data.guestName,
          nationality: data.nationality,
          mobileNo: data.mobileNo || "",
          referenceNo: copying ? "" : data.referenceNo || "",
          currency: data.currency,
        });
        setFooter({
          discount: data.discount,
          vatPercent: data.vatPercent,
          paymentType: data.paymentType || "",
          note: data.note || "",
          ...agentFieldsFrom(data),
        });
        setExchangeRate(String(data.exchangeRate || ""));
        setShowBreakdown(!!data.showBreakdown);
        setIncludeHotels(data.includeHotels);
        setIncludeTransports(data.includeTransports);
        setIncludeFlights(data.includeFlights);
        setIncludeVisas(data.includeVisas);

        if (data.hotels?.length) {
          setHotels(
            data.hotels.map((h: any) => ({
              id: h.id,
              vendorId: h.vendorId || "",
              hotelName: h.hotelName,
              city: h.city,
              roomType: h.roomType,
              checkIn: h.checkIn ? h.checkIn.slice(0, 10) : "",
              checkOut: h.checkOut ? h.checkOut.slice(0, 10) : "",
              rooms: h.rooms,
              adults: h.adults,
              children: h.children,
              infants: h.infants,
              mealPlan: h.mealPlan || "",
              confirmationNo: copying ? "" : h.confirmationNo || "",
              buyingRatePerNight: h.buyingRatePerNight,
              sellingRatePerNight: h.sellingRatePerNight,
            }))
          );
        }
        if (data.transportSegments?.length) {
          setTransportSegments(
            data.transportSegments.map((s: any) => ({
              id: s.id,
              vendorId: s.vendorId || "",
              vehicle: s.vehicle,
              sector: s.sector,
              pickupDate: s.pickupDate ? s.pickupDate.slice(0, 10) : "",
              pickupTime: s.pickupTime || "",
              qty: s.qty,
              driverContact: s.driverContact || "",
              buyingCost: s.buyingCost,
              sellingPrice: s.sellingPrice,
            }))
          );
        }
        if (data.flightSegments?.length) {
          setFlightSegments(
            data.flightSegments.map(flightRowFrom).map((f: FlightRow) => (copying ? { ...f, pnr: "" } : f))
          );
        }
        if (data.visaEntries?.length) {
          setVisaEntries(
            data.visaEntries.map((e: any) => ({
              id: e.id,
              vendorId: e.vendorId || "",
              visaCategory: e.visaCategory,
              applicantName: e.applicantName,
              passportNumber: e.passportNumber,
              companyName: e.companyName || "",
              processingType: e.processingType || "",
              submissionDate: e.submissionDate ? e.submissionDate.slice(0, 10) : "",
              expiryDate: e.expiryDate ? e.expiryDate.slice(0, 10) : "",
              buyingCost: e.buyingCost,
              sellingPrice: e.sellingPrice,
            }))
          );
        }
      } catch (err) {
        console.error(err);
        setError("Could not load this booking.");
      } finally {
        setLoading(false);
      }
    }
    loadBooking();
  }, [id, copying]);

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
  const totals = calculateFooterTotals({
    grossBuying,
    grossSelling,
    discount: footer.discount,
    vatPercent: footer.vatPercent,
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!includeHotels && !includeTransports && !includeFlights && !includeVisas) {
      setError("Select at least one section to include in this package.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(copying ? "/api/travelers" : `/api/travelers/${id}`, {
        method: copying ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...header,
          ...footer,
          exchangeRate: rate,
          showBreakdown,
          includeHotels,
          includeTransports,
          includeFlights,
          includeVisas,
          hotels,
          transportSegments,
          flightSegments,
          visaEntries,
        }),
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Server rejected the update");
      }
      router.push("/portal/travelers/manage");
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Could not save changes. Please check the fields and try again.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Spinner label="Loading booking..." />;

  return (
    <div className="mx-auto w-full max-w-7xl p-4 md:p-8">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight text-ink">{copying ? "Copy" : "Edit"} Package Booking</h1>
      {copying && <CopyNote />}

      <form onSubmit={handleSubmit} className="space-y-5">
        <GlobalHeaderFields
          value={header}
          onChange={(field, value) => setHeader((h) => ({ ...h, [field]: value }))}
        />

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

        <PricingFooterFields
          value={footer}
          onChange={(field, value) => setFooter((f) => ({ ...f, [field]: value }))}
          grossBuying={grossBuying}
          grossSelling={grossSelling}
          bookingId={copying ? undefined : id}
          bookingType="package"
        />

        {error && <p className="text-red-700 text-sm font-medium">{error}</p>}

        <button
          type="submit"
          className="w-full rounded-lg py-3 text-white font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
          style={{ backgroundColor: "var(--brand)" }}
          disabled={saving}
        >
          {saving ? "Saving..." : copying ? "Save as New Booking" : "Save Changes"}
        </button>
      </form>

      {!copying && (
        <div className="mt-5">
        <PaymentHistorySection
          bookingType="package"
          bookingId={id}
          netTotal={totals.netTotal}
          currency={header.currency}
        />
        </div>
      )}
    </div>
  );
}
