// src/lib/pdf/HotelBookingDocument.tsx
//
// Voucher = client-facing. Zero pricing, zero bank details. Shows
//   Makkah/Madinah/Hotline + QR to the agency verification page.
// Invoice = internal/payment document. No Rate/Night column at all now.
//   Sell Total per hotel only shows when showBreakdown is true — the
//   agency owner's toggle, off by default. Bank details + Payment History
//   + Notes/summary box stay as before.

import { Document, Page, View, Text, Image, StyleSheet } from "@react-pdf/renderer";
import { createBaseStyles } from "@/src/lib/pdf/baseStyles";
import {
  calculateHotelEntryTotals,
  sumLineItems,
  calculateFooterTotals,
  sumPayments,
  calculateRemainingBalance,
} from "@/src/lib/pricingCalculations";

type HotelEntry = {
  hotelName: string;
  city: string;
  roomType: string;
  checkIn: string | Date;
  checkOut: string | Date;
  rooms: number;
  adults: number;
  children: number;
  infants: number;
  mealPlan: string | null;
  confirmationNo: string | null;
  buyingRatePerNight: number;
  sellingRatePerNight: number;
  vendor?: { name: string } | null;
};

type PaymentEntry = {
  amount: number;
  paidOn: string | Date;
  note: string | null;
  bankAccount: { accountName: string | null; bankName: string | null } | null;
};

type BookingData = {
  id: string;
  agentName: string;
  guestName: string;
  nationality: string;
  mobileNo: string;
  referenceNo: string | null;
  currency: string;
  discount: number;
  vatPercent: number;
  paymentType: string | null;
  paymentStatus: string | null;
  note: string | null;
  exchangeRate: number;
  createdAt: string | Date;
  hotels: HotelEntry[];
  payments: PaymentEntry[];
  voucherNumber: string | null;
};

type AgencyData = {
  name: string;
  logoUrl: string | null;
  primaryColor: string | null;
  bankAccounts: {
    accountName: string | null;
    bankName: string | null;
    accountNo: string | null;
    iban: string | null;
    address: string | null;
  }[];
  cancellationPolicy: string | null;
  noShowPolicy: string | null;
  makkahContact: string | null;
  madinahContact: string | null;
  hotlineContact: string | null;
  address: string | null;
  branches: string | null;
  licenseNo: string | null;
};

function nightsBetween(checkIn: string | Date, checkOut: string | Date) {
  const a = new Date(checkIn).getTime();
  const b = new Date(checkOut).getTime();
  return Math.max(1, Math.round((b - a) / (1000 * 60 * 60 * 24)));
}

function fmtDate(d: string | Date) {
  const date = new Date(d);
  const datePart = date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  const weekday = date.toLocaleDateString("en-GB", { weekday: "short" });
  return `${datePart} (${weekday})`;
}

function money(n: number, currency: string) {
  return `${currency} ${n.toFixed(2)}`;
}

export function HotelBookingDocument({
  booking,
  agency,
  variant,
  verifyQrDataUri,
  showBreakdown,
}: {
  booking: BookingData;
  agency: AgencyData;
  variant: "invoice" | "voucher";
  verifyQrDataUri?: string | null;
  showBreakdown?: boolean;
}) {
  const isInvoice = variant === "invoice";
  const accent = agency.primaryColor || "#D2232A";

  const base = createBaseStyles(accent);
  const styles = StyleSheet.create({
    ...base,
    hotelTitleBar: base.entryTitleBar,
    hotelTitle: base.entryTitle,
  });

  const rowTotals = booking.hotels.map((h) => calculateHotelEntryTotals(h));
  const { grossBuying, grossSelling } = sumLineItems(
    rowTotals.map((t) => ({ buyingCost: t.buyingTotal, sellingPrice: t.sellingTotal }))
  );
  const totals = calculateFooterTotals({
    grossBuying,
    grossSelling,
    discount: booking.discount,
    vatPercent: booking.vatPercent,
  });

  const totalPaid = sumPayments(booking.payments || []);
  const remainingBalance = calculateRemainingBalance(totals.netTotal, booking.payments || []);
  const convertedNetTotal = totals.netTotal * (booking.exchangeRate || 0);
  const hasNotes = Boolean(booking.note);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.headerRow}>
          <View style={styles.logoRow}>
            {agency.logoUrl ? (
              <Image src={agency.logoUrl} style={styles.logoBig} />
            ) : (
              <Text style={styles.agencyNameFallback}>{agency.name}</Text>
            )}
            {agency.branches && (
              <Text style={styles.branchesText}>{agency.branches.split("\n").filter(Boolean).join("  •  ")}</Text>
            )}
          </View>
          <View style={styles.docTitleBlock}>
            <Text style={styles.docTitle}>{isInvoice ? "INVOICE" : "VOUCHER"}</Text>
            <View style={styles.badgeRow}>
              <Text style={styles.badge}>{booking.voucherNumber || "—"}</Text>
              <Text style={styles.badge}>{fmtDate(booking.createdAt)}</Text>
            </View>
            {agency.licenseNo && <Text style={styles.licenseText}>License No: {agency.licenseNo}</Text>}
          </View>
        </View>

        <View style={styles.dotDivider}>
          <View style={styles.dotLine} />
          <Text style={styles.dotMark}>✕</Text>
          <View style={styles.dotLine} />
        </View>

        <View style={styles.sectionRow}>
          <View style={styles.infoCard}>
            <View style={styles.infoCardTitleBar}>
              <Text style={styles.infoCardTitle}>Booking Information</Text>
            </View>
            <View style={styles.infoCardBody}>
              <View style={styles.infoLine}><Text style={styles.infoLabel}>Agent</Text><Text style={styles.infoValue}>{booking.agentName}</Text></View>
              <View style={styles.infoLine}><Text style={styles.infoLabel}>Reference No.</Text><Text style={styles.infoValue}>{booking.referenceNo || "—"}</Text></View>
              <View style={styles.infoLine}><Text style={styles.infoLabel}>Currency</Text><Text style={styles.infoValue}>{booking.currency}</Text></View>
              <View style={styles.infoLine}><Text style={styles.infoLabel}>Payment Status</Text><Text style={styles.infoValue}>{booking.paymentStatus || "Pending"}</Text></View>
              {isInvoice && (
                <View style={styles.infoLine}><Text style={styles.infoLabel}>Payment Type</Text><Text style={styles.infoValue}>{booking.paymentType || "—"}</Text></View>
              )}
            </View>
          </View>
          <View style={styles.infoCard}>
            <View style={styles.infoCardTitleBar}>
              <Text style={styles.infoCardTitle}>Guest Information</Text>
            </View>
            <View style={styles.infoCardBody}>
              <View style={styles.infoLine}><Text style={styles.infoLabel}>Guest Name</Text><Text style={styles.infoValue}>{booking.guestName}</Text></View>
              <View style={styles.infoLine}><Text style={styles.infoLabel}>Nationality</Text><Text style={styles.infoValue}>{booking.nationality}</Text></View>
              <View style={styles.infoLine}><Text style={styles.infoLabel}>Mobile No.</Text><Text style={styles.infoValue}>{booking.mobileNo}</Text></View>
            </View>
          </View>
        </View>

        {booking.hotels.map((h, i) => (
          <View key={i} wrap={false}>
            <View style={styles.hotelTitleBar}>
              <Text style={styles.hotelTitle}>Hotel {i + 1} — {h.city}</Text>
            </View>
            <View style={styles.table}>
              <View style={styles.tableHeaderRow}>
                <Text style={[styles.th, { flex: 1.8 }]}>Hotel</Text>
                <Text style={[styles.th, { flex: 1 }]}>Room Type</Text>
                <Text style={[styles.th, { flex: 1.2 }]}>Check-in</Text>
                <Text style={[styles.th, { flex: 1.2 }]}>Check-out</Text>
                <Text style={[styles.th, { flex: 0.5 }]}>Nights</Text>
                <Text style={[styles.th, { flex: 0.5 }]}>Rooms</Text>
                <Text style={[styles.th, { flex: 0.9 }]}>Guests</Text>
                <Text style={[styles.th, { flex: 0.7 }]}>Meal</Text>
                {isInvoice ? (
                  // Item 5: Rate/Night column removed entirely. Sell Total
                  // only appears when the agency owner has turned the
                  // "Show Breakdown" toggle on.
                  showBreakdown ? (
                    <Text style={[styles.th, { flex: 1 }]}>Sell Total</Text>
                  ) : null
                ) : (
                  <Text style={[styles.th, { flex: 1 }]}>Conf. No.</Text>
                )}
              </View>
              <View style={styles.tableRow}>
                <Text style={[styles.td, { flex: 1.8 }]}>{h.hotelName}</Text>
                <Text style={[styles.td, { flex: 1 }]}>{h.roomType}</Text>
                <Text style={[styles.td, { flex: 1.2 }]}>{fmtDate(h.checkIn)}</Text>
                <Text style={[styles.td, { flex: 1.2 }]}>{fmtDate(h.checkOut)}</Text>
                <Text style={[styles.td, { flex: 0.5 }]}>{nightsBetween(h.checkIn, h.checkOut)}</Text>
                <Text style={[styles.td, { flex: 0.5 }]}>{h.rooms}</Text>
                <Text style={[styles.td, { flex: 0.9 }]}>
                  {h.adults}A{h.children ? ` ${h.children}C` : ""}{h.infants ? ` ${h.infants}I` : ""}
                </Text>
                <Text style={[styles.td, { flex: 0.7 }]}>{h.mealPlan || "—"}</Text>
                {isInvoice ? (
                  showBreakdown ? (
                    <Text style={[styles.td, { flex: 1 }]}>{money(rowTotals[i].sellingTotal, booking.currency)}</Text>
                  ) : null
                ) : (
                  <Text style={[styles.td, { flex: 1 }]}>{h.confirmationNo || "—"}</Text>
                )}
              </View>
            </View>
          </View>
        ))}

        {isInvoice && (
          <View style={styles.priceRow}>
            <View style={styles.notesBox}>
              <Text style={styles.notesTitle}>Notes</Text>
              {booking.note && <Text style={styles.notesText}>{booking.note}</Text>}
              {!hasNotes && <Text style={styles.notesText}>—</Text>}
              {booking.exchangeRate > 0 && (
                <>
                  <Text style={[styles.notesText, { marginTop: 6, fontFamily: "Helvetica-Bold" }]}>
                    Exchange Rate: 1 {booking.currency} = {booking.exchangeRate} PKR
                  </Text>
                  <Text style={styles.notesText}>Converted Revenue: PKR {convertedNetTotal.toFixed(2)}</Text>
                </>
              )}
            </View>

            <View style={styles.summaryBox}>
              <View style={styles.summaryLine}><Text style={styles.infoLabel}>Subtotal</Text><Text>{money(grossSelling, booking.currency)}</Text></View>
              {booking.discount > 0 && (
                <View style={styles.summaryLine}><Text style={styles.infoLabel}>Discount</Text><Text>-{money(booking.discount, booking.currency)}</Text></View>
              )}
              <View style={styles.summaryLine}><Text style={styles.infoLabel}>VAT ({booking.vatPercent || 0}%)</Text><Text>{money(totals.taxAmount, booking.currency)}</Text></View>
              <View style={styles.summaryTotalLine}>
                <Text style={styles.summaryTotalLabel}>TOTAL PRICE</Text>
                <Text style={styles.summaryTotalValue}>{money(totals.netTotal, booking.currency)}</Text>
              </View>
              <View style={styles.summaryLine}><Text style={styles.infoLabel}>Total Paid</Text><Text>{money(totalPaid, booking.currency)}</Text></View>
              <View style={styles.summaryTotalLine}>
                <Text style={styles.summaryTotalLabel}>REMAINING BALANCE</Text>
                <Text style={styles.summaryTotalValue}>{money(remainingBalance, booking.currency)}</Text>
              </View>
            </View>
          </View>
        )}

        {isInvoice && booking.payments && booking.payments.length > 0 && (
          <View wrap={false}>
            <View style={styles.paymentHistoryBar}>
              <Text style={styles.paymentHistoryTitle}>Payment History</Text>
            </View>
            <View style={styles.paymentTable}>
              <View style={styles.tableHeaderRow}>
                <Text style={[styles.th, { flex: 1.2 }]}>Date</Text>
                <Text style={[styles.th, { flex: 1 }]}>Amount</Text>
                <Text style={[styles.th, { flex: 1.6 }]}>Method / Account</Text>
                <Text style={[styles.th, { flex: 1.6 }]}>Note</Text>
              </View>
              {booking.payments.map((p, i) => (
                <View key={i} style={styles.tableRow}>
                  <Text style={[styles.td, { flex: 1.2 }]}>{fmtDate(p.paidOn)}</Text>
                  <Text style={[styles.td, { flex: 1 }]}>{money(p.amount, booking.currency)}</Text>
                  <Text style={[styles.td, { flex: 1.6 }]}>
                    {p.bankAccount ? `${p.bankAccount.bankName || p.bankAccount.accountName} (Bank Transfer)` : "Cash"}
                  </Text>
                  <Text style={[styles.td, { flex: 1.6 }]}>{p.note || "—"}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={styles.footer}>
          {isInvoice ? (
            <View style={styles.footerRow}>
              <View style={styles.footerCol}>
                <Text style={styles.footerTitle}>Bank Details</Text>
                {agency.bankAccounts.length === 0 && <Text style={styles.footerText}>—</Text>}
                {agency.bankAccounts.map((acc, i) => (
                  <View key={i} style={{ marginBottom: i < agency.bankAccounts.length - 1 ? 6 : 0 }}>
                    {agency.bankAccounts.length > 1 && (
                      <Text style={[styles.footerText, { fontFamily: "Helvetica-Bold" }]}>Account {i + 1}</Text>
                    )}
                    {acc.accountName && <Text style={styles.footerText}>Account Name: {acc.accountName}</Text>}
                    {acc.bankName && <Text style={styles.footerText}>Bank: {acc.bankName}</Text>}
                    {acc.accountNo && <Text style={styles.footerText}>Account No: {acc.accountNo}</Text>}
                    {acc.iban && <Text style={styles.footerText}>IBAN: {acc.iban}</Text>}
                  </View>
                ))}
              </View>
            </View>
          ) : (
            <View style={styles.footerRow}>
              <View style={styles.footerCol}>
                <Text style={styles.footerTitle}>Contact</Text>
                {agency.makkahContact && <Text style={styles.footerText}>Makkah: {agency.makkahContact}</Text>}
                {agency.madinahContact && <Text style={styles.footerText}>Madinah: {agency.madinahContact}</Text>}
                {agency.hotlineContact && <Text style={styles.footerText}>Hotline: {agency.hotlineContact}</Text>}
              </View>
              {verifyQrDataUri && (
                <View style={styles.qrBlock}>
                  <Image src={verifyQrDataUri} style={styles.qrImage} />
                  {/* Item 5: "Hajj & Umrah Services" line removed — this
                      caption is now generic for any agency type. */}
                  <Text style={styles.qrCaption}>Scan to Verify</Text>
                </View>
              )}
            </View>
          )}

          {agency.cancellationPolicy && <Text style={styles.policyText}>Cancellation Policy: {agency.cancellationPolicy}</Text>}
          {agency.noShowPolicy && <Text style={styles.policyText}>No-Show Policy: {agency.noShowPolicy}</Text>}

          <View style={styles.signOff}>
            <Text style={styles.signOffText}>Dear {booking.guestName},</Text>
            <Text style={styles.signOffText}>Thank you for choosing us — we look forward to serving you.</Text>
          </View>

          {agency.address && (
            <Text style={[styles.policyText, { textAlign: "center", marginTop: 10 }]}>{agency.address}</Text>
          )}
        </View>
      </Page>
    </Document>
  );
}