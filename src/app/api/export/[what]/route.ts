import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { brandColors } from "@/src/lib/brandColors";
import { excelFile } from "@/src/lib/excel";
import { findExport } from "@/src/lib/exports";
import { assertFeature } from "@/src/lib/planCheck";
import { prisma } from "@/src/lib/prisma";
import { routeError } from "@/src/lib/validation";

// Downloads a report or list as an Excel file. Takes the same dates or search as the page.
export async function GET(req: Request, { params }: { params: Promise<{ what: string }> }) {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const wanted = findExport((await params).what);
  if (!wanted) return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    if (wanted.feature) await assertFeature(agencyId, wanted.feature);
    const [{ name, sheets }, agency] = await Promise.all([
      wanted.build(agencyId, new URL(req.url).searchParams),
      prisma.agency.findUniqueOrThrow({ where: { id: agencyId }, select: { primaryColor: true } }),
    ]);
    const file = excelFile(sheets, (brandColors(agency.primaryColor) as Record<string, string>)["--brand"]);
    return new NextResponse(new Uint8Array(file), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="export.xlsx"; filename*=UTF-8''${encodeURIComponent(`${name}.xlsx`)}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return routeError(error, "GET /api/export");
  }
}
