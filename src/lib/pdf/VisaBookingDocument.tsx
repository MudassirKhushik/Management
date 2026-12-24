import { Text, View } from "@react-pdf/renderer";
import { createBaseStyles } from "@/src/lib/pdf/baseStyles";
import { BookingFrame, type BaseBooking, type DocumentProps } from "@/src/lib/pdf/BookingFrame";
import { NONE, pdfDate, pdfMoney } from "@/src/lib/pdf/format";

type EntryRow = {
  visaCategory: string;
  applicantName: string;
  passportNumber: string;
  companyName: string | null;
  processingType: string | null;
  submissionDate: string | Date | null;
  expiryDate: string | Date | null;
  buyingCost: number;
  sellingPrice: number;
};

type BookingData = BaseBooking & {
  entries: EntryRow[];
};

export function VisaBookingDocument(props: DocumentProps<BookingData>) {
  const { booking, agency, variant, showBreakdown } = props;
  const isInvoice = variant === "invoice";
  const accent = agency.primaryColor || "#D2232A";
  const styles = createBaseStyles(accent);

  const grossSelling = booking.entries.reduce((sum, e) => sum + e.sellingPrice, 0);

  return (
    <BookingFrame {...props} styles={styles} grossSelling={grossSelling}>
      {booking.entries.map((e, i) => (
        <View key={i} wrap={false}>
          <View style={styles.entryTitleBar}>
            <Text style={styles.entryTitle}>Applicant {i + 1}: {e.visaCategory}</Text>
          </View>
          <View style={styles.table}>
            <View style={styles.tableHeaderRow}>
              <Text style={[styles.th, { flex: 1.7 }]}>Applicant</Text>
              <Text style={[styles.th, { flex: 1.3 }]}>Passport No.</Text>
              <Text style={[styles.th, { flex: 1.4 }]}>Company</Text>
              <Text style={[styles.th, { flex: 1 }]}>Processing</Text>
              <Text style={[styles.th, { flex: 1.3 }]}>Submission</Text>
              <Text style={[styles.th, { flex: 1.3 }]}>Expiry</Text>
              {isInvoice && showBreakdown && <Text style={[styles.th, { flex: 1 }]}>Sell Total</Text>}
            </View>
            <View style={styles.tableRow}>
              <Text style={[styles.td, { flex: 1.7 }]}>{e.applicantName}</Text>
              <Text style={[styles.td, { flex: 1.3 }]}>{e.passportNumber}</Text>
              <Text style={[styles.td, { flex: 1.4 }]}>{e.companyName || NONE}</Text>
              <Text style={[styles.td, { flex: 1 }]}>{e.processingType || NONE}</Text>
              <Text style={[styles.td, { flex: 1.3 }]}>{pdfDate(e.submissionDate)}</Text>
              <Text style={[styles.td, { flex: 1.3 }]}>{pdfDate(e.expiryDate)}</Text>
              {isInvoice && showBreakdown && (
                <Text style={[styles.td, { flex: 1 }]}>{pdfMoney(e.sellingPrice, booking.currency)}</Text>
              )}
            </View>
          </View>
        </View>
      ))}
    </BookingFrame>
  );
}
