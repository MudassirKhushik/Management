"use client";

import { formatFlightTime } from "@/src/lib/flightTime";
import { formatAmount } from "@/src/lib/formatMoney";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { calculateFlightSegmentTotals, sumLineItems, calculateFooterTotals } from "@/src/lib/pricingCalculations";
import { ProfitRows } from "@/src/components/booking/ProfitRows";
import PaymentHistorySection from "@/src/components/booking/PaymentHistorySection";
import Spinner from "@/src/components/ui/Spinner";

type SegmentRow = {
  id: string;
  airline: string;
  flightNo: string;
  pnr: string | null;
  departureAirport: string;
  arrivalAirport: string;
  departureDateTime: string;
  arrivalDateTime: string;
  travelClass: string | null;
  adults: number;
  children: number;
  infants: number;
  baggage: string | null;
  passengerNames: string | null;
  adultBuyingPricePerLeg: number;
  adultSellingPricePerLeg: number;
  childBuyingPricePerLeg: number;
  childSellingPricePerLeg: number;
  infantBuyingPricePerLeg: number;
  infantSellingPricePerLeg: number;
  vendor: { id: string; name: string } | null;
};

type Booking = {
  id: string;
  agentName: string;
  guestName: string;
  nationality: string;
  mobileNo: string;
  referenceNo: string | null;
  voucherNumber: string | null;
  currency: string;
  discount: number;
  vatPercent: number;
  paymentType: string | null;
  paymentStatus: string | null;
  note: string | null;
  createdAt: string;
  agent: { name: string } | null;
  agentId: string | null;
  commissionType: string | null;
  commissionValue: number;
  segments: SegmentRow[];
};

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between py-1.5 border-b border-ink/10 last:border-0">
      <span className="text-sm text-gray-600">{label}</span>
      <span className="text-sm font-medium text-ink text-right">{value ?? "—"}</span>
    </div>
  );
}

export default function ViewFlightBookingPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/flight-bookings/${id}`);
        if (!res.ok) throw new Error("Not found");
        setBooking(await res.json());
      } catch (err) {
        console.error(err);
        setError("Could not load this booking.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  if (loading) return <Spinner label="Loading booking..." />;
  if (error || !booking) return <p className="p-6 text-red-700">{error || "Booking not found."}</p>;

  const rowTotals = booking.segments.map((s) => calculateFlightSegmentTotals(s));
  const { grossBuying, grossSelling } = sumLineItems(
    rowTotals.map((t) => ({ buyingCost: t.buyingTotal, sellingPrice: t.sellingTotal }))
  );
  const totals = calculateFooterTotals({
    grossBuying,
    grossSelling,
    discount: booking.discount,
    vatPercent: booking.vatPercent,
  });

  return (
    <div className="mx-auto w-full max-w-7xl p-4 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Flight Booking Details</h1>
        <div className="flex gap-2">
          <button onClick={() => router.push("/portal/flight-bookings/manage")} className="rounded-lg px-4 py-2 text-sm font-semibold border border-ink/15 hover:bg-gray-50 transition-colors">
            Back
          </button>
          <Link href={`/portal/flight-bookings/${booking.id}/edit`} className="rounded-lg px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90" style={{ backgroundColor: "var(--brand)" }}>
            Edit
          </Link>
        </div>
      </div>

      <div className="rounded-xl border border-ink/10 bg-white shadow-xs p-5 mb-5">
        <h2 className="text-base font-semibold text-ink mb-4">Documents</h2>
        <div className="flex flex-wrap gap-3">
          <a href={`/api/flight-bookings/${booking.id}/pdf?type=invoice`} target="_blank" rel="noopener noreferrer"
            className="rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90" style={{ backgroundColor: "var(--brand)" }}>
            Generate Invoice
          </a>
          <a href={`/api/flight-bookings/${booking.id}/pdf?type=voucher`} target="_blank" rel="noopener noreferrer"
            className="rounded-lg px-5 py-2.5 text-sm font-semibold border-2 transition-colors hover:bg-black/[0.02]" style={{ borderColor: "var(--brand)", color: "var(--brand)" }}>
            Generate Voucher
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div className="rounded-xl border border-ink/10 bg-white shadow-xs p-5">
          <h2 className="text-base font-semibold text-ink mb-3">Booking Information</h2>
          <DetailRow label="Agent" value={booking.agentName} />
          <DetailRow label="Voucher No." value={booking.voucherNumber} />
          <DetailRow label="Reference No." value={booking.referenceNo} />
          <DetailRow label="Currency" value={booking.currency} />
          <DetailRow label="Payment Type" value={booking.paymentType} />
          <DetailRow label="Payment Status" value={booking.paymentStatus || "Pending"} />
        </div>
        <div className="rounded-xl border border-ink/10 bg-white shadow-xs p-5">
          <h2 className="text-base font-semibold text-ink mb-3">Guest Information</h2>
          <DetailRow label="Guest Name" value={booking.guestName} />
          <DetailRow label="Nationality" value={booking.nationality} />
          <DetailRow label="Mobile No." value={booking.mobileNo} />
        </div>
      </div>

      <div className="rounded-xl border border-ink/10 bg-white shadow-xs p-5 mb-4">
        <h2 className="text-base font-semibold text-ink mb-4">Flights</h2>
        <div className="space-y-3">
          {booking.segments.map((s, i) => {
            const names = (s.passengerNames || "").split("\n").filter(Boolean);
            return (
              <div key={s.id} className="rounded-lg border border-ink/10 bg-paper p-4">
                <p className="text-sm font-semibold text-ink mb-2">
                  Flight {i + 1} — {s.airline} {s.flightNo} ({s.departureAirport} → {s.arrivalAirport})
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-gray-600">
                  <span>Vendor: {s.vendor?.name || "Direct"}</span>
                  <span>PNR: {s.pnr || "—"}</span>
                  <span>Class: {s.travelClass || "—"}</span>
                  <span>Departs: {formatFlightTime(s.departureDateTime)}</span>
                  <span>Arrives: {formatFlightTime(s.arrivalDateTime)}</span>
                  <span>Pax: {s.adults}A {s.children}C {s.infants}I</span>
                  <span>Baggage: {s.baggage || "—"}</span>
                  <span>Buy Total: {formatAmount(rowTotals[i].buyingTotal)}</span>
                  <span>Sell Total: {formatAmount(rowTotals[i].sellingTotal)}</span>
                </div>
                {names.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-ink/10">
                    <p className="text-xs text-gray-600 mb-1">Passengers</p>
                    <ol className="text-xs text-gray-600 space-y-0.5">
                      {names.map((n, ni) => <li key={ni}>{ni + 1}. {n}</li>)}
                    </ol>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl border border-ink/10 bg-white shadow-xs p-5 mb-4">
        <h2 className="text-base font-semibold text-ink mb-3">Pricing Summary</h2>
        <DetailRow label="Gross Selling" value={formatAmount(totals.grossSelling)} />
        <DetailRow label="Discount" value={formatAmount(booking.discount)} />
        <DetailRow label="VAT %" value={`${booking.vatPercent}%`} />
        <DetailRow label="Net Total" value={formatAmount(totals.netTotal)} />
        <ProfitRows booking={booking} profit={totals.profit} />
        {booking.note && <DetailRow label="Note" value={booking.note} />}
      </div>

      <PaymentHistorySection bookingType="flight" bookingId={booking.id} netTotal={totals.netTotal} currency={booking.currency} readOnly />
    </div>
  );
}