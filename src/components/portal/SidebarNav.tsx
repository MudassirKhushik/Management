"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UnreadBadge } from "@/src/components/notifications/Unread";
import { useSidebar } from "./SidebarContext";
import { PlanBadge } from "@/src/components/plan/PlanBadge";
import { PLANS, type Plan } from "@/src/lib/plans";
import { IconLogout } from "./NavIcons";

export function RailNavLink({
  href,
  icon,
  children,
  indent = false,
  hideInRail = false,
  showUnread = false,
  lockedPlan,
}: {
  href: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  indent?: boolean;
  // Add pages are hidden from the collapsed rail — every Manage page has a
  // "+ Add" button, so nothing becomes unreachable, and eight distinct
  // icons read far better at 64px than sixteen near-identical ones.
  hideInRail?: boolean;
  showUnread?: boolean;
  lockedPlan?: Plan; // the plan this needs, when the agency's own plan does not have it
}) {
  const { collapsed } = useSidebar();
  const pathname = usePathname();

  // "/portal" must be exact, or it would light up on every single page.
  const area = href.replace(/\/manage$/, "");
  const active = href === "/portal" ? pathname === "/portal" : pathname === area || pathname.startsWith(`${area}/`);

  if (collapsed && hideInRail) return null;

  return (
    <Link
      href={href}
      title={collapsed ? `${children}${lockedPlan ? ` (${PLANS[lockedPlan].name} plan)` : ""}` : undefined}
      aria-current={active ? "page" : undefined}
      className={`relative flex items-center rounded-lg text-sm transition-colors ${
        collapsed ? "justify-center h-11 w-11 shrink-0 mx-auto" : `gap-3 px-4 py-2.5 ${indent ? "pl-6" : ""}`
      } ${active ? "bg-brand text-white font-semibold" : "text-white/85 hover:bg-white/10 hover:text-white"}`}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      {!collapsed && <span className={lockedPlan ? "leading-tight" : "truncate"}>{children}</span>}
      {lockedPlan && !collapsed && <PlanBadge plan={lockedPlan} crown={false} className="ml-auto" />}
      {lockedPlan && collapsed && <span aria-hidden="true" className={`absolute right-1 top-1 size-2 rounded-full ${lockedPlan === "advanced" ? "bg-violet-300" : "bg-amber-400"}`} />}
      {showUnread && <UnreadBadge className={`bg-white text-ink ${collapsed ? "absolute -right-0.5 -top-0.5" : "ml-auto"}`} />}
    </Link>
  );
}

export function SidebarSectionLabel({ children }: { children: React.ReactNode }) {
  const { collapsed } = useSidebar();
  // Collapsed: the heading becomes a hairline divider so the icon groups
  // still read as groups.
  if (collapsed) return <div className="mx-auto my-2 h-px w-6 bg-white/10" />;
  return (
    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] px-4 pt-5 pb-1.5 text-white/70">
      {children}
    </p>
  );
}

export function SidebarBrand({ logoUrl, name }: { logoUrl: string | null; name: string }) {
  const { collapsed } = useSidebar();
  return (
    <div
      className={`flex items-center border-b border-white/10 shrink-0 ${
        collapsed ? "justify-center px-2 py-5" : "gap-3 px-6 pt-7 pb-5"
      }`}
    >
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoUrl}
          alt={name}
          // White plate: logos with black text would vanish on a dark sidebar.
          className={`rounded bg-white object-contain ${collapsed ? "size-10 p-1" : "h-16 w-auto max-w-full px-2 py-1.5"}`}
        />
      ) : collapsed ? (
        <span
          className="flex h-9 w-9 items-center justify-center rounded-lg bg-white font-black text-sm text-brand"
        >
          {(name || "P").charAt(0).toUpperCase()}
        </span>
      ) : (
        <h2 className="font-black uppercase text-lg tracking-tight leading-none">{name || "Portal"}</h2>
      )}
    </div>
  );
}

export function SidebarLogoutButton() {
  const { collapsed } = useSidebar();
  return (
    <button
      title={collapsed ? "Log out" : undefined}
      className={`text-sm font-semibold text-white/80 hover:text-white transition ${
        collapsed ? "flex h-10 w-10 items-center justify-center rounded-lg mx-auto hover:bg-white/5" : "w-full text-left"
      }`}
    >
      {collapsed ? <IconLogout /> : "Log out"}
    </button>
  );
}