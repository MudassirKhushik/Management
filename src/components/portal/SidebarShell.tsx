"use client";

import { useCallback, useEffect, useState } from "react";
import { brandColors } from "@/src/lib/brandColors";
import { SidebarContext } from "./SidebarContext";

export default function SidebarShell({
  defaultCollapsed,
  primaryColor,
  sidebar,
  children,
}: {
  defaultCollapsed: boolean;
  primaryColor: string;
  sidebar: React.ReactNode;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  // Below the md breakpoint the sidebar is a drawer, always at full width.
  const [drawerOpen, setDrawerOpen] = useState(false);

  const toggle = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      // A cookie, not localStorage — the server layout reads it and renders
      // the correct width on first paint, so there's no expand-then-snap
      // flash on every navigation.
      document.cookie = `sidebar-collapsed=${next ? "1" : "0"}; path=/; max-age=31536000; samesite=lax`;
      return next;
    });
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        toggle();
      }
      if (e.key === "Escape") setDrawerOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggle]);

  return (
    <SidebarContext.Provider value={{ collapsed: collapsed && !drawerOpen }}>
      <div className="flex min-h-screen" style={brandColors(primaryColor)}>
        {drawerOpen && (
          <div aria-hidden className="fixed inset-0 z-40 bg-black/50 md:hidden" onClick={() => setDrawerOpen(false)} />
        )}
        <aside
          id="portal-sidebar"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a")) setDrawerOpen(false);
          }}
          className={`print:hidden fixed inset-y-0 left-0 z-50 h-dvh w-64 shrink-0 bg-ink text-white flex flex-col transition-[width,translate] duration-200 ease-out md:visible md:sticky md:top-0 md:z-auto md:h-screen md:translate-x-0 ${
            drawerOpen ? "" : "invisible -translate-x-full"
          } ${collapsed ? "md:w-16" : "md:w-64"}`}
        >
          {sidebar}
        </aside>

        {/* Edge handle — straddles the sidebar border and slides with it. */}
        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          title={`${collapsed ? "Expand" : "Collapse"} sidebar (Ctrl+B)`}
          className="fixed top-24 z-50 hidden md:flex print:hidden h-9 w-6 items-center justify-center rounded-r-lg border border-l-0 border-black/10 bg-white text-gray-500 shadow-sm transition-[left] duration-200 ease-out hover:text-[#121212] hover:shadow-md"
          style={{ left: collapsed ? "4rem" : "16rem" }}
        >
          <svg
            width="14" height="14" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
            className={`transition-transform duration-200 ${collapsed ? "" : "rotate-180"}`}
          >
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>

        {/* min-w-0 is load-bearing: without it a wide manage table forces the
            flex item past the viewport and squeezes the sidebar instead of
            scrolling itself. */}
        <main className="flex-1 min-w-0 bg-paper print:bg-white flex flex-col min-h-screen">
          <div className="sticky top-0 z-30 bg-ink p-2 md:hidden print:hidden">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-expanded={drawerOpen}
              aria-controls="portal-sidebar"
              className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-white"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
              Menu
            </button>
          </div>
          {children}
        </main>
      </div>
    </SidebarContext.Provider>
  );
}