import { Text, View } from "@react-pdf/renderer";
import { createBaseStyles } from "@/src/lib/pdf/baseStyles";
import { BookingFrame, type BaseBooking, type DocumentProps } from "@/src/lib/pdf/BookingFrame";
import { NONE, pdfDate, pdfMoney } from "@/src/lib/pdf/format";
import { calculateNights, calculateHotelEntryTotals } from "@/src/lib/pricingCalculations";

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
};

type BookingData = BaseBooking & {
  exchangeRate: number;
  hotels: HotelEntry[];
};

export function HotelBookingDocument(props: DocumentProps<BookingData>) {
  const { booking, agency, variant, showBreakdown } = props;
  const isInvoice = variant === "invoice";
  const accent = agency.primaryColor || "#D2232A";
  const styles = createBaseStyles(accent);

  const rowTotals = booking.hotels.map((h) => calculateHotelEntryTotals(h));
  const grossSelling = rowTotals.reduce((sum, t) => sum + t.sellingTotal, 0);

  return (
    <BookingFrame {...props} styles={styles} grossSelling={grossSelling}
      rateNote={(net) =>
        booking.currency === "PKR"
          ? []
          : [`Exchange rate: 1 ${booking.currency} = ${booking.exchangeRate} PKR`, `Total in PKR: ${pdfMoney(net * booking.exchangeRate, "PKR")}`]
      }
    >
      {booking.hotels.map((h, i) => (
        <View key={i} wrap={false}>
          <View style={styles.entryTitleBar}>
            <Text style={styles.entryTitle}>Hotel {i + 1}: {h.city}</Text>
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
              <Text style={[styles.td, { flex: 1.2 }]}>{pdfDate(h.checkIn)}</Text>
              <Text style={[styles.td, { flex: 1.2 }]}>{pdfDate(h.checkOut)}</Text>
              <Text style={[styles.td, { flex: 0.5 }]}>{calculateNights(h.checkIn, h.checkOut)}</Text>
              <Text style={[styles.td, { flex: 0.5 }]}>{h.rooms}</Text>
              <Text style={[styles.td, { flex: 0.9 }]}>
                {h.adults}A{h.children ? ` ${h.children}C` : ""}{h.infants ? ` ${h.infants}I` : ""}
              </Text>
              <Text style={[styles.td, { flex: 0.7 }]}>{h.mealPlan || NONE}</Text>
              {isInvoice ? (
                showBreakdown ? (
                  <Text style={[styles.td, { flex: 1 }]}>{pdfMoney(rowTotals[i].sellingTotal, booking.currency)}</Text>
                ) : null
              ) : (
                <Text style={[styles.td, { flex: 1 }]}>{h.confirmationNo || NONE}</Text>
              )}
            </View>
          </View>
        </View>
      ))}
    </BookingFrame>
  );
}
