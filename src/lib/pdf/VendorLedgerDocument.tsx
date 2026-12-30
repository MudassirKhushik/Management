// src/lib/pdf/VendorLedgerDocument.tsx
//
// Printable vendor statement. Every total is PKR; a hotel purchase also shows
// the original amount and the exchange rate saved on that booking.
// Staff and vendors only, never shown to clients.

import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { brandColors } from "@/src/lib/brandColors";
import { formatDateDDMMYYYY } from "@/src/lib/formatDate";
import { formatAmount } from "@/src/lib/formatMoney";
import type { VendorLedgerEntry } from "@/src/lib/vendorHelpers";

export type LedgerStatement = {
  ledgerNumber: string;
  printedOn: string; // "YYYY-MM-DD"
  from: string | null;
  to: string | null;
  opening: number; // owed before `from`
  entries: VendorLedgerEntry[];
  bought: number;
  paid: number;
  closing: number;
};

const VENDOR_WORDS = { title: "Vendor ledger", earned: "Bought", weOwe: "We owe vendor", theyOwe: "Vendor owes us" };

type Props = {
  vendor: { name: string; vendorCode: string | null; country: string | null; phone: string | null; address: string | null };
  agency: {
    name: string;
    logoUrl: string | null;
    primaryColor: string | null;
    branches: string | null;
    licenseNo: string | null;
    address: string | null;
  };
  statement: LedgerStatement;
  words?: typeof VENDOR_WORDS; // an agent's statement is the same document
};

const LINE = "1pt solid #DDDDDD";
const s = StyleSheet.create({
  page: { paddingTop: 34, paddingHorizontal: 34, paddingBottom: 54, fontSize: 9, fontFamily: "Helvetica", color: "#111111" },
  row: { flexDirection: "row" },
  between: { flexDirection: "row", justifyContent: "space-between" },
  bold: { fontFamily: "Helvetica-Bold" },
  muted: { color: "#555555" },
  logo: { width: 150, height: 70, objectFit: "contain", objectPosition: "left" },
  agencyName: { fontSize: 18, fontFamily: "Helvetica-Bold" },
  small: { fontSize: 8, color: "#555555", marginTop: 4, maxWidth: 250 },
  title: { fontSize: 20, fontFamily: "Helvetica-Bold", textAlign: "right" },
  box: { border: LINE, borderRadius: 4, padding: 10, marginTop: 16, marginBottom: 14 },
  head: { flexDirection: "row", paddingVertical: 6, color: "#FFFFFF", fontFamily: "Helvetica-Bold", fontSize: 8 },
  line: { flexDirection: "row", borderBottom: LINE, paddingVertical: 5 },
  date: { width: 58, paddingLeft: 6 },
  text: { flex: 1, paddingRight: 6 },
  foreign: { width: 88, textAlign: "right" },
  money: { width: 72, textAlign: "right", paddingRight: 6 },
  summary: { width: 240, marginLeft: "auto", marginTop: 14, border: LINE, borderRadius: 4, padding: 10 },
  footer: { position: "absolute", left: 34, right: 34, bottom: 24, fontSize: 8, color: "#555555" },
});

const day = (date: string) => formatDateDDMMYYYY(date);

// Rates are often typed with 3 or 4 decimals; rounding them would make the sum look wrong.
const rateText = (rate: number) => String(Number(rate.toFixed(4)));

function period({ from, to }: LedgerStatement) {
  if (from && to) return `${day(from)} to ${day(to)}`;
  if (from) return `From ${day(from)}`;
  if (to) return `Up to ${day(to)}`;
  return "All transactions";
}

export function VendorLedgerDocument({ vendor, agency, statement, words = VENDOR_WORDS }: Props) {
  const accent = (brandColors(agency.primaryColor) as Record<string, string>)["--brand"];
  const { entries, opening, bought, paid, closing } = statement;

  return (
    <Document title={`Ledger ${vendor.name}`} author={agency.name}>
      <Page size="A4" style={s.page}>
        <View style={s.between}>
          <View>
            {agency.logoUrl ? <Image src={agency.logoUrl} style={s.logo} /> : <Text style={s.agencyName}>{agency.name}</Text>}
            {agency.branches && <Text style={s.small}>{agency.branches.split("\n").filter(Boolean).join(", ")}</Text>}
          </View>
          <View>
            <Text style={[s.title, { color: accent }]}>{words.title}</Text>
            <Text style={[s.muted, { textAlign: "right", marginTop: 6 }]}>
              {statement.ledgerNumber}, printed {day(statement.printedOn)}
            </Text>
            {agency.licenseNo && <Text style={[s.muted, { textAlign: "right", marginTop: 3 }]}>License no. {agency.licenseNo}</Text>}
          </View>
        </View>

        <View style={[s.box, s.between]}>
          <View style={{ maxWidth: 300 }}>
            <Text style={[s.bold, { fontSize: 12 }]}>{vendor.name}</Text>
            <Text style={[s.muted, { marginTop: 4 }]}>
              {[vendor.vendorCode, vendor.country, vendor.phone].filter(Boolean).join(", ")}
            </Text>
            {vendor.address && <Text style={[s.muted, { marginTop: 3 }]}>{vendor.address}</Text>}
          </View>
          <View>
            <Text style={[s.muted, { textAlign: "right" }]}>Period</Text>
            <Text style={[s.bold, { textAlign: "right", marginTop: 4 }]}>{period(statement)}</Text>
          </View>
        </View>

        {/* Repeated at the top of every page */}
        <View fixed style={[s.head, { backgroundColor: accent }]}>
          <Text style={s.date}>Date</Text>
          <Text style={s.text}>Description</Text>
          <Text style={s.foreign}>{words === VENDOR_WORDS ? "Original x rate" : ""}</Text>
          <Text style={s.money}>{words.earned}</Text>
          <Text style={s.money}>Paid</Text>
          <Text style={s.money}>Balance</Text>
        </View>

        {statement.from && (
          <View style={s.line}>
            <Text style={s.date}>{day(statement.from)}</Text>
            <Text style={[s.text, s.bold]}>Opening balance</Text>
            <Text style={s.foreign} />
            <Text style={s.money} />
            <Text style={s.money} />
            <Text style={[s.money, s.bold]}>{formatAmount(opening)}</Text>
          </View>
        )}
        {entries.map((e, i) => (
          <View key={i} style={s.line} wrap={false}>
            <Text style={s.date}>{day(e.date)}</Text>
            <View style={s.text}>
              <Text>{e.title}</Text>
              {e.detail && <Text style={[s.muted, { marginTop: 2 }]}>{e.detail}</Text>}
            </View>
            <View style={s.foreign}>
              {e.foreign && e.foreign.currency !== "PKR" && (
                <>
                  <Text>{e.foreign.currency} {formatAmount(e.foreign.amount)}</Text>
                  <Text style={[s.muted, { marginTop: 2 }]}>x {rateText(e.foreign.rate)}</Text>
                </>
              )}
            </View>
            <Text style={s.money}>{e.type === "purchase" ? formatAmount(e.amount) : ""}</Text>
            <Text style={s.money}>{e.type === "payment" ? formatAmount(e.amount) : ""}</Text>
            <Text style={s.money}>{formatAmount(e.balance)}</Text>
          </View>
        ))}
        {entries.length === 0 && (
          <View style={s.line}><Text style={[s.muted, { flex: 1, textAlign: "center" }]}>No transactions in this period.</Text></View>
        )}

        <View style={s.summary} wrap={false}>
          {statement.from && <Summary label="Opening balance" value={opening} />}
          <Summary label={words.earned} value={bought} />
          <Summary label="Paid" value={paid} />
          <View style={[s.between, { borderTop: LINE, paddingTop: 8, marginTop: 4 }]}>
            <Text style={[s.bold, { fontSize: 10.5 }]}>{closing < 0 ? words.theyOwe : words.weOwe}</Text>
            <Text style={[s.bold, { fontSize: 11.5, color: accent }]}>PKR {formatAmount(Math.abs(closing))}</Text>
          </View>
        </View>

        <View fixed style={[s.footer, s.between]}>
          <Text style={{ maxWidth: 400 }}>All totals in PKR. {agency.address ?? ""}</Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

function Summary({ label, value }: { label: string; value: number }) {
  return (
    <View style={[s.between, { marginBottom: 6 }]}>
      <Text style={s.muted}>{label}</Text>
      <Text>PKR {formatAmount(value)}</Text>
    </View>
  );
}
