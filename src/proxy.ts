import { auth } from "../auth";
import { NextResponse } from "next/server";
import { prisma } from "./lib/prisma";
import { CUSTOM_DOMAIN_HEADER } from "./lib/siteHeader";
import { getSubscriptionState } from "./lib/subscription";

// ---------------------------------------------------------------------------
// Small in-memory caches (per server instance; losing them is harmless).
// ---------------------------------------------------------------------------
const DOMAIN_TTL = 60 * 1000; // custom domain -> slug
const AGENCY_TTL = 30 * 1000; // agency allowed in (not locked, not overdue)
const domainCache = new Map<string, { slug: string | null; ts: number }>();
const agencyActiveCache = new Map<string, { active: boolean; ts: number }>();

// Hosts that belong to the PLATFORM itself (never treated as a customer's
// custom domain). Exact / suffix match only — "evil-travelcraft.com" no
// longer slips through the way the old `includes()` test allowed.
// Add your own production domain(s) via the PLATFORM_HOSTS env var
// (comma separated, e.g. "mydigitalsolutions.pk,app.mydigitalsolutions.pk").
const PLATFORM_HOSTS = [
  "localhost",
  "127.0.0.1",
  "travelcraft.com",
  ...(process.env.PLATFORM_HOSTS || "")
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean),
];

function normalizeHost(rawHost: string): string {
  return rawHost.toLowerCase().split(":")[0].trim();
}

function isPlatformHost(host: string): boolean {
  if (host.endsWith(".vercel.app")) return true;
  return PLATFORM_HOSTS.some((p) => host === p || host.endsWith(`.${p}`));
}

async function resolveSlugForDomain(host: string): Promise<string | null> {
  const cached = domainCache.get(host);
  if (cached && Date.now() - cached.ts < DOMAIN_TTL) return cached.slug;

  try {
    const bare = host.replace(/^www\./, "");
    const agency = await prisma.agency.findFirst({
      where: { customDomain: { in: Array.from(new Set([host, bare, `www.${bare}`])) } },
      select: { slug: true },
    });
    const slug = agency?.slug ?? null;
    domainCache.set(host, { slug, ts: Date.now() });
    return slug;
  } catch (err) {
    console.error("[proxy] custom-domain lookup failed:", (err as Error)?.message);
    return null; // fail open: don't take the site down because a lookup failed
  }
}

async function isAgencyActive(agencyId: string): Promise<boolean> {
  const cached = agencyActiveCache.get(agencyId);
  if (cached && Date.now() - cached.ts < AGENCY_TTL) return cached.active;

  try {
    const agency = await prisma.agency.findUnique({
      where: { id: agencyId },
      select: { isActive: true, subscriptionDueAt: true },
    });
    // Deleted, manually locked, or payment overdue past the warning days => not allowed.
    const active =
      !!agency?.isActive && getSubscriptionState(agency.subscriptionDueAt).status !== "locked";
    agencyActiveCache.set(agencyId, { active, ts: Date.now() });
    return active;
  } catch (err) {
    console.error("[proxy] agency status lookup failed:", (err as Error)?.message);
    return true; // fail open on a database hiccup, don't lock everyone out
  }
}

export default auth(async (req) => {
  const host = normalizeHost(req.headers.get("host") || "");
  const pathname = req.nextUrl.pathname;

  const isLoginPage = pathname === "/portal/login";
  const isOnPortal = pathname.startsWith("/portal") && !isLoginPage;
  const isOnAdmin = pathname.startsWith("/admin");
  const isApiRoute = pathname.startsWith("/api");

  // Routes that must work the same on EVERY host, including custom domains.
  // /verify/* = the QR code on vouchers (was being rewritten to a 404).
  const isVerifyRoute = pathname.startsWith("/verify");
  const isSeoFile = pathname === "/robots.txt" || pathname === "/sitemap.xml";

  const isSharedRoute =
    isOnPortal || isLoginPage || isOnAdmin || isApiRoute || isVerifyRoute || isSeoFile;

  // ---- 1) Custom domain -> agency rewrite (runs first) ----
  if (!isPlatformHost(host) && !isSharedRoute) {
    const agencySlug = await resolveSlugForDomain(host);
    if (agencySlug) {
      const url = req.nextUrl.clone();
      // Links shared before used "/<slug>/...", which only works on our own address.
      if (pathname === `/${agencySlug}` || pathname.startsWith(`/${agencySlug}/`)) {
        url.pathname = pathname.slice(agencySlug.length + 1) || "/";
        return NextResponse.redirect(url);
      }
      url.pathname = `/${agencySlug}${pathname}`;
      const headers = new Headers(req.headers);
      headers.set(CUSTOM_DOMAIN_HEADER, "1"); // the site then links to "/packages", not "/<slug>/packages"
      return NextResponse.rewrite(url, { request: { headers } });
    }
  }

  // ---- 2) auth logic ----
  const isLoggedIn = !!req.auth;
  // @ts-ignore (if types are strict)
  const isSuperAdmin = req.auth?.user?.isSuperAdmin;
  // @ts-ignore
  const sessionAgencyId: string | null | undefined = req.auth?.user?.agencyId;

  if ((isOnPortal || isOnAdmin) && !isLoggedIn) {
    return NextResponse.redirect(new URL("/portal/login", req.nextUrl));
  }

  if (isOnAdmin && isLoggedIn && !isSuperAdmin) {
    return NextResponse.redirect(new URL("/portal", req.nextUrl));
  }

  if (isOnPortal && isLoggedIn && isSuperAdmin) {
    return NextResponse.redirect(new URL("/admin", req.nextUrl));
  }

  // ---- 3) Suspended or payment-overdue agency = locked out of the portal AND every API ----
  // One central check, so no individual route can forget it.
  if (
    isLoggedIn &&
    !isSuperAdmin &&
    sessionAgencyId &&
    (isOnPortal || (isApiRoute && !pathname.startsWith("/api/auth")))
  ) {
    const active = await isAgencyActive(sessionAgencyId);
    if (!active) {
      if (isApiRoute) {
        return NextResponse.json(
          { error: "This account is suspended. Please contact support." },
          { status: 403 }
        );
      }
      const res = NextResponse.redirect(new URL("/portal/login", req.nextUrl));
      // Drop the session cookie so the user is actually signed out.
      res.cookies.delete("authjs.session-token");
      res.cookies.delete("__Secure-authjs.session-token");
      return res;
    }
  }
});

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
