export const runtime = "nodejs";

import React from "react";
import { NextResponse } from "next/server";
import { renderToBuffer, type DocumentProps } from "@react-pdf/renderer";
import { auth } from "@/auth";
import type { Stay } from "@/src/lib/groups";
import { PassengerListDocument, RoomingListDocument } from "@/src/lib/pdf/GroupDocuments";
import { prisma } from "@/src/lib/prisma";

// ?type=rooming&stay=0 for one hotel's rooming list, otherwise the passenger list.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const [group, agency] = await Promise.all([
    prisma.umrahGroup.findFirst({ where: { id: (await params).id, agencyId }, include: { passengers: { orderBy: { createdAt: "asc" } } } }),
    prisma.agency.findUnique({ where: { id: agencyId } }),
  ]);
  if (!group || !agency) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const query = new URL(req.url).searchParams;
  const rooming = query.get("type") === "rooming";
  const stay = (group.stays as unknown as Stay[])[Number(query.get("stay")) || 0] ?? null;
  try {
    const document = rooming
      ? React.createElement(RoomingListDocument, { group, agency, stay })
      : React.createElement(PassengerListDocument, { group, agency });
    const pdf = await renderToBuffer(document as unknown as React.ReactElement<DocumentProps>);
    return new NextResponse(new Uint8Array(pdf), {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${rooming ? "rooming" : "passenger"}-list.pdf"` },
    });
  } catch (err) {
    console.error("[group pdf]", err);
    return NextResponse.json({ error: "Could not make the PDF. Please try again." }, { status: 500 });
  }
}
