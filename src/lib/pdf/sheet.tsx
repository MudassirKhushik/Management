// src/lib/pdf/sheet.tsx
// The page around a quotation or a group list: agency at the top, address at the end.

import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { brandColors } from "@/src/lib/brandColors";

export type SheetAgency = {
  name: string;
  logoUrl: string | null;
  primaryColor: string | null;
  address: string | null;
  licenseNo: string | null;
  whatsappNumber: string | null;
};

const LINE = "1pt solid #DDDDDD";
export const sheet = StyleSheet.create({
  page: { paddingTop: 38, paddingHorizontal: 38, paddingBottom: 64, fontSize: 11, fontFamily: "Helvetica", color: "#121212" },
  between: { flexDirection: "row", justifyContent: "space-between" },
  bold: { fontFamily: "Helvetica-Bold" },
  muted: { color: "#555555" },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", paddingBottom: 14, marginBottom: 20 },
  logo: { width: 170, height: 78, objectFit: "contain", objectPosition: "left" },
  agency: { fontSize: 20, fontFamily: "Helvetica-Bold", maxWidth: 300 },
  title: { fontSize: 25, fontFamily: "Helvetica-Bold", textAlign: "right" },
  facts: { flexDirection: "row", gap: 18, marginBottom: 20 },
  fact: { flex: 1 },
  factValue: { fontFamily: "Helvetica-Bold", fontSize: 13, marginTop: 3 },
  head: { flexDirection: "row", color: "#FFFFFF", fontFamily: "Helvetica-Bold", paddingVertical: 8, paddingHorizontal: 8 },
  row: { flexDirection: "row", borderBottom: LINE, paddingVertical: 8, paddingHorizontal: 8 },
  footer: { position: "absolute", left: 38, right: 38, bottom: 28, borderTop: LINE, paddingTop: 8, fontSize: 9, color: "#555555" },
});

// The agency's colour, dark enough for white text.
export const accentOf = (agency: SheetAgency) => (brandColors(agency.primaryColor) as Record<string, string>)["--brand"];

// The line of column names.
export function Head({ agency, children }: { agency: SheetAgency; children: React.ReactNode }) {
  return <View fixed style={[sheet.head, { backgroundColor: accentOf(agency) }]}>{children}</View>;
}

type Props = { agency: SheetAgency; title: string; under: string[]; children: React.ReactNode };

export function Sheet({ agency, title, under, children }: Props) {
  const accent = accentOf(agency);
  return (
    <Document title={title} author={agency.name}>
      <Page size="A4" style={sheet.page}>
        <View style={[sheet.top, { borderBottom: `3pt solid ${accent}` }]}>
          <View>
            {agency.logoUrl ? <Image src={agency.logoUrl} style={sheet.logo} /> : <Text style={sheet.agency}>{agency.name}</Text>}
            {agency.licenseNo && <Text style={[sheet.muted, { fontSize: 9, marginTop: 4 }]}>License no. {agency.licenseNo}</Text>}
          </View>
          <View>
            <Text style={[sheet.title, { color: accent }]}>{title}</Text>
            {under.map((text) => <Text key={text} style={{ textAlign: "right", marginTop: 5 }}>{text}</Text>)}
          </View>
        </View>
        {children}
        <View fixed style={[sheet.footer, sheet.between]}>
          <Text style={{ maxWidth: 340 }}>{[agency.name, agency.address?.trim().replace(/\s*\n\s*/g, ", ")].filter(Boolean).join(", ")}</Text>
          {agency.whatsappNumber && <Text>WhatsApp {agency.whatsappNumber}</Text>}
        </View>
      </Page>
    </Document>
  );
}

export function Facts({ items }: { items: [string, string][] }) {
  return (
    <View style={sheet.facts}>
      {items.map(([label, value]) => (
        <View key={label} style={sheet.fact}>
          <Text style={sheet.muted}>{label}</Text>
          <Text style={sheet.factValue}>{value}</Text>
        </View>
      ))}
    </View>
  );
}
