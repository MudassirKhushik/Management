// src/app/portal/(protected)/visa-bookings/[id]/edit/page.tsx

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
import { VisaRow, PROCESSING_TYPES, emptyVisaRow } from "@/src/lib/visaBookingTypes";
import { sumLineItems, calculateFooterTotals } from "@/src/lib/pricingCalculations";

const inputClass =
  "w-full border bg-white text-sm";
const labelClass = "mb-1.5 block text-sm font-medium text-gray-700";

export default function EditVisaBookingPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  // "?copy=1": the same form filled from this booking, saved as a new one.
  const copying = useSearchParams().get("copy") === "1";

  const [header, setHeader] = useState<GlobalHeaderData>(emptyGlobalHeader);
  const [footer, setFooter] = useState<FooterData>(emptyFooterData);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [entries, setEntries] = useState<VisaRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadBooking() {
      try {
        const res = await fetch(`/api/visa-bookings/${id}`);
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
        setEntries(
          data.entries.map((e: any) => ({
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
      } catch (err) {
        console.error(err);
        setError("Could not load this booking.");
      } finally {
        setLoading(false);
      }
    }
    loadBooking();
  }, [id, copying]);

  function updateRow(rowId: string, field: keyof VisaRow, value: string | number) {
    setEntries((rows) => rows.map((row) => (row.id === rowId ? { ...row, [field]: value } : row)));
  }
  function addRow() {
    setEntries((rows) => [...rows, emptyVisaRow()]);
  }
  function removeRow(rowId: string) {
    setEntries((rows) => (rows.length > 1 ? rows.filter((row) => row.id !== rowId) : rows));
  }

  const { grossBuying, grossSelling } = sumLineItems(
    entries.map((row) => ({ buyingCost: row.buyingCost, sellingPrice: row.sellingPrice }))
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
      const res = await fetch(copying ? "/api/visa-bookings" : `/api/visa-bookings/${id}`, {
        method: copying ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...header, ...footer, showBreakdown, entries }),
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Server rejected the update");
      }
      router.push("/portal/visa-bookings/manage");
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
      <h1 className="mb-6 text-2xl font-semibold tracking-tight text-ink">{copying ? "Copy" : "Edit"} Visa Booking</h1>
      {copying && <CopyNote />}

      <form onSubmit={handleSubmit} className="space-y-5">
        <GlobalHeaderFields
          value={header}
          onChange={(field, value) => setHeader((h) => ({ ...h, [field]: value }))}
        />

        <section className="rounded-xl border border-ink/10 bg-white shadow-xs p-5">
          <h2 className="text-base font-semibold text-ink mb-4">
            Visa Applicants
          </h2>

          <div className="space-y-4">
            {entries.map((row, index) => (
              <div key={row.id} className="rounded-lg border border-ink/10 bg-paper p-4">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-sm font-semibold text-ink">Applicant {index + 1}</span>
                  <button
                    type="button"
                    className="text-xs font-semibold text-red-700 hover:text-red-900 transition-colors"
                    onClick={() => removeRow(row.id)}
                  >
                    Remove
                  </button>
                </div>

                <div className="mb-3">
                  <label className={labelClass}>Vendor (who we bought this visa from)</label>
                  <VendorSelect value={row.vendorId} onChange={(v) => updateRow(row.id, "vendorId", v)} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Visa Category</label>
                    <input
                      type="text"
                      className={inputClass}
                      placeholder="e.g. Saudi Umrah, UK Tourist, Schengen Business"
                      value={row.visaCategory}
                      onChange={(e) => updateRow(row.id, "visaCategory", e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Applicant Name</label>
                    <input
                      type="text"
                      className={inputClass}
                      value={row.applicantName}
                      onChange={(e) => updateRow(row.id, "applicantName", e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Passport Number</label>
                    <input
                      type="text"
                      className={inputClass}
                      value={row.passportNumber}
                      onChange={(e) => updateRow(row.id, "passportNumber", e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Company Name</label>
                    <input
                      type="text"
                      className={inputClass}
                      placeholder="Applicant's employer (optional)"
                      value={row.companyName}
                      onChange={(e) => updateRow(row.id, "companyName", e.target.value)}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Processing Type</label>
                    <select
                      className={inputClass}
                      value={row.processingType}
                      onChange={(e) => updateRow(row.id, "processingType", e.target.value)}
                    >
                      <option value="">Select processing type</option>
                      {PROCESSING_TYPES.map((type) => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>Submission Date</label>
                    <input
                      type="date"
                      className={inputClass}
                      value={row.submissionDate}
                      onChange={(e) => updateRow(row.id, "submissionDate", e.target.value)}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Expiry Date</label>
                    <input
                      type="date"
                      className={inputClass}
                      value={row.expiryDate}
                      onChange={(e) => updateRow(row.id, "expiryDate", e.target.value)}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Buying Cost</label>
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
                    <label className={labelClass}>Selling Price</label>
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
            + Add Another Applicant
          </button>
        </section>

        <section className="rounded-xl border border-ink/10 bg-white shadow-xs p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink">
                Show Breakdown on Invoice
              </h2>
              <p className="text-xs text-gray-600 mt-1">
                When off, the client's Invoice shows only the overall total. Turn on to also show each applicant's Sell Total.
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
          bookingType="visa"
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
          bookingType="visa"
          bookingId={id}
          netTotal={totals.netTotal}
          currency={header.currency}
        />
        </div>
      )}
    </div>
  );
}
