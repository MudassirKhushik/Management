"use client";

import { useState } from "react";
import Link from "next/link";
import { IconFlight, IconHotel, IconTransport } from "@/src/components/portal/NavIcons";
import type { ArrivalEvent } from "@/src/lib/dashboard";

const ICONS = { hotel: IconHotel, transport: IconTransport, flight: IconFlight };

function formatDay(date: string) {
  return new Date(date).toLocaleDateString("en-GB", {
    weekday: "short", day: "2-digit", month: "short", timeZone: "UTC",
  });
}

type Props = { events: ArrivalEvent[]; today: string; tomorrow: string; upcomingDays: number };

export function ArrivalsPanel({ events, today, tomorrow, upcomingDays }: Props) {
  const [tab, setTab] = useState("Today");
  const [search, setSearch] = useState("");

  const tabs: Record<string, ArrivalEvent[]> = {
    Today: events.filter((e) => e.date === today),
    Tomorrow: events.filter((e) => e.date === tomorrow),
    [`Next ${upcomingDays} days`]: events.filter((e) => e.date > tomorrow),
  };
  const query = search.trim().toLowerCase();
  const visible = tabs[tab].filter((e) => `${e.guestName} ${e.detail}`.toLowerCase().includes(query));

  return (
    <section className="rounded-xl border border-black/5 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/5 p-4">
        <h2 className="font-bold text-[#121212]">Arrivals and departures</h2>
        <input
          type="search"
          aria-label="Search arrivals and departures"
          placeholder="Guest, hotel or route"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full border text-sm sm:w-56"
        />
      </div>
      <div className="flex flex-wrap gap-1 px-4 pt-3">
        {Object.entries(tabs).map(([name, items]) => (
          <button
            key={name}
            type="button"
            aria-pressed={tab === name}
            onClick={() => setTab(name)}
            className={`rounded-lg px-3 py-2 text-sm font-semibold ${
              tab === name ? "bg-[#121212] text-white" : "text-gray-600 hover:bg-black/5"
            }`}
          >
            {name} ({items.length})
          </button>
        ))}
      </div>
      {visible.length === 0 ? (
        <p className="p-8 text-center text-sm text-gray-600">
          {query ? "Nothing matches your search." : "Nothing scheduled."}
        </p>
      ) : (
        <ul className="max-h-96 overflow-y-auto p-2">
          {visible.map((e) => {
            const Icon = ICONS[e.type];
            return (
              <li key={e.id}>
                <Link href={e.href} className="flex items-center gap-3 rounded-lg p-2.5 hover:bg-black/[0.03]">
                  <span className="shrink-0 text-gray-500"><Icon /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-[#121212]">{e.guestName}</span>
                    <span className="block truncate text-sm text-gray-600">{e.label}: {e.detail}</span>
                  </span>
                  <span className="shrink-0 text-right text-sm text-gray-600">
                    {formatDay(e.date)}
                    {e.time && <span className="block">{e.time}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
