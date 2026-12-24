import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ArrivalsBoard } from "@/src/components/dashboard/ArrivalsBoard";
import { BOOKING_TYPES, IconTile, KindIcon } from "@/src/components/dashboard/bookingTypes";
import { NewBooking } from "@/src/components/dashboard/NewBooking";
import { Panel } from "@/src/components/dashboard/Panel";
import { ProfitFigure } from "@/src/components/dashboard/ProfitFigure";
import { SalesByType, SalesTrend } from "@/src/components/dashboard/SalesCharts";
import { IconBell } from "@/src/components/portal/NavIcons";
import { getArrivals, getDashboardSummary, UPCOMING_DAYS } from "@/src/lib/dashboard";
import { formatPKR } from "@/src/lib/formatMoney";
import { calendarDay } from "@/src/lib/pakistanTime";
import { toDay } from "@/src/lib/subscription";

type Summary = Awaited<ReturnType<typeof getDashboardSummary>>;

export default async function DashboardPage() {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) redirect("/portal/login");

  const today = calendarDay(0).toLocaleDateString("en-GB", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });
  const summary = getDashboardSummary(agencyId); // shared by the two sections below

  return (
    <>
      <div className="bg-ink px-4 pb-24 pt-7 text-white md:px-8">
        <div className="mx-auto max-w-7xl">
          <h1 className="text-2xl font-semibold tracking-tight">Start a new booking</h1>
          <p className="mb-5 mt-1 text-sm text-white/75">{today}</p>
          <NewBooking />
        </div>
      </div>

      <div className="mx-auto -mt-16 w-full max-w-7xl space-y-5 px-4 pb-8 md:px-8">
        <Suspense fallback={<Loading />}><Figures summary={summary} /></Suspense>
        <Suspense fallback={<Loading />}><Arrivals agencyId={agencyId} /></Suspense>
        <Suspense fallback={<Loading />}><Details summary={summary} /></Suspense>
      </div>
    </>
  );
}

async function Figures({ summary }: { summary: Promise<Summary> }) {
  const s = await summary;
  return (
    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4 xl:grid-cols-4">
      <Figure label="Sales this month" note={compareSales(s.sales, s.salesLastMonth)}>{formatPKR(s.sales)}</Figure>
      <Figure label="Profit this month"><ProfitFigure profit={s.profit} /></Figure>
      <Figure label="To collect from clients" note={`${s.unpaidBookings} unpaid ${s.unpaidBookings === 1 ? "booking" : "bookings"}`}>
        {formatPKR(s.receivable)}
      </Figure>
      <Figure label="To pay to vendors" note={`${s.vendorsToPay} ${s.vendorsToPay === 1 ? "vendor" : "vendors"} to pay`}>
        {formatPKR(s.payable)}
      </Figure>
    </dl>
  );
}

function compareSales(sales: number, before: number) {
  if (before <= 0) return "No sales in the same days last month";
  const change = Math.round(((sales - before) / before) * 100);
  if (change === 0) return "Same as these days last month";
  return `${Math.abs(change)}% ${change > 0 ? "more" : "less"} than the same days last month`;
}

async function Arrivals({ agencyId }: { agencyId: string }) {
  return (
    <ArrivalsBoard
      events={await getArrivals(agencyId)}
      today={toDay(calendarDay(0))}
      tomorrow={toDay(calendarDay(1))}
      upcomingDays={UPCOMING_DAYS}
    />
  );
}

async function Details({ summary }: { summary: Promise<Summary> }) {
  const s = await summary;
  const hidden = s.unpaidBookings - s.topDues.length;
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <SalesTrend months={s.salesByMonth} />
      <SalesByType sales={s.salesByKind} />

      <Panel title="Bookings this month">
        <ScrollList label="Bookings this month">
          {BOOKING_TYPES.map(({ kind, name, path }) => (
            <Row key={kind} href={`${path}/manage`} icon={<KindIcon kind={kind} tone="own" />} name={name} value={s.counts[kind]} />
          ))}
          <Row
            href="/portal/notifications"
            icon={<IconTile color="#4B5563"><IconBell /></IconTile>}
            name="Website inquiries"
            value={s.inquiries}
          />
        </ScrollList>
      </Panel>

      <Panel title="Largest unpaid bookings" note={hidden > 0 ? `Showing ${s.topDues.length} of ${s.unpaidBookings}` : undefined}>
        {s.topDues.length === 0 ? (
          <p className="border-t border-ink/10 px-5 py-14 text-center text-gray-600">Nothing to collect right now.</p>
        ) : (
          <ScrollList label="Largest unpaid bookings">
            {s.topDues.map((d) => (
              <Row
                key={d.id}
                href={d.href}
                icon={<KindIcon kind={d.kind} tone="brand" />}
                name={d.guestName}
                detail={d.voucherNumber}
                value={formatPKR(d.amount)}
              />
            ))}
          </ScrollList>
        )}
      </Panel>
    </div>
  );
}

function Figure({ label, note, children }: { label: string; note?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-ink/10 border-t-4 border-t-brand bg-white px-5 pb-4 pt-4 shadow-sm">
      <dt className="text-sm text-gray-600">{label}</dt>
      <dd className="mt-1.5 text-[1.75rem] font-semibold leading-tight tracking-tight tabular-nums text-ink">
        {children}
        {note && <span className="mt-2 block text-sm font-normal leading-snug tracking-normal text-gray-600">{note}</span>}
      </dd>
    </div>
  );
}

function ScrollList({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <ul tabIndex={0} aria-label={label} className="max-h-78 divide-y divide-ink/10 overflow-y-auto border-t border-ink/10">
      {children}
    </ul>
  );
}

type RowProps = {
  href: string;
  icon: React.ReactNode;
  name: string;
  detail?: string | null;
  value: React.ReactNode;
};

function Row({ href, icon, name, detail, value }: RowProps) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 px-5 py-2.5 hover:bg-paper">
        {icon}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-ink">{name}</span>
          {detail && <span className="block text-xs text-gray-600">{detail}</span>}
        </span>
        <span className="shrink-0 text-sm font-semibold tabular-nums text-ink">{value}</span>
      </Link>
    </li>
  );
}

function Loading() {
  return <div role="status" aria-label="Loading" className="h-40 animate-pulse rounded-xl bg-white shadow-xs" />;
}
