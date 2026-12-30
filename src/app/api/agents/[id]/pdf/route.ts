export const runtime = "nodejs";

import React from "react";
import { NextResponse } from "next/server";
import { renderToBuffer, type DocumentProps } from "@react-pdf/renderer";
import { auth } from "@/auth";
import { getAgentLedger } from "@/src/lib/agents";
import { VendorLedgerDocument } from "@/src/lib/pdf/VendorLedgerDocument";
import { prisma } from "@/src/lib/prisma";
import { todayInPakistan } from "@/src/lib/subscription";
import { ledgerForPeriod } from "@/src/lib/vendorHelpers";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const [agent, agency] = await Promise.all([
    prisma.agent.findFirst({ where: { id, agencyId } }),
    prisma.agency.findUnique({ where: { id: agencyId } }),
  ]);
  if (!agent || !agency) return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    const { entries } = await getAgentLedger(agencyId, id);
    const document = React.createElement(VendorLedgerDocument, {
      vendor: { name: agent.name, vendorCode: null, country: null, phone: agent.phone, address: null },
      agency,
      statement: { ...ledgerForPeriod(entries, null, null), from: null, to: null, printedOn: todayInPakistan(), ledgerNumber: "Statement" },
      words: { title: "Agent statement", earned: "Commission", weOwe: "We owe agent", theyOwe: "Agent owes us" },
    });
    const pdf = await renderToBuffer(document as unknown as React.ReactElement<DocumentProps>);
    return new NextResponse(new Uint8Array(pdf), {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": 'inline; filename="agent-statement.pdf"' },
    });
  } catch (err) {
    console.error("[agent statement pdf]", err);
    return NextResponse.json({ error: "Could not make the PDF. Please try again." }, { status: 500 });
  }
}
