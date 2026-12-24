import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ArrivalsPanel } from "@/src/components/dashboard/ArrivalsPanel";
import { ProfitCard } from "@/src/components/dashboard/ProfitCard";
import {
  IconBell, IconFlight, IconHotel, IconPackage, IconTransport, IconVisa,
} from "@/src/components/portal/NavIcons";
import { getArrivals, getDashboardSummary, UPCOMING_DAYS } from "@/src/lib/dashboard";
import { formatPKR } from "@/src/lib/formatMoney";
import { calendarDay } from "@/src/lib/pakistanTime";
import { toDay } from "@/src/lib/subscription";

const BOOKING_TYPES = [
  { kind: "package", name: "Package", path: "/portal/travelers", Icon: IconPackage },
  { kind: "hotel", name: "Hotel", path: "/portal/hotel-bookings", Icon: IconHotel },
  { kind: "transport", name: "Transport", path: "/portal/transport-bookings", Icon: IconTransport },
  { kind: "flight", name: "Flight", path: "/portal/flight-bookings", Icon: IconFlight },
  { kind: "visa", name: "Visa", path: "/portal/visa-bookings", Icon: IconVisa },
] as const;

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.agencyId) redirect("/portal/login");

  const today = calendarDay(0).toLocaleDateString("en-GB", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-8">
      <div>
        <h1 className="text-2xl font-bold text-[#121212]">Dashboard</h1>
        <p className="text-sm text-gray-600">{today}</p>
      </div>

      <section aria-labelledby="new-booking">
        <h2 id="new-booking" className="mb-2 font-bold text-[#121212]">New booking</h2>
        <div className="flex flex-wrap gap-2">
          {BOOKING_TYPES.map(({ kind, name, path, Icon }) => (
            <Link
              key={kind}
              href={`${path}/add`}
              className="flex items-center gap-2 rounded-lg border border-black/10 bg-white px-4 py-2.5 text-sm font-semibold text-[#121212] hover:border-[var(--agency-color)]"
            >
              <Icon /> {name}
            </Link>
          ))}
        </div>
      </section>

      <Suspense fallback={<Loading />}>
        <Summary agencyId={session.user.agencyId} />
      </Suspense>
      <Suspense fallback={<Loading />}>
        <Arrivals agencyId={session.user.agencyId} />
      </Suspense>
    </div>
  );
}

async function Summary({ agencyId }: { agencyId: string }) {
  const s = await getDashboardSummary(agencyId);
  return (
    <>
      <section aria-label="Money" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MoneyCard label="Sales this month" amount={s.sales} />
        <ProfitCard profit={s.profit} />
        <MoneyCard label="To collect from clients" amount={s.receivable} />
        <MoneyCard label="To pay to vendors" amount={s.payable} href="/portal/vendors/manage" />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-black/5 bg-white p-4 shadow-sm">
          <h2 className="mb-2 font-bold text-[#121212]">Bookings this month</h2>
          <ul>
            {BOOKING_TYPES.map(({ kind, name, path, Icon }) => (
              <CountRow key={kind} href={`${path}/manage`} icon={<Icon />} name={name} count={s.counts[kind]} />
            ))}
            <CountRow href="/portal/notifications" icon={<IconBell />} name="Website inquiries" count={s.inquiries} />
          </ul>
        </section>

        <section className="rounded-xl border border-black/5 bg-white p-4 shadow-sm">
          <h2 className="mb-2 font-bold text-[#121212]">Largest unpaid bookings</h2>
          {s.topDues.length === 0 ? (
            <p className="py-6 text-sm text-gray-600">Nothing to collect right now.</p>
          ) : (
            <ul>
              {s.topDues.map((d) => (
                <li key={d.id}>
                  <Link href={d.href} className="flex items-center gap-3 rounded-lg px-2 py-2.5 text-sm hover:bg-black/[0.03]">
                    <span className="w-16 shrink-0 text-gray-600">{d.voucherNumber}</span>
                    <span className="min-w-0 flex-1 truncate font-semibold text-[#121212]">{d.guestName}</span>
                    <span className="shrink-0 font-semibold tabular-nums">{formatPKR(d.amount)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {s.unpaidBookings > s.topDues.length && (
            <p className="px-2 pt-2 text-sm text-gray-600">
              Showing {s.topDues.length} of {s.unpaidBookings} unpaid bookings.
            </p>
          )}
        </section>
      </div>
    </>
  );
}

async function Arrivals({ agencyId }: { agencyId: string }) {
  return (
    <ArrivalsPanel
      events={await getArrivals(agencyId)}
      today={toDay(calendarDay(0))}
      tomorrow={toDay(calendarDay(1))}
      upcomingDays={UPCOMING_DAYS}
    />
  );
}

function MoneyCard({ label, amount, href }: { label: string; amount: number; href?: string }) {
  const card = (
    <div className="h-full rounded-xl border border-black/5 bg-white p-4 shadow-sm">
      <p className="text-sm text-gray-600">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-[#121212]">{formatPKR(amount)}</p>
    </div>
  );
  return href ? <Link href={href}>{card}</Link> : card;
}

function CountRow({ href, icon, name, count }: { href: string; icon: React.ReactNode; name: string; count: number }) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 rounded-lg px-2 py-2.5 text-sm hover:bg-black/[0.03]">
        <span className="text-gray-500">{icon}</span>
        <span className="flex-1 text-[#121212]">{name}</span>
        <span className="font-semibold tabular-nums">{count}</span>
      </Link>
    </li>
  );
}

function Loading() {
  return <div role="status" aria-label="Loading" className="h-40 animate-pulse rounded-xl bg-black/5" />;
}
