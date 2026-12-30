// The quotation a client receives before booking. Selling prices only.

import { Text, View } from "@react-pdf/renderer";
import { formatPKR } from "@/src/lib/formatMoney";
import { accentOf, Facts, Head, sheet, Sheet, type SheetAgency } from "@/src/lib/pdf/sheet";
import type { calculateFooterTotals } from "@/src/lib/pricingCalculations";
import type { QuotationLine } from "@/src/lib/quotations";
import { longDate } from "@/src/lib/reportDates";
import { toDay, todayInPakistan } from "@/src/lib/subscription";

type Props = {
  quote: { quoteNumber: string; clientName: string; title: string; people: number; validUntil: Date; createdAt: Date };
  agency: SheetAgency;
  lines: QuotationLine[];
  totals: ReturnType<typeof calculateFooterTotals>;
  vatPercent: number;
  note: string;
};

const date = (day: string) => longDate(day).replace(/^\w+,? /, "");

export function QuotationDocument({ quote, agency, lines, totals, vatPercent, note }: Props) {
  const accent = accentOf(agency);
  const plain = totals.discount === 0 && totals.taxAmount === 0;
  const sumLine = (label: string, amount: string, strong = false) => (
    <View style={[sheet.between, { paddingVertical: 5, paddingHorizontal: 8 }, strong ? { fontSize: 15, fontFamily: "Helvetica-Bold", paddingTop: 10, color: accent } : {}]}>
      <Text>{label}</Text><Text>{amount}</Text>
    </View>
  );
  return (
    <Sheet agency={agency} title="Quotation" under={[quote.quoteNumber, date(todayInPakistan(quote.createdAt))]}>
      <Facts items={[["For", quote.clientName], ["Trip", quote.title], ["People", String(quote.people)]]} />

      <Head agency={agency}>
        <Text style={{ flex: 5 }}>What is included</Text>
        <Text style={{ flex: 2.6 }}>Quantity</Text>
        <Text style={{ flex: 2.2, textAlign: "right" }}>Amount</Text>
      </Head>
      {lines.map((line, i) => (
        <View key={i} style={sheet.row} wrap={false}>
          <View style={{ flex: 5, paddingRight: 8 }}>
            <Text style={sheet.bold}>{line.name}</Text>
            {line.detail !== "" && <Text style={[sheet.muted, { marginTop: 3 }]}>{line.detail}</Text>}
          </View>
          <Text style={{ flex: 2.6 }}>{line.quantity}</Text>
          <Text style={{ flex: 2.2, textAlign: "right" }}>{formatPKR(line.amount)}</Text>
        </View>
      ))}

      <View wrap={false}>
        {!plain && sumLine("Subtotal", formatPKR(totals.grossSelling))}
        {totals.discount > 0 && sumLine("Discount", `-${formatPKR(totals.discount)}`)}
        {totals.taxAmount > 0 && sumLine(`Tax (${vatPercent}%)`, formatPKR(totals.taxAmount))}
        {sumLine("Total", formatPKR(totals.netTotal), true)}
        <View style={[sheet.between, { backgroundColor: "#F5F5F5", borderLeft: `4pt solid ${accent}`, padding: 14, marginTop: 16 }]}>
          <View>
            <Text style={sheet.muted}>Price per person</Text>
            <Text style={[sheet.bold, { fontSize: 16, marginTop: 4 }]}>{formatPKR(totals.netTotal / quote.people)}</Text>
          </View>
          <View>
            <Text style={[sheet.muted, { textAlign: "right" }]}>Price valid until</Text>
            <Text style={[sheet.bold, { fontSize: 16, marginTop: 4, color: accent }]}>{date(toDay(quote.validUntil))}</Text>
          </View>
        </View>
        {note !== "" && <Text style={{ marginTop: 14, lineHeight: 1.4 }}>{note}</Text>}
        <Text style={[sheet.muted, { marginTop: 14, lineHeight: 1.4 }]}>
          Rates can change after this date. Seats and rooms are confirmed only after booking and advance payment.
        </Text>
      </View>
    </Sheet>
  );
}
