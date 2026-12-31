// src/app/portal/(protected)/hotel-bookings/add/page.tsx

"use client";

import { useAgencyTheme } from "@/src/hooks/useAgencyTheme";
import { formatAmount } from "@/src/lib/formatMoney";
import { todayInPakistan } from "@/src/lib/subscription";
import { useState } from "react";
import { useRouter } from "next/navigation";
import GlobalHeaderFields from "@/src/components/booking/GlobalHeaderFields";
import PricingFooterFields from "@/src/components/booking/PricingFooterFields";
import VendorSelect from "@/src/components/booking/VendorSelect";
import {
  emptyGlobalHeader,
  emptyFooterData,
  GlobalHeaderData,
  FooterData,
} from "@/src/lib/sharedBookingFields";
import { HotelRow, MEAL_PLANS, emptyHotelRow } from "@/src/lib/hotelBookingTypes";
import { calculateHotelEntryTotals, sumLineItems } from "@/src/lib/pricingCalculations";

const inputClass =
  "w-full border bg-white text-sm";
const labelClass = "mb-1.5 block text-sm font-medium text-gray-700";

export default function AddHotelBookingPage() {
  const router = useRouter();
  const { agencyName } = useAgencyTheme();
  const [header, setHeader] = useState<GlobalHeaderData>({ ...emptyGlobalHeader, agentName: agencyName, currency: "SAR" });
  const [footer, setFooter] = useState<FooterData>(emptyFooterData);
  const [exchangeRate, setExchangeRate] = useState("");
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [initialPaidAmount, setInitialPaidAmount] = useState("");
  const [initialBankAccountId, setInitialBankAccountId] = useState("");
  const [hotels, setHotels] = useState<HotelRow[]>([emptyHotelRow()]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function updateHotelRow(id: string, field: keyof HotelRow, value: string | number) {
    setHotels((rows) => rows.map((row) => (row.id === id ? { ...row, [field]: value } : row)));
  }
  function addHotelRow() {
    setHotels((rows) => [...rows, emptyHotelRow()]);
  }
  function removeHotelRow(id: string) {
    setHotels((rows) => (rows.length > 1 ? rows.filter((row) => row.id !== id) : rows));
  }

  const lineTotals = hotels
    .filter((row) => row.checkIn && row.checkOut)
    .map((row) => calculateHotelEntryTotals(row));
  const { grossBuying, grossSelling } = sumLineItems(
    lineTotals.map((t) => ({ buyingCost: t.buyingTotal, sellingPrice: t.sellingTotal }))
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (header.currency !== "PKR" && !(parseFloat(exchangeRate) > 0)) {
      setError("Exchange rate is required.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/hotel-bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...header, ...footer, exchangeRate, showBreakdown, hotels }),
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Could not save. Please check the fields and try again.");
      }
      const newBooking = await res.json();

      const paidAmt = parseFloat(initialPaidAmount);
      if (paidAmt > 0) {
        try {
          const payRes = await fetch("/api/payments", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              bookingType: "hotel",
              bookingId: newBooking.id,
              amountPkr: paidAmt,
              paidOn: todayInPakistan(),
              bankAccountId: initialBankAccountId || null,
            }),
          });
          if (!payRes.ok) throw new Error("Payment rejected");
        } catch {
          alert("Booking saved, but the initial payment could not be recorded. Please add it from the Edit page.");
        }
      }

      router.push("/portal/hotel-bookings/manage");
    } catch (err) {
      console.error(err);
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl p-4 md:p-8">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight text-ink">Add Hotel Booking</h1>

      <form onSubmit={handleSubmit} className="space-y-5">
        <GlobalHeaderFields
          chooseCurrency
          value={header}
          onChange={(field, value) => setHeader((h) => ({ ...h, [field]: value }))}
        />

        {header.currency !== "PKR" && (
          <section className="rounded-xl border border-ink/10 bg-white p-5 shadow-xs">
            <h2 className="mb-4 text-base font-semibold text-ink">Exchange rate</h2>
            <label htmlFor="exchange-rate" className={labelClass}>1 {header.currency} in PKR</label>
            <input
              id="exchange-rate"
              type="number"
              step="any"
              min="0"
              className={inputClass}
              placeholder="e.g. 75"
              value={exchangeRate}
              onChange={(e) => setExchangeRate(e.target.value)}
              required
            />
            <p className="mt-1.5 text-xs text-gray-600">
              Used for your reports and vendor ledgers. The client is billed in {header.currency}.
            </p>
          </section>
        )}

        <section className="rounded-xl border border-ink/10 bg-white shadow-xs p-5">
          <h2 className="text-base font-semibold text-ink mb-4">
            Hotels
          </h2>

          <div className="space-y-4">
            {hotels.map((row, index) => (
              <div key={row.id} className="rounded-lg border border-ink/10 bg-paper p-4">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-sm font-semibold text-ink">Hotel {index + 1}</span>
                  <button
                    type="button"
                    className="text-xs font-semibold text-red-700 hover:text-red-900 transition-colors"
                    onClick={() => removeHotelRow(row.id)}
                  >
                    Remove
                  </button>
                </div>

                <div className="mb-3">
                  <label className={labelClass}>Vendor (who we bought this hotel from)</label>
                  <VendorSelect value={row.vendorId} onChange={(v) => updateHotelRow(row.id, "vendorId", v)} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Hotel Name</label>
                    <input
                      type="text"
                      className={inputClass}
                      value={row.hotelName}
                      onChange={(e) => updateHotelRow(row.id, "hotelName", e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className={labelClass}>City</label>
                    <input
                      type="text"
                      className={inputClass}
                      value={row.city}
                      onChange={(e) => updateHotelRow(row.id, "city", e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Room Type</label>
                    <input
                      type="text"
                      className={inputClass}
                      placeholder="e.g. Double, Quad, Family Suite"
                      value={row.roomType}
                      onChange={(e) => updateHotelRow(row.id, "roomType", e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Meal Plan</label>
                    <select
                      className={inputClass}
                      value={row.mealPlan}
                      onChange={(e) => updateHotelRow(row.id, "mealPlan", e.target.value)}
                    >
                      <option value="">Select meal plan</option>
                      {MEAL_PLANS.map((plan) => (
                        <option key={plan.value} value={plan.value}>{plan.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>Check-In Date</label>
                    <input
                      type="date"
                      className={inputClass}
                      value={row.checkIn}
                      onChange={(e) => updateHotelRow(row.id, "checkIn", e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Check-Out Date</label>
                    <input
                      type="date"
                      className={inputClass}
                      value={row.checkOut}
                      onChange={(e) => updateHotelRow(row.id, "checkOut", e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Nights (auto)</label>
                    <input
                      type="text"
                      className={`${inputClass} bg-gray-100 text-gray-600`}
                      value={row.checkIn && row.checkOut ? calculateHotelEntryTotals(row).nights : 0}
                      disabled
                    />
                  </div>
                  <div>
                    <label className={labelClass}>No. of Rooms</label>
                    <input
                      type="number"
                      min={1}
                      className={inputClass}
                      value={row.rooms}
                      onChange={(e) => updateHotelRow(row.id, "rooms", parseInt(e.target.value) || 1)}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Adults (for your records)</label>
                    <input
                      type="number"
                      min={1}
                      className={inputClass}
                      value={row.adults}
                      onChange={(e) => updateHotelRow(row.id, "adults", parseInt(e.target.value) || 1)}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Children (for your records)</label>
                    <input
                      type="number"
                      min={0}
                      className={inputClass}
                      value={row.children}
                      onChange={(e) => updateHotelRow(row.id, "children", parseInt(e.target.value) || 0)}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Infants (for your records)</label>
                    <input
                      type="number"
                      min={0}
                      className={inputClass}
                      value={row.infants}
                      onChange={(e) => updateHotelRow(row.id, "infants", parseInt(e.target.value) || 0)}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Confirmation Number</label>
                    <input
                      type="text"
                      className={inputClass}
                      value={row.confirmationNo}
                      onChange={(e) => updateHotelRow(row.id, "confirmationNo", e.target.value)}
                    />
                  </div>
                </div>

                {/* Simple room x night pricing — confirmed final formula */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 pt-3 border-t border-ink/10">
                  <div>
                    <label className={labelClass}>Buying Rate (Per Room, Per Night)</label>
                    <input
                      type="number"
                      step="0.01"
                      className={inputClass}
                      value={row.buyingRatePerNight}
                      onChange={(e) =>
                        updateHotelRow(row.id, "buyingRatePerNight", parseFloat(e.target.value) || 0)
                      }
                      required
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Selling Rate (Per Room, Per Night)</label>
                    <input
                      type="number"
                      step="0.01"
                      className={inputClass}
                      value={row.sellingRatePerNight}
                      onChange={(e) =>
                        updateHotelRow(row.id, "sellingRatePerNight", parseFloat(e.target.value) || 0)
                      }
                      required
                    />
                  </div>
                </div>

                {row.checkIn && row.checkOut && (
                  <p className="text-xs text-gray-600 mt-2">
                    Line total — Buying: {formatAmount(calculateHotelEntryTotals(row).buyingTotal)} · Selling:{" "}
                    {formatAmount(calculateHotelEntryTotals(row).sellingTotal)}
                  </p>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            className="w-full mt-4 rounded-lg border-2 border-dashed py-2.5 text-sm font-semibold transition-colors hover:bg-black/[0.02]"
            style={{ borderColor: "var(--brand)", color: "var(--brand)" }}
            onClick={addHotelRow}
          >
            + Add Another Hotel
          </button>
        </section>

        <section className="rounded-xl border border-ink/10 bg-white shadow-xs p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink">
                Show Breakdown on Invoice
              </h2>
              <p className="text-xs text-gray-600 mt-1">
                When off, the client's Invoice shows only the overall total. Turn on to also show each hotel's Sell Total.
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
          currency={header.currency}
          rate={header.currency === "PKR" ? 1 : parseFloat(exchangeRate) || 0}
          initialPaidAmount={initialPaidAmount}
          onInitialPaidAmountChange={setInitialPaidAmount}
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
          {saving ? "Saving..." : "Save Hotel Booking"}
        </button>
      </form>
    </div>
  );
}