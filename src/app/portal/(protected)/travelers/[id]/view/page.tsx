// src/app/portal/(protected)/travelers/[id]/view/page.tsx

"use client";

import { formatDateDDMMYYYY } from "@/src/lib/formatDate";
import { formatFlightTime } from "@/src/lib/flightTime";
import { formatAmount } from "@/src/lib/formatMoney";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  calculateHotelEntryTotals,
  calculateFlightSegmentTotals,
  calculatePackageLineItems,
  sumLineItems,
  calculateFooterTotals,
} from "@/src/lib/pricingCalculations";
import { ProfitRows } from "@/src/components/booking/ProfitRows";
import PaymentHistorySection from "@/src/components/booking/PaymentHistorySection";
import { VisaExpiry } from "@/src/components/booking/VisaExpiry";
import Spinner from "@/src/components/ui/Spinner";

type Booking = {
  id: string;
  agentName: string;
  guestName: string;
  nationality: string;
  mobileNo: string;
  referenceNo: string | null;
  voucherNumber: string | null;
  currency: string;
  exchangeRate: number;
  discount: number;
  vatPercent: number;
  paymentType: string | null;
  paymentStatus: string | null;
  note: string | null;
  includeHotels: boolean;
  includeTransports: boolean;
  includeFlights: boolean;
  includeVisas: boolean;
  createdAt: string;
  agent: { name: string } | null;
  agentId: string | null;
  commissionType: string | null;
  commissionValue: number;
  hotels: any[];
  transportSegments: any[];
  flightSegments: any[];
  visaEntries: any[];
};

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between py-1.5 border-b border-ink/10 last:border-0">
      <span className="text-sm text-gray-600">{label}</span>
      <span className="text-sm font-medium text-ink text-right">{value ?? "—"}</span>
    </div>
  );
}

function SectionBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-ink/10 bg-white shadow-xs p-5 mb-4">
      <h2 className="text-base font-semibold text-ink mb-4">
        {title}
      </h2>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

export default function ViewPackageBookingPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/travelers/${id}`);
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

  const rate = booking.exchangeRate || 1;

  const lines = calculatePackageLineItems(
    {
      hotels: booking.includeHotels ? booking.hotels : [],
      transportSegments: booking.includeTransports ? booking.transportSegments : [],
      flightSegments: booking.includeFlights ? booking.flightSegments : [],
      visaEntries: booking.includeVisas ? booking.visaEntries : [],
    },
    rate
  );
  const { grossBuying, grossSelling } = sumLineItems(lines);
  const totals = calculateFooterTotals({
    grossBuying,
    grossSelling,
    discount: booking.discount,
    vatPercent: booking.vatPercent,
  });

  return (
    <div className="mx-auto w-full max-w-7xl p-4 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Package Booking Details</h1>
        <div className="flex gap-2">
          <button
            onClick={() => router.push("/portal/travelers/manage")}
            className="rounded-lg px-4 py-2 text-sm font-semibold border border-ink/15 hover:bg-gray-50 transition-colors"
          >
            Back
          </button>
          <Link
            href={`/portal/travelers/${booking.id}/edit`}
            className="rounded-lg px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            style={{ backgroundColor: "var(--brand)" }}
          >
            Edit
          </Link>
        </div>
      </div>

      <div className="rounded-xl border border-ink/10 bg-white shadow-xs p-5 mb-5">
        <h2 className="text-base font-semibold text-ink mb-4">
          Documents
        </h2>
        <div className="flex flex-wrap gap-3">
          <a
            href={`/api/travelers/${booking.id}/pdf?type=invoice`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            style={{ backgroundColor: "var(--brand)" }}
          >
            Generate Invoice
          </a>
          <a
            href={`/api/travelers/${booking.id}/pdf?type=voucher`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg px-5 py-2.5 text-sm font-semibold border-2 transition-colors hover:bg-black/[0.02]"
            style={{ borderColor: "var(--brand)", color: "var(--brand)" }}
          >
            Generate Voucher
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div className="rounded-xl border border-ink/10 bg-white shadow-xs p-5">
          <h2 className="text-base font-semibold text-ink mb-3">
            Booking Information
          </h2>
          <DetailRow label="Agent" value={booking.agentName} />
          <DetailRow label="Voucher No." value={booking.voucherNumber} />
          <DetailRow label="Reference No." value={booking.referenceNo} />
          <DetailRow label="Currency" value={booking.currency} />
          <DetailRow label="Exchange Rate" value={`1 SAR = ${rate} ${booking.currency}`} />
          <DetailRow label="Payment Type" value={booking.paymentType} />
          <DetailRow label="Payment Status" value={booking.paymentStatus || "Pending"} />
        </div>
        <div className="rounded-xl border border-ink/10 bg-white shadow-xs p-5">
          <h2 className="text-base font-semibold text-ink mb-3">
            Guest Information
          </h2>
          <DetailRow label="Guest Name" value={booking.guestName} />
          <DetailRow label="Nationality" value={booking.nationality} />
          <DetailRow label="Mobile No." value={booking.mobileNo} />
        </div>
      </div>

      {booking.includeHotels && booking.hotels.length > 0 && (
        <SectionBlock title="Accommodation">
          {booking.hotels.map((h, i) => {
            const t = calculateHotelEntryTotals(h);
            return (
              <div key={h.id} className="rounded-lg border border-ink/10 bg-paper p-4">
                <p className="text-sm font-semibold text-ink mb-2">
                  Hotel {i + 1} — {h.hotelName}, {h.city}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-gray-600">
                  <span>Vendor: {h.vendor?.name || "Direct"}</span>
                  <span>Room: {h.roomType}</span>
                  <span>Meal: {h.mealPlan || "—"}</span>
                  <span>Check-in: {formatDateDDMMYYYY(h.checkIn) || "—"}</span>
                  <span>Check-out: {formatDateDDMMYYYY(h.checkOut) || "—"}</span>
                  <span>Nights: {t.nights}</span>
                  <span>Rooms: {h.rooms}</span>
                  <span>Guests: {h.adults}A {h.children}C {h.infants}I</span>
                  <span>Conf. No: {h.confirmationNo || "—"}</span>
                  <span>Sell (SAR): {formatAmount(t.sellingTotal)}</span>
                  <span className="font-semibold text-ink">
                    Sell ({booking.currency}): {formatAmount(t.sellingTotal * rate)}
                  </span>
                </div>
              </div>
            );
          })}
        </SectionBlock>
      )}

      {booking.includeTransports && booking.transportSegments.length > 0 && (
        <SectionBlock title="Transport">
          {booking.transportSegments.map((s, i) => (
            <div key={s.id} className="rounded-lg border border-ink/10 bg-paper p-4">
              <p className="text-sm font-semibold text-ink mb-2">
                Transfer {i + 1} — {s.sector}
              </p>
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
        </SectionBlock>
      )}

      {booking.includeFlights && booking.flightSegments.length > 0 && (
        <SectionBlock title="Flights">
          {booking.flightSegments.map((s, i) => {
            const t = calculateFlightSegmentTotals(s);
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
                  <span>Buy Total: {formatAmount(t.buyingTotal)}</span>
                  <span>Sell Total: {formatAmount(t.sellingTotal)}</span>
                </div>
                {names.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-ink/10">
                    <p className="text-xs text-gray-600 mb-1">
                      Passengers
                    </p>
                    <ol className="text-xs text-gray-600 space-y-0.5">
                      {names.map((n: string, ni: number) => (
                        <li key={ni}>{ni + 1}. {n}</li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            );
          })}
        </SectionBlock>
      )}

      {booking.includeVisas && booking.visaEntries.length > 0 && (
        <SectionBlock title="Visas">
          {booking.visaEntries.map((e, i) => (
            <div key={e.id} className="rounded-lg border border-ink/10 bg-paper p-4">
              <p className="text-sm font-semibold text-ink mb-2">
                {e.applicantName} — {e.visaCategory}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-gray-600">
                <span>Vendor: {e.vendor?.name || "Direct"}</span>
                <span>Passport: {e.passportNumber}</span>
                <span>Company: {e.companyName || "—"}</span>
                <span>Processing: {e.processingType || "—"}</span>
                <span>Submitted: {formatDateDDMMYYYY(e.submissionDate) || "—"}</span>
                <VisaExpiry date={e.expiryDate} />
                <span>Buy Total: {formatAmount(e.buyingCost)}</span>
                <span>Sell Total: {formatAmount(e.sellingPrice)}</span>
              </div>
            </div>
          ))}
        </SectionBlock>
      )}

      <div className="rounded-xl border border-ink/10 bg-white shadow-xs p-5 mb-4">
        <h2 className="text-base font-semibold text-ink mb-3">
          Pricing Summary ({booking.currency})
        </h2>
        <DetailRow label="Gross Selling" value={formatAmount(totals.grossSelling)} />
        <DetailRow label="Discount" value={formatAmount(booking.discount)} />
        <DetailRow label="VAT %" value={`${booking.vatPercent}%`} />
        <DetailRow label="Net Total" value={formatAmount(totals.netTotal)} />
        <ProfitRows booking={booking} profit={totals.profit} />
        {booking.note && <DetailRow label="Note" value={booking.note} />}
      </div>

      <PaymentHistorySection
        bookingType="package"
        bookingId={booking.id}
        netTotal={totals.netTotal}
        currency={booking.currency}
        readOnly
      />
    </div>
  );
}
