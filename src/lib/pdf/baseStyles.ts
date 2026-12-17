// src/lib/pdf/baseStyles.ts
//
// ONE source of truth for the look and size of every invoice and voucher
// (Hotel, Transport, Flight, Visa, Package). This is the Visa document's
// size — the one that was approved as the standard. To change the size of
// all documents later, change it here only.

import { StyleSheet } from "@react-pdf/renderer";

export function createBaseStyles(accent: string) {
  return StyleSheet.create({
    page: { padding: 38, fontSize: 10.5, fontFamily: "Helvetica", color: "#121212" },

    headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 },
    logoRow: { flexDirection: "column" },
    logoBig: { width: 200, height: 112, objectFit: "contain" },
    agencyNameFallback: { fontSize: 25, fontFamily: "Helvetica-Bold" },
    branchesText: { fontSize: 8, color: "#9A9A9A", marginTop: 6, maxWidth: 260 },
    docTitleBlock: { alignItems: "flex-end" },
    docTitle: { fontSize: 30, fontFamily: "Helvetica-Bold", letterSpacing: 2, color: accent },
    badgeRow: { flexDirection: "row", gap: 8, marginTop: 10 },
    badge: { backgroundColor: accent, color: "white", paddingVertical: 7, paddingHorizontal: 13, borderRadius: 4, fontSize: 9.5 },
    licenseText: { fontSize: 8, color: "#9A9A9A", marginTop: 6 },

    dotDivider: { flexDirection: "row", alignItems: "center", justifyContent: "center", marginVertical: 18, gap: 8 },
    dotLine: { flex: 1, height: 1, backgroundColor: "#E0E0E0" },
    dotMark: { fontSize: 11, color: accent },

    sectionRow: { flexDirection: "row", gap: 16, marginBottom: 20 },
    infoCard: { flex: 1, border: "1pt solid #E5E1D8", borderRadius: 8, overflow: "hidden" },
    infoCardTitleBar: { backgroundColor: accent, paddingVertical: 8, paddingHorizontal: 13 },
    infoCardTitle: { fontSize: 10.5, fontFamily: "Helvetica-Bold", color: "white", textTransform: "uppercase", letterSpacing: 0.6 },
    infoCardBody: { padding: 13 },
    infoLine: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
    infoLabel: { color: "#6B6B6B", fontSize: 10 },
    infoValue: { fontFamily: "Helvetica-Bold", fontSize: 10.5 },

    entryTitleBar: { backgroundColor: accent, paddingVertical: 8, paddingHorizontal: 13, borderRadius: 5, marginBottom: 0, marginTop: 8 },
    entryTitle: { fontSize: 10.5, fontFamily: "Helvetica-Bold", color: "white", textTransform: "uppercase", letterSpacing: 1 },
    table: { border: "1pt solid #E5E1D8", borderTop: "none", borderBottomLeftRadius: 5, borderBottomRightRadius: 5, marginBottom: 20 },
    tableHeaderRow: { flexDirection: "row", backgroundColor: "#F3F1EC" },
    tableRow: { flexDirection: "row", borderTop: "1pt solid #EFEDE7" },
    th: { padding: 8, color: "#5A5A5A", fontFamily: "Helvetica-Bold", fontSize: 8.5, textTransform: "uppercase" },
    td: { padding: 8, fontSize: 10 },

    priceRow: { flexDirection: "row", gap: 16, alignItems: "flex-start", marginBottom: 20 },
    notesBox: { flex: 1, border: "1pt solid #E5E1D8", borderRadius: 8, padding: 16 },
    notesTitle: { fontSize: 10, fontFamily: "Helvetica-Bold", color: accent, textTransform: "uppercase", marginBottom: 7, letterSpacing: 0.6 },
    notesText: { fontSize: 10, color: "#6B6B6B", marginBottom: 4, lineHeight: 1.45 },

    summaryBox: { width: 270, border: "1pt solid #E5E1D8", borderRadius: 8, padding: 16 },
    summaryLine: { flexDirection: "row", justifyContent: "space-between", marginBottom: 7 },
    summaryTotalLine: { flexDirection: "row", justifyContent: "space-between", marginTop: 10, paddingTop: 10, borderTop: "1pt solid #E5E1D8" },
    summaryTotalLabel: { fontFamily: "Helvetica-Bold", fontSize: 13 },
    summaryTotalValue: { fontFamily: "Helvetica-Bold", fontSize: 13, color: accent },

    paymentHistoryBar: { backgroundColor: accent, paddingVertical: 8, paddingHorizontal: 13, borderRadius: 5, marginTop: 8 },
    paymentHistoryTitle: { fontSize: 10.5, fontFamily: "Helvetica-Bold", color: "white", textTransform: "uppercase", letterSpacing: 1 },
    paymentTable: { border: "1pt solid #E5E1D8", borderTop: "none", borderBottomLeftRadius: 5, borderBottomRightRadius: 5, marginBottom: 20 },

    footer: { marginTop: 10, paddingTop: 16, borderTop: "1pt solid #E5E1D8" },
    footerRow: { flexDirection: "row", gap: 28, alignItems: "flex-start" },
    footerCol: { flex: 1 },
    footerTitle: { fontSize: 9.5, fontFamily: "Helvetica-Bold", color: accent, textTransform: "uppercase", marginBottom: 7, letterSpacing: 0.6 },
    footerText: { fontSize: 9, color: "#6B6B6B", marginBottom: 3 },
    policyText: { fontSize: 8.5, color: "#9A9A9A", marginTop: 3 },
    signOff: { marginTop: 16, alignItems: "flex-end" },
    signOffText: { fontSize: 9.5, color: "#6B6B6B" },

    qrBlock: { alignItems: "center" },
    qrImage: { width: 88, height: 88 },
    qrCaption: { fontSize: 8, color: "#9A9A9A", marginTop: 4, textAlign: "center" },
  });
}
