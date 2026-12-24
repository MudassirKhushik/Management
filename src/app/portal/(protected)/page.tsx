import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ArrivalsBoard } from "@/src/components/dashboard/ArrivalsBoard";
import { BOOKING_TYPES, IconTile, KindIcon } from "@/src/components/dashboard/bookingTypes";
import { NewBooking } from "@/src/components/dashboard/NewBooking";
import { ProfitFigure } from "@/src/components/dashboard/ProfitFigure";
import { SalesByType, SalesTrend } from "@/src/components/dashboard/SalesCharts";
import { IconBell } from "@/src/components/portal/NavIcons";
import { getArrivals, getDashboardSummary, UPCOMING_DAYS, type Due } from "@/src/lib/dashboard";
import { formatPKR } from "@/src/lib/formatMoney";
import { calendarDay } from "@/src/lib/pakistanTime";
import { toDay } from "@/src/lib/subscription";

export default async function DashboardPage() {
  const session = await auth();
  const agencyId = session?.user?.agencyId;
  if (!agencyId) redirect("/portal/login");

  const today = calendarDay(0).toLocaleDateString("en-GB", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 md:p-8">
      <h1 className="font-display text-4xl font-bold text-brand-deep">{today}</h1>
      <NewBooking />
      <Suspense fallback={<Loading />}>
        <Arrivals agencyId={agencyId} />
      </Suspense>
      <Suspense fallback={<Loading />}>
        <Summary agencyId={agencyId} />
      </Suspense>
    </div>
  );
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

async function Summary({ agencyId }: { agencyId: string }) {
  const s = await getDashboardSummary(agencyId);
  return (
    <>
      <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-lg bg-brand-tint sm:grid-cols-2 xl:grid-cols-4">
        <Figure label="Sales this month">{formatPKR(s.sales)}</Figure>
        <Figure label="Profit this month"><ProfitFigure profit={s.profit} /></Figure>
        <Figure label="To collect from clients">{formatPKR(s.receivable)}</Figure>
        <Figure label="To pay to vendors">{formatPKR(s.payable)}</Figure>
      </dl>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <SalesByType sales={s.salesByKind} />
        <SalesTrend months={s.salesByMonth} />
        <ListPanel title="Bookings this month">
          {BOOKING_TYPES.map(({ kind, name, path }) => (
            <Row key={kind} href={`${path}/manage`} icon={<KindIcon kind={kind} tone="own" />} name={name} value={s.counts[kind]} />
          ))}
          <Row
            href="/portal/notifications"
            icon={<IconTile color="#4B5563"><IconBell /></IconTile>}
            name="Website inquiries"
            value={s.inquiries}
          />
        </ListPanel>
        <UnpaidBookings dues={s.topDues} total={s.unpaidBookings} />
      </div>
    </>
  );
}

function UnpaidBookings({ dues, total }: { dues: Due[]; total: number }) {
  return (
    <ListPanel
      title="Largest unpaid bookings"
      note={total > dues.length ? `Showing ${dues.length} of ${total} unpaid bookings.` : undefined}
    >
      {dues.length === 0 && <li className="px-5 py-6 text-gray-600">Nothing to collect right now.</li>}
      {dues.map((d) => (
        <Row
          key={d.id}
          href={d.href}
          icon={<KindIcon kind={d.kind} tone="brand" />}
          name={d.guestName}
          detail={d.voucherNumber}
          value={formatPKR(d.amount)}
        />
      ))}
    </ListPanel>
  );
}

function Figure({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="bg-white px-5 py-4">
      <dt className="text-sm text-gray-600">{label}</dt>
      <dd className="mt-1 font-display text-3xl font-bold tabular-nums text-brand">{children}</dd>
    </div>
  );
}

function ListPanel({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg bg-white pb-2">
      <h2 className="px-5 pb-2 pt-5 text-lg font-bold text-ink">{title}</h2>
      <ul tabIndex={0} aria-label={title} className="max-h-72 divide-y divide-ink/10 overflow-y-auto">{children}</ul>
      {note && <p className="px-5 py-2 text-sm text-gray-600">{note}</p>}
    </section>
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
      <Link href={href} className="flex items-center gap-3 px-5 py-2.5 hover:bg-brand-wash">
        {icon}
        <span className="min-w-0 flex-1 truncate text-ink">
          {name}
          {detail && <span className="ml-2 text-sm text-gray-600">{detail}</span>}
        </span>
        <span className="shrink-0 font-semibold tabular-nums text-ink">{value}</span>
      </Link>
    </li>
  );
}

function Loading() {
  return <div role="status" aria-label="Loading" className="h-56 animate-pulse rounded-lg bg-brand-tint" />;
}
