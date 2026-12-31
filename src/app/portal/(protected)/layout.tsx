import { Fragment } from "react";
import { cookies } from "next/headers";
import { auth, signOut } from "@/auth";
import { MessagesLink, UnreadProvider } from "@/src/components/notifications/Unread";
import {
  IconAgent, IconBell, IconCancelled, IconDashboard, IconFlight, IconGroup, IconHotel, IconMarketing, IconPackage,
  IconQuote, IconReport, IconSettings, IconTransport, IconVendor, IconVisa, IconWallet,
} from "@/src/components/portal/NavIcons";
import { PortalFooter } from "@/src/components/portal/PortalFooter";
import { PortalHeader } from "@/src/components/portal/PortalHeader";
import { RailNavLink, SidebarBrand, SidebarLogoutButton, SidebarSectionLabel } from "@/src/components/portal/SidebarNav";
import SidebarShell from "@/src/components/portal/SidebarShell";
import { AgencyThemeProvider } from "@/src/hooks/useAgencyTheme";
import { countUnread } from "@/src/lib/notifications";
import { FEATURES, planHas, type Feature } from "@/src/lib/plans";
import { prisma } from "@/src/lib/prisma";
import { getSubscriptionState } from "@/src/lib/subscription";

type MenuLink = { href: string; name: string; Icon: () => React.ReactNode; hideInRail?: boolean; feature?: Feature };

const MENU: { title: string; links: MenuLink[] }[] = [
  { title: "Bookings", links: [
    { href: "/portal/travelers/manage", name: "Packages", Icon: IconPackage },
    { href: "/portal/hotel-bookings/manage", name: "Hotels", Icon: IconHotel },
    { href: "/portal/transport-bookings/manage", name: "Transport", Icon: IconTransport },
    { href: "/portal/flight-bookings/manage", name: "Flights", Icon: IconFlight },
    { href: "/portal/visa-bookings/manage", name: "Visas", Icon: IconVisa },
    { href: "/portal/quotations", name: "Quotations", Icon: IconQuote, feature: "quotations" },
    { href: "/portal/groups", name: "Umrah groups", Icon: IconGroup, feature: "groups" },
    { href: "/portal/cancelled", name: "Cancelled bookings", Icon: IconCancelled, hideInRail: true },
  ] },
  { title: "Accounts", links: [
    { href: "/portal/vendors/manage", name: "Vendors", Icon: IconVendor },
    { href: "/portal/agents", name: "Agents", Icon: IconAgent },
    { href: "/portal/expenses", name: "Expenses", Icon: IconWallet, feature: "expenses" },
  ] },
  { title: "Reports", links: [
    { href: "/portal/reports/daily", name: "Daily report", Icon: IconReport },
    { href: "/portal/reports/monthly", name: "Monthly report", Icon: IconReport, hideInRail: true, feature: "monthlyReport" },
    { href: "/portal/reports/sales", name: "Sales report", Icon: IconReport, hideInRail: true, feature: "reports" },
    { href: "/portal/reports/profit-loss", name: "Profit and loss", Icon: IconReport, hideInRail: true, feature: "reports" },
    { href: "/portal/reports/outstanding", name: "Outstanding payments", Icon: IconReport, hideInRail: true, feature: "reports" },
  ] },
  { title: "Website and settings", links: [
    { href: "/portal/packages/manage", name: "Website packages", Icon: IconMarketing, feature: "website" },
    { href: "/portal/notifications", name: "Notifications", Icon: IconBell },
    { href: "/portal/settings", name: "Agency settings", Icon: IconSettings },
  ] },
];

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  const dbAgency = session?.user?.agencyId
    ? await prisma.agency.findUnique({
        where: { id: session.user.agencyId },
        select: { name: true, slug: true, city: true, primaryColor: true, logoUrl: true, subscriptionDueAt: true, plan: true },
      })
    : null;

  const agency = {
    name: dbAgency?.name || session?.user?.agencyName || "",
    slug: dbAgency?.slug || session?.user?.agencySlug || "",
    city: dbAgency?.city ?? null,
    primaryColor: dbAgency?.primaryColor || (session?.user as any)?.agencyColor || null,
    logoUrl: dbAgency?.logoUrl || (session?.user as any)?.agencyLogoUrl || null,
  };

  const subscription = getSubscriptionState(dbAgency?.subscriptionDueAt);
  const unread = dbAgency ? await countUnread(session!.user.agencyId!) : 0;

  const cookieStore = await cookies();
  const defaultCollapsed = cookieStore.get("sidebar-collapsed")?.value === "1";

  const sidebar = (
    <>
      <SidebarBrand logoUrl={agency.logoUrl} name={agency.name} />

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden px-3 py-5">
        <RailNavLink href="/portal" icon={<IconDashboard />}>Dashboard</RailNavLink>
        {MENU.map((section) => (
          <Fragment key={section.title}>
            <SidebarSectionLabel>{section.title}</SidebarSectionLabel>
            {section.links.map((link) => (
              <RailNavLink
                key={link.href}
                href={link.href}
                icon={<link.Icon />}
                hideInRail={link.hideInRail}
                lockedPlan={link.feature && dbAgency && !planHas(dbAgency.plan, link.feature) ? FEATURES[link.feature].plan : undefined}
                showUnread={link.href === "/portal/notifications"}
              >
                {link.name}
              </RailNavLink>
            ))}
          </Fragment>
        ))}
      </nav>



      {session && (
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/portal/login" });
          }}
          className="px-6 py-5 border-t border-white/10 shrink-0"
        >
          <SidebarLogoutButton />
        </form>
      )}
    </>
  );

  return (
    <AgencyThemeProvider agency={agency}>
      <UnreadProvider initial={unread}>
        <SidebarShell
          defaultCollapsed={defaultCollapsed}
          primaryColor={agency.primaryColor || "#D2232A"}
          sidebar={sidebar}
        >
          <PortalHeader><MessagesLink /></PortalHeader>
          {subscription.status === "warning" && (
            <div role="alert" className="bg-red-600 text-white text-sm font-medium px-4 py-3 text-center">
              Your subscription payment is overdue.{" "}
              {subscription.daysLeft === 1
                ? "Login will be paused after today."
                : `Login will be paused in ${subscription.daysLeft} days.`}{" "}
              Please pay MY Digital Solutions to keep your account open.
            </div>
          )}
          <div className="flex-1">{children}</div>
          <PortalFooter />
        </SidebarShell>
      </UnreadProvider>
    </AgencyThemeProvider>
  );
}
