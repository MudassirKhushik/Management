// Lists of an Umrah group: passengers (for an airline or visa office) and rooms (for a hotel).

import { Text, View } from "@react-pdf/renderer";
import { formatDateDDMMYYYY } from "@/src/lib/formatDate";
import { roomsOf, type Stay } from "@/src/lib/groups";
import { accentOf, Facts, Head, sheet, Sheet, type SheetAgency } from "@/src/lib/pdf/sheet";
import { calculateNights } from "@/src/lib/pricingCalculations";
import { shortDate } from "@/src/lib/reportDates";
import { toDay, todayInPakistan } from "@/src/lib/subscription";

type Passenger = {
  name: string; age: number | null; passportNumber: string; passportExpiry: Date | null;
  visaStatus: string; roomNumber: number | null; roomType: string | null;
};
type Group = { name: string; departOn: Date; returnOn: Date; passengers: Passenger[] };

const Cells = ({ widths, values }: { widths: number[]; values: string[] }) =>
  values.map((value, i) => <Text key={i} style={{ flex: widths[i], paddingRight: 6 }}>{value}</Text>);

export function PassengerListDocument({ group, agency }: { group: Group; agency: SheetAgency }) {
  const widths = [0.6, 3.4, 0.9, 2, 2, 1.7];
  return (
    <Sheet agency={agency} title="Passenger list" under={[shortDate(todayInPakistan())]}>
      <Facts items={[["Group", group.name], ["Departure", shortDate(toDay(group.departOn))], ["Return", shortDate(toDay(group.returnOn))], ["Passengers", String(group.passengers.length)]]} />
      <Head agency={agency}><Cells widths={widths} values={["No.", "Name", "Age", "Passport", "Expiry", "Visa"]} /></Head>
      {group.passengers.map((p, i) => (
        <View key={i} style={sheet.row} wrap={false}>
          <Cells widths={widths} values={[String(i + 1), p.name, p.age === null ? "" : String(p.age), p.passportNumber, formatDateDDMMYYYY(p.passportExpiry), p.visaStatus]} />
        </View>
      ))}
    </Sheet>
  );
}

export function RoomingListDocument({ group, agency, stay }: { group: Group; agency: SheetAgency; stay: Stay | null }) {
  const rooms = roomsOf(group.passengers);
  const without = group.passengers.filter((p) => !p.roomNumber);
  const types = new Map<string, number>();
  for (const r of rooms) types.set(r.type, (types.get(r.type) ?? 0) + 1);
  const widths = [1.3, 1.3, 3.4, 2.4];

  const facts: [string, string][] = stay
    ? [["Hotel", [stay.hotel, stay.city].filter(Boolean).join(", ")], ["Check-in", shortDate(stay.checkIn)], ["Check-out", shortDate(stay.checkOut)], ["Nights", String(calculateNights(stay.checkIn, stay.checkOut))]]
    : [["Group", group.name], ["Departure", shortDate(toDay(group.departOn))], ["Return", shortDate(toDay(group.returnOn))]];

  const roomRow = (key: string, name: string, type: string, guests: Passenger[], extra = 0) => (
    <View key={key} style={sheet.row} wrap={false}>
      <Text style={[sheet.bold, { flex: widths[0], color: accentOf(agency) }]}>{name}</Text>
      <View style={{ flex: widths[1] }}>
        <Text>{type}</Text>
        {extra > 0 && <Text style={{ fontSize: 9, marginTop: 2 }}>+{extra} extra</Text>}
      </View>
      <View style={{ flex: widths[2] + widths[3] }}>
        {guests.map((g, i) => (
          <View key={i} style={{ flexDirection: "row", marginBottom: 3 }}>
            <Text style={{ flex: widths[2], paddingRight: 6 }}>{g.name}</Text>
            <Text style={{ flex: widths[3] }}>{g.passportNumber}</Text>
          </View>
        ))}
      </View>
    </View>
  );

  return (
    <Sheet agency={agency} title="Rooming list" under={[shortDate(todayInPakistan())]}>
      <Facts items={facts} />
      <Head agency={agency}><Cells widths={widths} values={["Room", "Type", "Guests", "Passport"]} /></Head>
      {rooms.map((r) => roomRow(String(r.number), `Room ${r.number}`, r.type, r.guests, r.extra))}
      {without.length > 0 && roomRow("none", "No room yet", "", without)}
      <View wrap={false} style={{ marginTop: 18 }}>
        <Facts items={[["Guests", String(group.passengers.length)], ["Rooms", String(rooms.length)], ...Array.from(types, ([type, n]) => [`${type} rooms`, String(n)] as [string, string])]} />
      </View>
    </Sheet>
  );
}
