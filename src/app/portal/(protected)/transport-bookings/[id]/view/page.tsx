"use client";

import { formatDateDDMMYYYY } from "@/src/lib/formatDate";
import { formatAmount } from "@/src/lib/formatMoney";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { sumLineItems, calculateFooterTotals } from "@/src/lib/pricingCalculations";
import { ProfitRows } from "@/src/components/booking/ProfitRows";
import PaymentHistorySection from "@/src/components/booking/PaymentHistorySection";
import Spinner from "@/src/components/ui/Spinner";

type SegmentRow = {
  id: string;
  vehicle: string;
  sector: string;
  pickupDate: string;
  pickupTime: string;
  qty: number;
  driverContact: string | null;
  buyingCost: number;
  sellingPrice: number;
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

export default function ViewTransportBookingPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/transport-bookings/${id}`);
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

  const { grossBuying, grossSelling } = sumLineItems(
    booking.segments.map((s) => ({ buyingCost: s.buyingCost, sellingPrice: s.sellingPrice }))
  );
  const totals = calculateFooterTotals({ grossBuying, grossSelling, discount: booking.discount, vatPercent: booking.vatPercent });

  return (
    <div className="mx-auto w-full max-w-7xl p-4 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Transport Booking Details</h1>
        <div className="flex gap-2">
          <button onClick={() => router.push("/portal/transport-bookings/manage")} className="rounded-lg px-4 py-2 text-sm font-semibold border border-ink/15 hover:bg-gray-50 transition-colors">
            Back
          </button>
          <Link href={`/portal/transport-bookings/${booking.id}/edit`} className="rounded-lg px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90" style={{ backgroundColor: "var(--brand)" }}>
            Edit
          </Link>
        </div>
      </div>

      <div className="rounded-xl border border-ink/10 bg-white shadow-xs p-5 mb-5">
        <h2 className="text-base font-semibold text-ink mb-4">Documents</h2>
        <div className="flex flex-wrap gap-3">
          <a href={`/api/transport-bookings/${booking.id}/pdf?type=invoice`} target="_blank" rel="noopener noreferrer"
            className="rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90" style={{ backgroundColor: "var(--brand)" }}>
            Generate Invoice
          </a>
          <a href={`/api/transport-bookings/${booking.id}/pdf?type=voucher`} target="_blank" rel="noopener noreferrer"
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
        <h2 className="text-base font-semibold text-ink mb-4">Transfers</h2>
        <div className="space-y-3">
          {booking.segments.map((s, i) => (
            <div key={s.id} className="rounded-lg border border-ink/10 bg-paper p-4">
              <p className="text-sm font-semibold text-ink mb-2">Transfer {i + 1} — {s.sector}</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-gray-600">
                <span>Vendor: {s.vendor?.name || "Direct"}</span>
                <span>Vehicle: {s.vehicle}</span>
                <span>Date: {formatDateDDMMYYYY(s.pickupDate) || "—"}</span>
                <span>Time: {s.pickupTime || "—"}</span>
                <span>Qty: {s.qty}</span>
                <span>Driver: {s.driverContact || "—"}</span>
                <span>Buy Total: {formatAmount(s.buyingCost)}</span>
                <span>Sell Total: {formatAmount(s.sellingPrice)}</span>
              </div>
            </div>
          ))}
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

      <PaymentHistorySection bookingType="transport" bookingId={booking.id} netTotal={totals.netTotal} currency={booking.currency} readOnly />
    </div>
  );
}