"use client";

import { useState } from "react";
import Link from "next/link";
import type { ArrivalEvent } from "@/src/lib/dashboard";
import { KindIcon } from "./bookingTypes";

function formatDay(date: string) {
  return new Date(date).toLocaleDateString("en-GB", {
    weekday: "short", day: "2-digit", month: "short", timeZone: "UTC",
  });
}

type Props = { events: ArrivalEvent[]; today: string; tomorrow: string; upcomingDays: number };

// Styled like an airport departures board.
export function ArrivalsBoard({ events, today, tomorrow, upcomingDays }: Props) {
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
    <section aria-labelledby="arrivals" className="overflow-hidden rounded-lg bg-brand text-white">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 pt-5">
        <h2 id="arrivals" className="font-display text-3xl font-bold">Arrivals and departures</h2>
        <input
          type="search"
          aria-label="Search arrivals and departures"
          placeholder="Guest, hotel or route"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full border bg-white text-sm text-ink placeholder:text-gray-500 sm:ml-auto sm:w-60"
        />
      </div>
      <div className="mt-3 flex flex-wrap gap-x-6 border-b border-white/30 px-5">
        {Object.entries(tabs).map(([name, items]) => (
          <button
            key={name}
            type="button"
            aria-pressed={tab === name}
            onClick={() => setTab(name)}
            className={`-mb-px border-b-2 py-3 text-sm font-semibold ${
              tab === name ? "border-white text-white" : "border-transparent text-white/90 hover:border-white/50"
            }`}
          >
            {name} ({items.length})
          </button>
        ))}
      </div>
      {visible.length === 0 ? (
        <p className="px-5 py-12 text-center text-white/95">
          {query ? "Nothing matches your search." : "Nothing scheduled."}
        </p>
      ) : (
        <ul className="max-h-80 divide-y divide-white/20 overflow-y-auto">
          {visible.map((e) => (
            <li key={e.id}>
              <Link
                href={e.href}
                className="grid grid-cols-[2rem_1fr_auto] items-center gap-x-4 px-5 py-3 hover:bg-black/15 focus-visible:bg-black/15 focus-visible:outline-none md:grid-cols-[2rem_6rem_minmax(0,1fr)_minmax(0,1.6fr)_9rem]"
              >
                <KindIcon kind={e.type} tone="light" />
                <span className="hidden text-sm font-semibold md:block">{e.label}</span>
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{e.guestName}</span>
                  <span className="block truncate text-sm text-white/95 md:hidden">{e.label}: {e.detail}</span>
                </span>
                <span className="hidden truncate text-sm text-white/95 md:block">{e.detail}</span>
                <span className="text-right text-sm tabular-nums text-white/95">
                  {formatDay(e.date)}
                  {e.time && <span className="ml-2 font-semibold text-white">{e.time}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
