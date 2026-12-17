import { Document, Page, View, Text, Image, StyleSheet } from "@react-pdf/renderer";
import { createBaseStyles } from "@/src/lib/pdf/baseStyles";
import { sumLineItems, calculateFooterTotals, sumPayments, calculateRemainingBalance, calculateHotelEntryTotals } from "@/src/lib/pricingCalculations";

type SegmentRow = {
  vehicle: string;
  sector: string;
  pickupDate: string | Date;
  pickupTime: string;
  qty: number;
  driverContact: string | null;
  buyingCost: number;
  sellingPrice: number;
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
  voucherNumber: string | null;
  currency: string;
  discount: number;
  vatPercent: number;
  paymentType: string | null;
  paymentStatus: string | null;
  note: string | null;
  createdAt: string | Date;
  segments: SegmentRow[];
  payments: PaymentEntry[];
};

type AgencyData = {
  name: string;
  logoUrl: string | null;
  primaryColor: string | null;
  bankAccounts: { accountName: string | null; bankName: string | null; accountNo: string | null; iban: string | null; address: string | null }[];
  cancellationPolicy: string | null;
  noShowPolicy: string | null;
  makkahContact: string | null;
  madinahContact: string | null;
  hotlineContact: string | null;
  address: string | null;
  branches: string | null;
  licenseNo: string | null;
};

function fmtDate(d: string | Date) {
  const date = new Date(d);
  if (isNaN(date.getTime())) return "—";
  const datePart = date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  const weekday = date.toLocaleDateString("en-GB", { weekday: "short" });
  return `${datePart} (${weekday})`;
}
function money(n: number, currency: string) {
  return `${currency} ${n.toFixed(2)}`;
}

export function TransportBookingDocument({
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
  });

  const { grossBuying, grossSelling } = sumLineItems(
    booking.segments.map((s) => ({ buyingCost: s.buyingCost, sellingPrice: s.sellingPrice }))
  );
  const totals = calculateFooterTotals({ grossBuying, grossSelling, discount: booking.discount, vatPercent: booking.vatPercent });
  const totalPaid = sumPayments(booking.payments || []);
  const remainingBalance = calculateRemainingBalance(totals.netTotal, booking.payments || []);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.headerRow}>
          <View style={styles.logoRow}>
            {agency.logoUrl ? <Image src={agency.logoUrl} style={styles.logoBig} /> : <Text style={styles.agencyNameFallback}>{agency.name}</Text>}
            {agency.branches && <Text style={styles.branchesText}>{agency.branches.split("\n").filter(Boolean).join("  •  ")}</Text>}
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

        <View style={styles.dotDivider}><View style={styles.dotLine} /><Text style={styles.dotMark}>✕</Text><View style={styles.dotLine} /></View>

        <View style={styles.sectionRow}>
          <View style={styles.infoCard}>
            <View style={styles.infoCardTitleBar}><Text style={styles.infoCardTitle}>Booking Information</Text></View>
            <View style={styles.infoCardBody}>
              <View style={styles.infoLine}><Text style={styles.infoLabel}>Agent</Text><Text style={styles.infoValue}>{booking.agentName}</Text></View>
              <View style={styles.infoLine}><Text style={styles.infoLabel}>Reference No.</Text><Text style={styles.infoValue}>{booking.referenceNo || "—"}</Text></View>
              <View style={styles.infoLine}><Text style={styles.infoLabel}>Currency</Text><Text style={styles.infoValue}>{booking.currency}</Text></View>
              <View style={styles.infoLine}><Text style={styles.infoLabel}>Payment Status</Text><Text style={styles.infoValue}>{booking.paymentStatus || "Pending"}</Text></View>
              {isInvoice && <View style={styles.infoLine}><Text style={styles.infoLabel}>Payment Type</Text><Text style={styles.infoValue}>{booking.paymentType || "—"}</Text></View>}
            </View>
          </View>
          <View style={styles.infoCard}>
            <View style={styles.infoCardTitleBar}><Text style={styles.infoCardTitle}>Guest Information</Text></View>
            <View style={styles.infoCardBody}>
              <View style={styles.infoLine}><Text style={styles.infoLabel}>Guest Name</Text><Text style={styles.infoValue}>{booking.guestName}</Text></View>
              <View style={styles.infoLine}><Text style={styles.infoLabel}>Nationality</Text><Text style={styles.infoValue}>{booking.nationality}</Text></View>
              <View style={styles.infoLine}><Text style={styles.infoLabel}>Mobile No.</Text><Text style={styles.infoValue}>{booking.mobileNo}</Text></View>
            </View>
          </View>
        </View>

        {booking.segments.map((s, i) => (
          <View key={i} wrap={false}>
            <View style={styles.entryTitleBar}><Text style={styles.entryTitle}>Transfer {i + 1} — {s.sector}</Text></View>
            <View style={styles.table}>
              <View style={styles.tableHeaderRow}>
                <Text style={[styles.th, { flex: 1.3 }]}>Vehicle</Text>
                <Text style={[styles.th, { flex: 2 }]}>Sector</Text>
                <Text style={[styles.th, { flex: 1.4 }]}>Pickup Date</Text>
                <Text style={[styles.th, { flex: 0.9 }]}>Time</Text>
                <Text style={[styles.th, { flex: 0.5 }]}>Qty</Text>
                {isInvoice ? (
                  showBreakdown ? <Text style={[styles.th, { flex: 1 }]}>Sell Total</Text> : null
                ) : (
                  <Text style={[styles.th, { flex: 1.4 }]}>Driver Contact</Text>
                )}
              </View>
              <View style={styles.tableRow}>
                <Text style={[styles.td, { flex: 1.3 }]}>{s.vehicle}</Text>
                <Text style={[styles.td, { flex: 2 }]}>{s.sector}</Text>
                <Text style={[styles.td, { flex: 1.4 }]}>{fmtDate(s.pickupDate)}</Text>
                <Text style={[styles.td, { flex: 0.9 }]}>{s.pickupTime || "—"}</Text>
                <Text style={[styles.td, { flex: 0.5 }]}>{s.qty}</Text>
                {isInvoice ? (
                  showBreakdown ? <Text style={[styles.td, { flex: 1 }]}>{money(s.sellingPrice, booking.currency)}</Text> : null
                ) : (
                  <Text style={[styles.td, { flex: 1.4 }]}>{s.driverContact || "To be advised"}</Text>
                )}
              </View>
            </View>
          </View>
        ))}

        {isInvoice && (
          <View style={styles.priceRow}>
            <View style={styles.notesBox}>
              <Text style={styles.notesTitle}>Notes</Text>
              <Text style={styles.notesText}>{booking.note || "—"}</Text>
            </View>
            <View style={styles.summaryBox}>
              <View style={styles.summaryLine}><Text style={styles.infoLabel}>Subtotal</Text><Text>{money(grossSelling, booking.currency)}</Text></View>
              {booking.discount > 0 && <View style={styles.summaryLine}><Text style={styles.infoLabel}>Discount</Text><Text>-{money(booking.discount, booking.currency)}</Text></View>}
              <View style={styles.summaryLine}><Text style={styles.infoLabel}>VAT ({booking.vatPercent || 0}%)</Text><Text>{money(totals.taxAmount, booking.currency)}</Text></View>
              <View style={styles.summaryTotalLine}><Text style={styles.summaryTotalLabel}>TOTAL PRICE</Text><Text style={styles.summaryTotalValue}>{money(totals.netTotal, booking.currency)}</Text></View>
              <View style={styles.summaryLine}><Text style={styles.infoLabel}>Total Paid</Text><Text>{money(totalPaid, booking.currency)}</Text></View>
              <View style={styles.summaryTotalLine}><Text style={styles.summaryTotalLabel}>REMAINING BALANCE</Text><Text style={styles.summaryTotalValue}>{money(remainingBalance, booking.currency)}</Text></View>
            </View>
          </View>
        )}

        {isInvoice && booking.payments && booking.payments.length > 0 && (
          <View wrap={false}>
            <View style={styles.paymentHistoryBar}><Text style={styles.paymentHistoryTitle}>Payment History</Text></View>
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
                  <Text style={[styles.td, { flex: 1.6 }]}>{p.bankAccount ? `${p.bankAccount.bankName || p.bankAccount.accountName} (Bank Transfer)` : "Cash"}</Text>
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
                    {agency.bankAccounts.length > 1 && <Text style={[styles.footerText, { fontFamily: "Helvetica-Bold" }]}>Account {i + 1}</Text>}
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
          {agency.address && <Text style={[styles.policyText, { textAlign: "center", marginTop: 10 }]}>{agency.address}</Text>}
        </View>
      </Page>
    </Document>
  );
}