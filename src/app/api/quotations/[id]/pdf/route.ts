export const runtime = "nodejs";

import React from "react";
import { NextResponse } from "next/server";
import { renderToBuffer, type DocumentProps } from "@react-pdf/renderer";
import { QuotationDocument } from "@/src/lib/pdf/QuotationDocument";
import { prisma } from "@/src/lib/prisma";
import { quotationLines, quotationTotals, type QuotationData } from "@/src/lib/quotations";
import { pdfAccess } from "@/src/lib/voucherAccess";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { agencyId } = await pdfAccess(req, "quotation", id);
  if (!agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const [quote, agency] = await Promise.all([
    prisma.quotation.findFirst({ where: { id, agencyId } }),
    prisma.agency.findUnique({ where: { id: agencyId } }),
  ]);
  if (!quote || !agency) return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    const data = quote.data as unknown as QuotationData;
    const document = React.createElement(QuotationDocument, { quote, note: data.note, agency, lines: quotationLines(data), totals: quotationTotals(data), vatPercent: data.vatPercent });
    const pdf = await renderToBuffer(document as unknown as React.ReactElement<DocumentProps>);
    return new NextResponse(new Uint8Array(pdf), {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="quotation-${quote.quoteNumber}.pdf"` },
    });
  } catch (err) {
    console.error("[quotation pdf]", err);
    return NextResponse.json({ error: "Could not make the PDF. Please try again." }, { status: 500 });
  }
}
