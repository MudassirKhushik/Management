"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import GlobalHeaderFields from "@/src/components/booking/GlobalHeaderFields";
import PricingFooterFields from "@/src/components/booking/PricingFooterFields";
import { CopyNote } from "@/src/components/booking/CopyNote";
import PaymentHistorySection from "@/src/components/booking/PaymentHistorySection";
import VendorSelect from "@/src/components/booking/VendorSelect";
import Spinner from "@/src/components/ui/Spinner";
import {
  agentFieldsFrom,
  emptyGlobalHeader,
  emptyFooterData,
  GlobalHeaderData,
  FooterData,
} from "@/src/lib/sharedBookingFields";
import { TransportRow, VEHICLE_SUGGESTIONS, emptyTransportRow } from "@/src/lib/transportBookingTypes";
import { sumLineItems, calculateFooterTotals } from "@/src/lib/pricingCalculations";

const inputClass =
  "w-full border bg-white text-sm";
const labelClass = "mb-1.5 block text-sm font-medium text-gray-700";

export default function EditTransportBookingPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  // "?copy=1": the same form filled from this booking, saved as a new one.
  const copying = useSearchParams().get("copy") === "1";

  const [header, setHeader] = useState<GlobalHeaderData>(emptyGlobalHeader);
  const [footer, setFooter] = useState<FooterData>(emptyFooterData);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [segments, setSegments] = useState<TransportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadBooking() {
      try {
        const res = await fetch(`/api/transport-bookings/${id}`);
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
        setShowBreakdown(!!data.showBreakdown);
        setSegments(
          data.segments.map((s: any) => ({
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
      } catch (err) {
        console.error(err);
        setError("Could not load this booking.");
      } finally {
        setLoading(false);
      }
    }
    loadBooking();
  }, [id, copying]);

  function updateRow(rowId: string, field: keyof TransportRow, value: string | number) {
    setSegments((rows) => rows.map((row) => (row.id === rowId ? { ...row, [field]: value } : row)));
  }
  function addRow() {
    setSegments((rows) => [...rows, emptyTransportRow()]);
  }
  function removeRow(rowId: string) {
    setSegments((rows) => (rows.length > 1 ? rows.filter((row) => row.id !== rowId) : rows));
  }

  const { grossBuying, grossSelling } = sumLineItems(
    segments.map((row) => ({ buyingCost: row.buyingCost, sellingPrice: row.sellingPrice }))
  );
  const totals = calculateFooterTotals({
    grossBuying,
    grossSelling,
    discount: footer.discount,
    vatPercent: footer.vatPercent,
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await fetch(copying ? "/api/transport-bookings" : `/api/transport-bookings/${id}`, {
        method: copying ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...header, ...footer, showBreakdown, segments }),
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Server rejected the update");
      }
      router.push("/portal/transport-bookings/manage");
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
      <h1 className="mb-6 text-2xl font-semibold tracking-tight text-ink">{copying ? "Copy" : "Edit"} Transport Booking</h1>
      {copying && <CopyNote />}

      <form onSubmit={handleSubmit} className="space-y-5">
        <GlobalHeaderFields
          value={header}
          onChange={(field, value) => setHeader((h) => ({ ...h, [field]: value }))}
        />

        <section className="rounded-xl border border-ink/10 bg-white shadow-xs p-5">
          <h2 className="text-base font-semibold text-ink mb-4">
            Transfers
          </h2>

          <div className="space-y-4">
            {segments.map((row, index) => (
              <div key={row.id} className="rounded-lg border border-ink/10 bg-paper p-4">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-sm font-semibold text-ink">Transfer {index + 1}</span>
                  <button
                    type="button"
                    className="text-xs font-semibold text-red-700 hover:text-red-900 transition-colors"
                    onClick={() => removeRow(row.id)}
                  >
                    Remove
                  </button>
                </div>

                <div className="mb-3">
                  <label className={labelClass}>Vendor (who we booked this transport from)</label>
                  <VendorSelect value={row.vendorId} onChange={(v) => updateRow(row.id, "vendorId", v)} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Vehicle</label>
                    <input
                      list="vehicle-suggestions-edit"
                      type="text"
                      className={inputClass}
                      placeholder="e.g. Hiace, Camry, Coaster"
                      value={row.vehicle}
                      onChange={(e) => updateRow(row.id, "vehicle", e.target.value)}
                      required
                    />
                    <datalist id="vehicle-suggestions-edit">
                      {VEHICLE_SUGGESTIONS.map((v) => <option key={v} value={v} />)}
                    </datalist>
                  </div>
                  <div>
                    <label className={labelClass}>Sector</label>
                    <input
                      type="text"
                      className={inputClass}
                      placeholder="e.g. Jeddah to Makkah"
                      value={row.sector}
                      onChange={(e) => updateRow(row.id, "sector", e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Pickup Date</label>
                    <input
                      type="date"
                      className={inputClass}
                      value={row.pickupDate}
                      onChange={(e) => updateRow(row.id, "pickupDate", e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Pickup Time</label>
                    <input
                      type="time"
                      className={inputClass}
                      value={row.pickupTime}
                      onChange={(e) => updateRow(row.id, "pickupTime", e.target.value)}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Quantity</label>
                    <input
                      type="number"
                      min="1"
                      className={inputClass}
                      value={row.qty}
                      onChange={(e) => updateRow(row.id, "qty", parseInt(e.target.value) || 1)}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Driver Contact</label>
                    <input
                      type="text"
                      className={inputClass}
                      placeholder="Shown on the voucher only (optional)"
                      value={row.driverContact}
                      onChange={(e) => updateRow(row.id, "driverContact", e.target.value)}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Total Buying Cost</label>
                    <input
                      type="number"
                      step="0.01"
                      className={inputClass}
                      value={row.buyingCost}
                      onChange={(e) => updateRow(row.id, "buyingCost", parseFloat(e.target.value) || 0)}
                      required
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Total Selling Price</label>
                    <input
                      type="number"
                      step="0.01"
                      className={inputClass}
                      value={row.sellingPrice}
                      onChange={(e) => updateRow(row.id, "sellingPrice", parseFloat(e.target.value) || 0)}
                      required
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="w-full mt-4 rounded-lg border-2 border-dashed py-2.5 text-sm font-semibold transition-colors hover:bg-black/[0.02]"
            style={{ borderColor: "var(--brand)", color: "var(--brand)" }}
            onClick={addRow}
          >
            + Add Another Transfer
          </button>
        </section>

        <section className="rounded-xl border border-ink/10 bg-white shadow-xs p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink">
                Show Breakdown on Invoice
              </h2>
              <p className="text-xs text-gray-600 mt-1">
                When off, the client's Invoice shows only the overall total. Turn on to also show each transfer's Sell Total.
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
          bookingType="transport"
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
          bookingType="transport"
          bookingId={id}
          netTotal={totals.netTotal}
          currency={header.currency}
        />
        </div>
      )}
    </div>
  );
}