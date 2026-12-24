// Combined document: only the sections switched on for this booking are shown.
// Hotel rows are entered in SAR and converted, so every figure here is in PKR.

import { StyleSheet, Text, View } from "@react-pdf/renderer";
import { createBaseStyles } from "@/src/lib/pdf/baseStyles";
import { BookingFrame, type BaseBooking, type DocumentProps } from "@/src/lib/pdf/BookingFrame";
import { NONE, pdfDate, pdfDateTime, pdfMoney } from "@/src/lib/pdf/format";
import { calculateNights, calculateFlightSegmentTotals, calculateHotelEntryTotals, calculatePackageLineItems, sumLineItems } from "@/src/lib/pricingCalculations";

type BookingData = BaseBooking & {
  exchangeRate: number;
  includeHotels: boolean;
  includeTransports: boolean;
  includeFlights: boolean;
  includeVisas: boolean;
  hotels: any[];
  transportSegments: any[];
  flightSegments: any[];
  visaEntries: any[];
};

export function PackageBookingDocument(props: DocumentProps<BookingData>) {
  const { booking, agency, variant, showBreakdown } = props;
  const isInvoice = variant === "invoice";
  const accent = agency.primaryColor || "#D2232A";
  const rate = booking.exchangeRate || 1;
  const cur = booking.currency;
  const styles = {
    ...createBaseStyles(accent),
    ...StyleSheet.create({
      sectionBanner: { backgroundColor: accent, paddingVertical: 7, paddingHorizontal: 13, borderRadius: 4, marginTop: 6, marginBottom: 0 },
      sectionBannerText: { fontSize: 10, fontFamily: "Helvetica-Bold", color: "white", textTransform: "uppercase", letterSpacing: 1.4 },
      table: { border: "1pt solid #E5E1D8", borderTop: "none", borderBottomLeftRadius: 5, borderBottomRightRadius: 5, marginBottom: 8 },
      tableNoRadius: { border: "1pt solid #E5E1D8", borderTop: "none", marginBottom: 0 },
      paxBox: { border: "1pt solid #E5E1D8", borderTop: "none", borderBottomLeftRadius: 5, borderBottomRightRadius: 5, padding: 11, marginBottom: 14, backgroundColor: "#FAF9F6" },
      paxLabel: { fontSize: 8.5, fontFamily: "Helvetica-Bold", color: "#5A5A5A", textTransform: "uppercase", marginBottom: 4 },
      paxName: { fontSize: 10, color: "#121212", marginBottom: 2 },
    }),
  };

  const lines = calculatePackageLineItems(
    {
      hotels: booking.includeHotels ? booking.hotels : [],
      transportSegments: booking.includeTransports ? booking.transportSegments : [],
      flightSegments: booking.includeFlights ? booking.flightSegments : [],
      visaEntries: booking.includeVisas ? booking.visaEntries : [],
    },
    rate
  );
  const { grossSelling } = sumLineItems(lines);
  const hotelTotals = booking.hotels.map((h) => calculateHotelEntryTotals(h));
  const flightTotals = booking.flightSegments.map((f) => calculateFlightSegmentTotals(f));

  return (
    <BookingFrame {...props} styles={styles} grossSelling={grossSelling}
      rateNote={() => (booking.includeHotels && rate !== 1 ? [`Hotel rates converted at 1 SAR = ${rate} PKR`] : [])}
    >
      {booking.includeHotels && booking.hotels.length > 0 && (
        <>
          <View style={styles.sectionBanner} minPresenceAhead={90}>
            <Text style={styles.sectionBannerText}>Accommodation</Text>
          </View>
          {booking.hotels.map((h, i) => (
            <View key={i} wrap={false}>
              <View style={styles.entryTitleBar}>
                <Text style={styles.entryTitle}>Hotel {i + 1}: {h.city}</Text>
              </View>
              <View style={styles.table}>
                <View style={styles.tableHeaderRow}>
                  <Text style={[styles.th, { flex: 1.8 }]}>Hotel</Text>
                  <Text style={[styles.th, { flex: 1 }]}>Room Type</Text>
                  <Text style={[styles.th, { flex: 1.3 }]}>Check-in</Text>
                  <Text style={[styles.th, { flex: 1.3 }]}>Check-out</Text>
                  <Text style={[styles.th, { flex: 0.5 }]}>Nights</Text>
                  <Text style={[styles.th, { flex: 0.5 }]}>Rooms</Text>
                  <Text style={[styles.th, { flex: 0.9 }]}>Guests</Text>
                  <Text style={[styles.th, { flex: 0.7 }]}>Meal</Text>
                  {isInvoice ? (
                    showBreakdown && <Text style={[styles.th, { flex: 1.1 }]}>Sell Total</Text>
                  ) : (
                    <Text style={[styles.th, { flex: 1.1 }]}>Conf. No.</Text>
                  )}
                </View>
                <View style={styles.tableRow}>
                  <Text style={[styles.td, { flex: 1.8 }]}>{h.hotelName}</Text>
                  <Text style={[styles.td, { flex: 1 }]}>{h.roomType}</Text>
                  <Text style={[styles.td, { flex: 1.3 }]}>{pdfDate(h.checkIn)}</Text>
                  <Text style={[styles.td, { flex: 1.3 }]}>{pdfDate(h.checkOut)}</Text>
                  <Text style={[styles.td, { flex: 0.5 }]}>{calculateNights(h.checkIn, h.checkOut)}</Text>
                  <Text style={[styles.td, { flex: 0.5 }]}>{h.rooms}</Text>
                  <Text style={[styles.td, { flex: 0.9 }]}>
                    {h.adults}A{h.children ? ` ${h.children}C` : ""}{h.infants ? ` ${h.infants}I` : ""}
                  </Text>
                  <Text style={[styles.td, { flex: 0.7 }]}>{h.mealPlan || NONE}</Text>
                  {isInvoice ? (
                    showBreakdown && (
                      <Text style={[styles.td, { flex: 1.1 }]}>
                        {pdfMoney(hotelTotals[i].sellingTotal * rate, cur)}
                      </Text>
                    )
                  ) : (
                    <Text style={[styles.td, { flex: 1.1 }]}>{h.confirmationNo || NONE}</Text>
                  )}
                </View>
              </View>
            </View>
          ))}
        </>
      )}

      {booking.includeTransports && booking.transportSegments.length > 0 && (
        <>
          <View style={styles.sectionBanner} minPresenceAhead={90}>
            <Text style={styles.sectionBannerText}>Transport</Text>
          </View>
          {booking.transportSegments.map((s, i) => (
            <View key={i} wrap={false}>
              <View style={styles.entryTitleBar}>
                <Text style={styles.entryTitle}>Transfer {i + 1}: {s.sector}</Text>
              </View>
              <View style={styles.table}>
                <View style={styles.tableHeaderRow}>
                  <Text style={[styles.th, { flex: 1.3 }]}>Vehicle</Text>
                  <Text style={[styles.th, { flex: 2 }]}>Sector</Text>
                  <Text style={[styles.th, { flex: 1.5 }]}>Pickup Date</Text>
                  <Text style={[styles.th, { flex: 0.9 }]}>Time</Text>
                  <Text style={[styles.th, { flex: 0.5 }]}>Qty</Text>
                  {isInvoice ? (
                    showBreakdown && <Text style={[styles.th, { flex: 1.4 }]}>Sell Total</Text>
                  ) : (
                    <Text style={[styles.th, { flex: 1.4 }]}>Driver Contact</Text>
                  )}
                </View>
                <View style={styles.tableRow}>
                  <Text style={[styles.td, { flex: 1.3 }]}>{s.vehicle}</Text>
                  <Text style={[styles.td, { flex: 2 }]}>{s.sector}</Text>
                  <Text style={[styles.td, { flex: 1.5 }]}>{pdfDate(s.pickupDate)}</Text>
                  <Text style={[styles.td, { flex: 0.9 }]}>{s.pickupTime || NONE}</Text>
                  <Text style={[styles.td, { flex: 0.5 }]}>{s.qty}</Text>
                  {isInvoice ? (
                    showBreakdown && <Text style={[styles.td, { flex: 1.4 }]}>{pdfMoney(s.sellingPrice, cur)}</Text>
                  ) : (
                    <Text style={[styles.td, { flex: 1.4 }]}>{s.driverContact || "To be advised"}</Text>
                  )}
                </View>
              </View>
            </View>
          ))}
        </>
      )}

      {booking.includeFlights && booking.flightSegments.length > 0 && (
        <>
          <View style={styles.sectionBanner} minPresenceAhead={90}>
            <Text style={styles.sectionBannerText}>Flights</Text>
          </View>
          {booking.flightSegments.map((s, i) => {
            const names = (s.passengerNames || "").split("\n").map((n: string) => n.trim()).filter(Boolean);
            return (
              <View key={i} wrap={false}>
                <View style={styles.entryTitleBar}>
                  <Text style={styles.entryTitle}>
                    Flight {i + 1}: {s.departureAirport} to {s.arrivalAirport}
                  </Text>
                </View>
                <View style={names.length > 0 ? styles.tableNoRadius : styles.table}>
                  <View style={styles.tableHeaderRow}>
                    <Text style={[styles.th, { flex: 1.4 }]}>Airline</Text>
                    <Text style={[styles.th, { flex: 0.9 }]}>Flight No.</Text>
                    <Text style={[styles.th, { flex: 0.9 }]}>PNR</Text>
                    <Text style={[styles.th, { flex: 1.7 }]}>Departure</Text>
                    <Text style={[styles.th, { flex: 1.7 }]}>Arrival</Text>
                    <Text style={[styles.th, { flex: 1 }]}>Class</Text>
                    <Text style={[styles.th, { flex: 0.9 }]}>Pax</Text>
                    {isInvoice ? (
                      showBreakdown && <Text style={[styles.th, { flex: 1.2 }]}>Sell Total</Text>
                    ) : (
                      <Text style={[styles.th, { flex: 1.2 }]}>Baggage</Text>
                    )}
                  </View>
                  <View style={styles.tableRow}>
                    <Text style={[styles.td, { flex: 1.4 }]}>{s.airline}</Text>
                    <Text style={[styles.td, { flex: 0.9 }]}>{s.flightNo}</Text>
                    <Text style={[styles.td, { flex: 0.9 }]}>{s.pnr || NONE}</Text>
                    <Text style={[styles.td, { flex: 1.7 }]}>{pdfDateTime(s.departureDateTime)}</Text>
                    <Text style={[styles.td, { flex: 1.7 }]}>{pdfDateTime(s.arrivalDateTime)}</Text>
                    <Text style={[styles.td, { flex: 1 }]}>{s.travelClass || NONE}</Text>
                    <Text style={[styles.td, { flex: 0.9 }]}>
                      {s.adults}A{s.children ? ` ${s.children}C` : ""}{s.infants ? ` ${s.infants}I` : ""}
                    </Text>
                    {isInvoice ? (
                      showBreakdown && <Text style={[styles.td, { flex: 1.2 }]}>{pdfMoney(flightTotals[i].sellingTotal, cur)}</Text>
                    ) : (
                      <Text style={[styles.td, { flex: 1.2 }]}>{s.baggage || NONE}</Text>
                    )}
                  </View>
                </View>
                {names.length > 0 && (
                  <View style={styles.paxBox}>
                    <Text style={styles.paxLabel}>Passengers</Text>
                    {names.map((n: string, ni: number) => (
                      <Text key={ni} style={styles.paxName}>{ni + 1}. {n}</Text>
                    ))}
                  </View>
                )}
              </View>
            );
          })}
        </>
      )}

      {booking.includeVisas && booking.visaEntries.length > 0 && (
        <>
          <View style={styles.sectionBanner} minPresenceAhead={90}>
            <Text style={styles.sectionBannerText}>Visas</Text>
          </View>
          {booking.visaEntries.map((e, i) => (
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
                  <Text style={[styles.th, { flex: 1.4 }]}>Submission</Text>
                  <Text style={[styles.th, { flex: 1.4 }]}>Expiry</Text>
                  {isInvoice && showBreakdown && <Text style={[styles.th, { flex: 1.2 }]}>Sell Total</Text>}
                </View>
                <View style={styles.tableRow}>
                  <Text style={[styles.td, { flex: 1.7 }]}>{e.applicantName}</Text>
                  <Text style={[styles.td, { flex: 1.3 }]}>{e.passportNumber}</Text>
                  <Text style={[styles.td, { flex: 1.4 }]}>{e.companyName || NONE}</Text>
                  <Text style={[styles.td, { flex: 1 }]}>{e.processingType || NONE}</Text>
                  <Text style={[styles.td, { flex: 1.4 }]}>{pdfDate(e.submissionDate)}</Text>
                  <Text style={[styles.td, { flex: 1.4 }]}>{pdfDate(e.expiryDate)}</Text>
                  {isInvoice && showBreakdown && (
                    <Text style={[styles.td, { flex: 1.2 }]}>{pdfMoney(e.sellingPrice, cur)}</Text>
                  )}
                </View>
              </View>
            </View>
          ))}
        </>
      )}
    </BookingFrame>
  );
}
