"use client";

import { useState } from "react";
import Link from "next/link";
import { secondaryButton } from "@/src/components/portal/ui";
import { scheduleMessage, whatsAppUrl } from "@/src/lib/clientMessages";
import type { ArrivalEvent } from "@/src/lib/dashboard";
import { KindIcon } from "./bookingTypes";
import { Panel } from "@/src/components/portal/Panel";

const COLUMNS = "md:grid-cols-[11rem_minmax(0,1fr)_minmax(0,1.5fr)_8rem]";

function formatDay(date: string) {
  return new Date(date).toLocaleDateString("en-GB", {
    weekday: "short", day: "numeric", month: "short", timeZone: "UTC",
  });
}

type Props = { events: ArrivalEvent[]; today: string; tomorrow: string; upcomingDays: number };

export function ArrivalsBoard({ events, today, tomorrow, upcomingDays }: Props) {
  const [tab, setTab] = useState("Today");
  const [search, setSearch] = useState("");

  const LATER = `Next ${upcomingDays} days`;
  const tabs: Record<string, ArrivalEvent[]> = {
    Today: events.filter((e) => e.date === today),
    Tomorrow: events.filter((e) => e.date === tomorrow),
    [LATER]: events.filter((e) => e.date > tomorrow),
  };
  const query = search.trim().toLowerCase();
  const visible = tabs[tab].filter((e) => `${e.guestName} ${e.detail}`.toLowerCase().includes(query));

  const controls = (
    <div className="flex w-full flex-wrap items-center gap-3 lg:w-auto">
      <div className="flex w-full justify-between rounded-lg bg-ink/5 p-1 sm:w-auto">
        {Object.entries(tabs).map(([name, items]) => (
          <button
            key={name}
            type="button"
            aria-pressed={tab === name}
            onClick={() => setTab(name)}
            className={`flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-1.5 text-[0.8125rem] font-medium sm:gap-1.5 sm:px-3 sm:text-sm ${
              tab === name ? "bg-white text-ink shadow-xs" : "text-gray-600 hover:text-ink"
            }`}
          >
            {name}
            <span className={`rounded-full px-1.5 text-xs tabular-nums ${tab === name ? "bg-brand text-white" : "bg-ink/10"}`}>
              {items.length}
            </span>
          </button>
        ))}
      </div>
      <input
        type="search"
        aria-label="Search arrivals and departures"
        placeholder="Guest, hotel or route"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full border text-sm sm:w-56"
      />
    </div>
  );

  return (
    <Panel title="Arrivals and departures" note="Check-ins, check-outs, pickups and flights" aside={controls}>
      {visible.length === 0 ? (
        <p className="border-t border-ink/10 px-5 py-14 text-center text-gray-600">
          {query ? "Nothing matches your search." : "Nothing scheduled."}
        </p>
      ) : (
        <>
          <div aria-hidden className={`hidden gap-x-4 border-y border-ink/10 bg-paper px-5 py-2.5 text-sm text-gray-600 md:grid ${COLUMNS}`}>
            <span>Event</span><span>Guest</span><span>Details</span><span className="text-right">When</span>
          </div>
          <ul className="max-h-80 divide-y divide-ink/10 overflow-y-auto border-t border-ink/10 md:border-t-0">
            {visible.map((e) => (
              <li key={e.id}>
                <Link
                  href={e.href}
                  className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-5 py-3 hover:bg-paper ${COLUMNS}`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <KindIcon kind={e.type} tone="brand" />
                    <span className="hidden text-sm text-ink md:block">{e.label}</span>
                    <span className="min-w-0 md:hidden">
                      <span className="block truncate font-medium text-ink">{e.guestName}</span>
                      <span className="block truncate text-sm text-gray-600">{e.label}: {e.detail}</span>
                    </span>
                  </span>
                  <span className="hidden truncate font-medium text-ink md:block">{e.guestName}</span>
                  <span className="hidden truncate text-sm text-gray-600 md:block">{e.detail}</span>
                  <span className="text-right text-sm text-gray-600">
                    {e.time && <span className="block font-semibold tabular-nums text-ink">{e.time}</span>}
                    {formatDay(e.date)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {tab !== LATER && !query && (
            <div className="border-t border-ink/10 px-5 py-3">
              <a
                href={whatsAppUrl("", scheduleMessage(`${tab}, ${formatDay(tab === "Today" ? today : tomorrow)}`, visible))}
                target="_blank"
                rel="noopener noreferrer"
                className={secondaryButton}
              >
                Send this list on WhatsApp
              </a>
            </div>
          )}
        </>
      )}
    </Panel>
  );
}
