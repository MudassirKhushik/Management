import { StyleSheet, Text, View } from "@react-pdf/renderer";
import { createBaseStyles } from "@/src/lib/pdf/baseStyles";
import { BookingFrame, type BaseBooking, type DocumentProps } from "@/src/lib/pdf/BookingFrame";
import { NONE, pdfDateTime, pdfMoney } from "@/src/lib/pdf/format";
import { calculateFlightSegmentTotals } from "@/src/lib/pricingCalculations";

type SegmentRow = {
  airline: string;
  flightNo: string;
  pnr: string | null;
  departureAirport: string;
  arrivalAirport: string;
  departureDateTime: string | Date;
  arrivalDateTime: string | Date;
  travelClass: string | null;
  adults: number;
  children: number;
  infants: number;
  baggage: string | null;
  passengerNames: string | null;
  adultBuyingPricePerLeg: number;
  adultSellingPricePerLeg: number;
  childBuyingPricePerLeg: number;
  childSellingPricePerLeg: number;
  infantBuyingPricePerLeg: number;
  infantSellingPricePerLeg: number;
};

type BookingData = BaseBooking & {
  segments: SegmentRow[];
};

export function FlightBookingDocument(props: DocumentProps<BookingData>) {
  const { booking, agency, variant, showBreakdown } = props;
  const isInvoice = variant === "invoice";
  const accent = agency.primaryColor || "#D2232A";
  const styles = {
    ...createBaseStyles(accent),
    ...StyleSheet.create({
      tableOpen: { border: "1pt solid #E5E1D8", borderTop: "none", marginBottom: 0 },
      paxBox: { border: "1pt solid #E5E1D8", borderTop: "none", borderBottomLeftRadius: 5, borderBottomRightRadius: 5, padding: 11, marginBottom: 14, backgroundColor: "#FAF9F6" },
      paxLabel: { fontSize: 8.5, fontFamily: "Helvetica-Bold", color: "#5A5A5A", textTransform: "uppercase", marginBottom: 4 },
      paxName: { fontSize: 10, color: "#121212", marginBottom: 2 },
    }),
  };

  const rowTotals = booking.segments.map((s) => calculateFlightSegmentTotals(s));
  const grossSelling = rowTotals.reduce((sum, t) => sum + t.sellingTotal, 0);

  return (
    <BookingFrame {...props} styles={styles} grossSelling={grossSelling}>
      {booking.segments.map((s, i) => {
        const names = (s.passengerNames || "").split("\n").map((n) => n.trim()).filter(Boolean);
        return (
          <View key={i} wrap={false}>
            <View style={styles.entryTitleBar}>
              <Text style={styles.entryTitle}>
                Flight {i + 1}: {s.departureAirport} to {s.arrivalAirport}
              </Text>
            </View>
            <View style={names.length > 0 ? styles.tableOpen : styles.table}>
              <View style={styles.tableHeaderRow}>
                <Text style={[styles.th, { flex: 1.1 }]}>Airline</Text>
                <Text style={[styles.th, { flex: 0.8 }]}>Flight No.</Text>
                <Text style={[styles.th, { flex: 0.9 }]}>PNR</Text>
                <Text style={[styles.th, { flex: 1.6 }]}>Departure</Text>
                <Text style={[styles.th, { flex: 1.6 }]}>Arrival</Text>
                <Text style={[styles.th, { flex: 1 }]}>Class</Text>
                <Text style={[styles.th, { flex: 0.9 }]}>Pax</Text>
                {isInvoice ? (
                  showBreakdown ? (
                    <>
                      <Text style={[styles.th, { flex: 1.6 }]}>Rate / Pax</Text>
                      <Text style={[styles.th, { flex: 1.5 }]}>Sell Total</Text>
                    </>
                  ) : null
                ) : (
                  <Text style={[styles.th, { flex: 1 }]}>Baggage</Text>
                )}
              </View>
              <View style={styles.tableRow}>
                <Text style={[styles.td, { flex: 1.1 }]}>{s.airline}</Text>
                <Text style={[styles.td, { flex: 0.8 }]}>{s.flightNo}</Text>
                <Text style={[styles.td, { flex: 0.9 }]}>{s.pnr || NONE}</Text>
                <Text style={[styles.td, { flex: 1.6 }]}>{pdfDateTime(s.departureDateTime)}</Text>
                <Text style={[styles.td, { flex: 1.6 }]}>{pdfDateTime(s.arrivalDateTime)}</Text>
                <Text style={[styles.td, { flex: 1 }]}>{s.travelClass || NONE}</Text>
                <Text style={[styles.td, { flex: 0.9 }]}>
                  {s.adults}A{s.children ? ` ${s.children}C` : ""}{s.infants ? ` ${s.infants}I` : ""}
                </Text>
                {isInvoice ? (
                  showBreakdown ? (
                    <>
                      <Text style={[styles.td, { flex: 1.6 }]}>
                        A: {pdfMoney(s.adultSellingPricePerLeg, booking.currency)}
                        {s.children > 0 ? ` / C: ${pdfMoney(s.childSellingPricePerLeg, booking.currency)}` : ""}
                        {s.infants > 0 ? ` / I: ${pdfMoney(s.infantSellingPricePerLeg, booking.currency)}` : ""}
                      </Text>
                      <Text style={[styles.td, { flex: 1.5 }]}>{pdfMoney(rowTotals[i].sellingTotal, booking.currency)}</Text>
                    </>
                  ) : null
                ) : (
                  <Text style={[styles.td, { flex: 1 }]}>{s.baggage || NONE}</Text>
                )}
              </View>
            </View>
            {names.length > 0 && (
              <View style={styles.paxBox}>
                <Text style={styles.paxLabel}>Passengers</Text>
                {names.map((n, ni) => (
                  <Text key={ni} style={styles.paxName}>{ni + 1}. {n}</Text>
                ))}
              </View>
            )}
          </View>
        );
      })}
    </BookingFrame>
  );
}
