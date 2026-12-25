// src/lib/pdf/BookingFrame.tsx
//
// Everything the five booking documents share: header, booking and guest cards,
// totals, payment history and footer. Each document only adds its own tables.
//
// Voucher: for the client. No prices and no bank details; contacts and a QR code.
// Invoice: prices, payments and bank details.

import { Document, Image, Page, Text, View } from "@react-pdf/renderer";
import type { createBaseStyles } from "@/src/lib/pdf/baseStyles";
import { NONE, pdfDate, pdfMoney } from "@/src/lib/pdf/format";
import { calculateFooterTotals, calculateRemainingBalance, sumPayments } from "@/src/lib/pricingCalculations";

type Payment = {
  amount: number;
  paidOn: string | Date;
  note: string | null;
  bankAccount: { accountName: string | null; bankName: string | null } | null;
};

export type BaseBooking = {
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
  payments: Payment[];
};

export type AgencyData = {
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

export type DocumentProps<B extends BaseBooking> = {
  booking: B;
  agency: AgencyData;
  variant: "invoice" | "voucher";
  verifyQrDataUri?: string | null;
  showBreakdown?: boolean; // the agency's own switch: show the price of each line
};

type Styles = ReturnType<typeof createBaseStyles>;
type FrameProps = DocumentProps<BaseBooking> & {
  styles: Styles;
  grossSelling: number;
  rateNote?: (netTotal: number) => string[];
  children: React.ReactNode;
};

export function BookingFrame({ booking, agency, variant, verifyQrDataUri, styles, grossSelling, rateNote, children }: FrameProps) {
  const isInvoice = variant === "invoice";
  const branches = agency.branches?.split("\n").map((b) => b.trim()).filter(Boolean) ?? [];

  const info = (label: string, value: string | null) => (
    <View style={styles.infoLine}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value || NONE}</Text>
    </View>
  );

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
            {branches.map((b) => <Text key={b} style={styles.branchesText}>{b}</Text>)}
          </View>
          <View style={styles.docTitleBlock}>
            <Text style={styles.docTitle}>{isInvoice ? "INVOICE" : "VOUCHER"}</Text>
            <View style={styles.badgeRow}>
              <Text style={styles.badge}>{booking.voucherNumber || NONE}</Text>
              <Text style={styles.badge}>{pdfDate(booking.createdAt, "Asia/Karachi")}</Text>
            </View>
            {agency.licenseNo && <Text style={styles.licenseText}>License No: {agency.licenseNo}</Text>}
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.sectionRow}>
          <View style={styles.infoCard}>
            <View style={styles.infoCardTitleBar}><Text style={styles.infoCardTitle}>Booking Information</Text></View>
            <View style={styles.infoCardBody}>
              {info("Agent", booking.agentName)}
              {info("Reference No.", booking.referenceNo)}
              {isInvoice && info("Currency", booking.currency)}
              {info("Payment Status", booking.paymentStatus || "Pending")}
              {isInvoice && info("Payment Type", booking.paymentType)}
            </View>
          </View>
          <View style={styles.infoCard}>
            <View style={styles.infoCardTitleBar}><Text style={styles.infoCardTitle}>Guest Information</Text></View>
            <View style={styles.infoCardBody}>
              {info("Guest Name", booking.guestName)}
              {info("Nationality", booking.nationality)}
              {info("Mobile No.", booking.mobileNo)}
            </View>
          </View>
        </View>

        {children}

        {isInvoice && <Totals booking={booking} styles={styles} grossSelling={grossSelling} rateNote={rateNote} />}
        {isInvoice && booking.payments.length > 0 && <PaymentHistory booking={booking} styles={styles} />}

        <View style={styles.footer} wrap={false}>
          <View style={styles.footerRow}>
            <View style={styles.footerCol}>
              {isInvoice ? <BankDetails agency={agency} styles={styles} /> : <Contacts agency={agency} styles={styles} />}
            </View>
            {!isInvoice && verifyQrDataUri && (
              <View style={styles.qrBlock}>
                <Image src={verifyQrDataUri} style={styles.qrImage} />
                <Text style={styles.qrCaption}>Scan to Verify</Text>
              </View>
            )}
          </View>
          {agency.cancellationPolicy && <Text style={styles.policyText}>Cancellation Policy: {agency.cancellationPolicy}</Text>}
          {agency.noShowPolicy && <Text style={styles.policyText}>No-Show Policy: {agency.noShowPolicy}</Text>}
          <View style={styles.signOff}>
            <Text style={styles.signOffText}>Dear {booking.guestName}, thank you for choosing {agency.name}.</Text>
            {agency.address && <Text style={styles.signOffText}>{agency.address.trim().replace(/\s*\n\s*/g, ", ")}</Text>}
          </View>
        </View>
      </Page>
    </Document>
  );
}

function Totals({ booking, styles, grossSelling, rateNote }: Pick<FrameProps, "booking" | "styles" | "grossSelling" | "rateNote">) {
  const { currency, discount, vatPercent } = booking;
  const totals = calculateFooterTotals({ grossBuying: 0, grossSelling, discount, vatPercent });
  const line = (label: string, value: string) => (
    <View style={styles.summaryLine}><Text style={styles.infoLabel}>{label}</Text><Text>{value}</Text></View>
  );
  const totalLine = (label: string, value: string) => (
    <View style={styles.summaryTotalLine}>
      <Text style={styles.summaryTotalLabel}>{label}</Text>
      <Text style={styles.summaryTotalValue}>{value}</Text>
    </View>
  );
  return (
    <View style={styles.priceRow} wrap={false}>
      <View style={styles.notesBox}>
        <Text style={styles.notesTitle}>Notes</Text>
        <Text style={styles.notesText}>{booking.note || NONE}</Text>
        {rateNote?.(totals.netTotal).map((text) => <Text key={text} style={styles.notesText}>{text}</Text>)}
      </View>
      <View style={styles.summaryBox}>
        {line("Subtotal", pdfMoney(grossSelling, currency))}
        {discount > 0 && line("Discount", `-${pdfMoney(discount, currency)}`)}
        {vatPercent > 0 && line(`VAT (${vatPercent}%)`, pdfMoney(totals.taxAmount, currency))}
        {totalLine("Total", pdfMoney(totals.netTotal, currency))}
        {line("Paid", pdfMoney(sumPayments(booking.payments), currency))}
        {totalLine("Balance due", pdfMoney(calculateRemainingBalance(totals.netTotal, booking.payments), currency))}
      </View>
    </View>
  );
}

function PaymentHistory({ booking, styles }: Pick<FrameProps, "booking" | "styles">) {
  const columns = [1.3, 1.2, 1.6, 1.4];
  const row = (cells: string[], kind: "th" | "td") =>
    cells.map((text, i) => <Text key={i} style={[styles[kind], { flex: columns[i] }]}>{text}</Text>);
  return (
    <View>
      <View wrap={false} minPresenceAhead={40}>
        <View style={styles.paymentHistoryBar}><Text style={styles.paymentHistoryTitle}>Payment History</Text></View>
        <View style={styles.tableHeaderRow}>{row(["Date", "Amount", "Method / Account", "Note"], "th")}</View>
      </View>
      <View style={styles.paymentTable}>
        {booking.payments.map((p, i) => (
          <View key={i} style={styles.tableRow} wrap={false}>
            {row(
              [
                pdfDate(p.paidOn),
                pdfMoney(p.amount, booking.currency),
                p.bankAccount ? `${p.bankAccount.bankName || p.bankAccount.accountName} (Bank Transfer)` : "Cash",
                p.note || NONE,
              ],
              "td"
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

function BankDetails({ agency, styles }: { agency: AgencyData; styles: Styles }) {
  if (agency.bankAccounts.length === 0) return null;
  return (
    <>
      <Text style={styles.footerTitle}>Bank Details</Text>
      {agency.bankAccounts.map((account, i) => (
        <View key={i} style={{ marginBottom: 6 }}>
          {agency.bankAccounts.length > 1 && <Text style={[styles.footerText, { fontFamily: "Helvetica-Bold" }]}>Account {i + 1}</Text>}
          {account.accountName && <Text style={styles.footerText}>Account Name: {account.accountName}</Text>}
          {account.bankName && <Text style={styles.footerText}>Bank: {account.bankName}</Text>}
          {account.accountNo && <Text style={styles.footerText}>Account No: {account.accountNo}</Text>}
          {account.iban && <Text style={styles.footerText}>IBAN: {account.iban}</Text>}
        </View>
      ))}
    </>
  );
}

function Contacts({ agency, styles }: { agency: AgencyData; styles: Styles }) {
  const contacts = [["Makkah", agency.makkahContact], ["Madinah", agency.madinahContact], ["Hotline", agency.hotlineContact]].filter(([, n]) => n);
  if (contacts.length === 0) return null;
  return (
    <>
      <Text style={styles.footerTitle}>Contact</Text>
      {contacts.map(([place, number]) => <Text key={place} style={styles.footerText}>{place}: {number}</Text>)}
    </>
  );
}
