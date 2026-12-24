import { Text, View } from "@react-pdf/renderer";
import { createBaseStyles } from "@/src/lib/pdf/baseStyles";
import { BookingFrame, type BaseBooking, type DocumentProps } from "@/src/lib/pdf/BookingFrame";
import { NONE, pdfDate, pdfMoney } from "@/src/lib/pdf/format";

type SegmentRow = {
  vehicle: string;
  sector: string;
  pickupDate: string | Date;
  pickupTime: string;
  qty: number;
  driverContact: string | null;
  buyingCost: number;
  sellingPrice: number;
};

type BookingData = BaseBooking & {
  segments: SegmentRow[];
};

export function TransportBookingDocument(props: DocumentProps<BookingData>) {
  const { booking, agency, variant, showBreakdown } = props;
  const isInvoice = variant === "invoice";
  const accent = agency.primaryColor || "#D2232A";
  const styles = createBaseStyles(accent);

  const grossSelling = booking.segments.reduce((sum, s) => sum + s.sellingPrice, 0);

  return (
    <BookingFrame {...props} styles={styles} grossSelling={grossSelling}>
      {booking.segments.map((s, i) => (
        <View key={i} wrap={false}>
          <View style={styles.entryTitleBar}><Text style={styles.entryTitle}>Transfer {i + 1}: {s.sector}</Text></View>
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
              <Text style={[styles.td, { flex: 1.4 }]}>{pdfDate(s.pickupDate)}</Text>
              <Text style={[styles.td, { flex: 0.9 }]}>{s.pickupTime || NONE}</Text>
              <Text style={[styles.td, { flex: 0.5 }]}>{s.qty}</Text>
              {isInvoice ? (
                showBreakdown ? <Text style={[styles.td, { flex: 1 }]}>{pdfMoney(s.sellingPrice, booking.currency)}</Text> : null
              ) : (
                <Text style={[styles.td, { flex: 1.4 }]}>{s.driverContact || "To be advised"}</Text>
              )}
            </View>
          </View>
        </View>
      ))}
    </BookingFrame>
  );
}
