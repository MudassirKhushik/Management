"use client";

import { useState } from "react";

export function MobileMenu({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="rounded-md border border-ink/20 px-4 py-2.5 font-semibold text-ink"
      >
        {open ? "Close" : "Menu"}
      </button>
      {open && (
        // Following any link closes the menu.
        <nav
          aria-label="Mobile"
          onClick={() => setOpen(false)}
          className="absolute inset-x-0 top-20 flex flex-col border-b border-ink/10 bg-white px-5 pb-5 shadow-lg"
        >
          {children}
        </nav>
      )}
    </div>
  );
}
