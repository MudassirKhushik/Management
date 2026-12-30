// src/components/portal/PortalHeader.tsx
"use client";

import { usePathname } from "next/navigation";
import { useAgencyTheme } from "@/src/hooks/useAgencyTheme";

function formatSegment(seg: string) {
  return seg.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

const NAMES: Record<string, string> = { travelers: "Packages", packages: "Website Packages", "profit-loss": "Profit and Loss", groups: "Umrah Groups", cancelled: "Cancelled Bookings" };

export function PortalHeader({ children }: { children?: React.ReactNode }) {
  const pathname = usePathname() || "/portal";
  const { agencyName } = useAgencyTheme();

  const segments = pathname.split("/").filter(Boolean).slice(1); // drop leading "portal"
  // Record ids mean nothing to a reader, so they are left out.
  const parts = ["Dashboard", ...segments.filter((s) => s.length < 20).map((s) => NAMES[s] ?? formatSegment(s))];

  return (
    <header className="print:hidden flex items-center justify-between px-4 py-3 bg-white md:px-8 border-b border-black/5">
      <nav className="text-sm text-gray-500 flex items-center gap-1.5 flex-wrap">
        {parts.map((p, i) => (
          <span key={i} className="flex items-center gap-1.5">
            {i > 0 && <span className="text-gray-300">›</span>}
            <span className={i === parts.length - 1 ? "font-semibold text-[#121212]" : ""}>{p}</span>
          </span>
        ))}
      </nav>
      <div className="flex shrink-0 items-center gap-4">
        {children}
        {agencyName && (
          <div className="flex items-center gap-2.5 text-sm font-semibold text-ink">
            <span aria-hidden className="flex size-8 items-center justify-center rounded-full bg-brand text-white">
              {agencyName.charAt(0).toUpperCase()}
            </span>
            <span className="hidden sm:block">{agencyName}</span>
          </div>
        )}
      </div>
    </header>
  );
}