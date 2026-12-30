// src/app/api/admin/agencies/[id]/route.ts
import { prisma } from "@/src/lib/prisma";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { normalizeDomain } from "@/src/lib/customDomain";
import { deleteAgencyFiles, deleteAgencyRows } from "@/src/lib/deleteAgency";
import { isPlan } from "@/src/lib/plans";
import { optDate, routeError } from "@/src/lib/validation";

type RouteParams = {
  params: Promise<{ id: string }>;
};

async function requireSuperAdmin() {
  const session = await auth();
  if (!session?.user?.isSuperAdmin) return null;
  return session;
}

// GET = fetch a single agency's current details, for the Edit page to prefill
export async function GET(req: Request, { params }: RouteParams) {
  const session = await requireSuperAdmin();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const agency = await prisma.agency.findUnique({
    where: { id },
    include: { users: { select: { email: true } } },
  });

  if (!agency) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(agency);
}

// PUT = edit an existing agency's details, and/or toggle isActive / publicSiteEnabled
export async function PUT(req: Request, { params }: RouteParams) {
  const session = await requireSuperAdmin();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();

  let customDomain: string | null | undefined;
  let subscriptionDueAt: Date | null | undefined;
  try {
    if (body.customDomain !== undefined) customDomain = normalizeDomain(body.customDomain);
    if (body.subscriptionDueAt !== undefined) {
      subscriptionDueAt = optDate(body.subscriptionDueAt, "Subscription due date");
    }
  } catch (error) {
    return routeError(error, "admin/agencies PUT");
  }

  if (customDomain) {
    const duplicateDomain = await prisma.agency.findFirst({
      where: { customDomain, NOT: { id } },
    });
    if (duplicateDomain) {
      return NextResponse.json({ error: "This custom domain is already used by another agency." }, { status: 400 });
    }
  }

  const updated = await prisma.agency.update({
    where: { id },
    data: {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.city !== undefined ? { city: body.city } : {}),
      ...(body.primaryColor !== undefined ? { primaryColor: body.primaryColor } : {}),
      ...(body.logoUrl !== undefined ? { logoUrl: body.logoUrl } : {}),
      ...(isPlan(body.plan) ? { plan: body.plan } : {}),
      ...(typeof body.isActive === "boolean" ? { isActive: body.isActive } : {}),
      ...(typeof body.publicSiteEnabled === "boolean" ? { publicSiteEnabled: body.publicSiteEnabled } : {}),
      // undefined = field not sent, so Prisma leaves it unchanged
      customDomain,
      subscriptionDueAt,
    },
  });

  return NextResponse.json(updated);
}

// DELETE = remove the agency for good: all database rows and uploaded files.
// Three guards: it must already be locked, the slug must be typed exactly, and
// preview deployments refuse unless explicitly allowed.
export async function DELETE(req: Request, { params }: RouteParams) {
  const session = await requireSuperAdmin();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // A preview may be pointed at live data or live files by mistake.
  if (process.env.VERCEL_ENV === "preview" && process.env.ALLOW_AGENCY_DELETE !== "true") {
    return NextResponse.json(
      { error: "Delete is switched off on preview deployments." },
      { status: 403 }
    );
  }

  const { id } = await params;
  const body = await req.json().catch(() => ({}));

  const agency = await prisma.agency.findUnique({
    where: { id },
    select: { slug: true, isActive: true },
  });
  if (!agency) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (agency.isActive) {
    return NextResponse.json({ error: "Lock this agency before deleting it." }, { status: 400 });
  }
  if (body.confirmSlug !== agency.slug) {
    return NextResponse.json({ error: "The typed name does not match." }, { status: 400 });
  }

  try {
    await deleteAgencyRows(id);
  } catch (error) {
    return routeError(error, "admin/agencies DELETE");
  }

  // Rows go first: if this part fails we only leave unused files behind,
  // never a working agency whose images have vanished.
  try {
    await deleteAgencyFiles(id);
    return NextResponse.json({ deleted: true, filesDeleted: true });
  } catch (error) {
    console.error(`[admin/agencies DELETE] files left behind in ${id}/`, error);
    return NextResponse.json({ deleted: true, filesDeleted: false });
  }
}
