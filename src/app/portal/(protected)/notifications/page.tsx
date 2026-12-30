import { MarkSeen } from "@/src/components/notifications/Unread";
import { Panel } from "@/src/components/portal/Panel";
import { Badge, EmptyState, PageBody, PageHeader } from "@/src/components/portal/ui";
import { requireAgency } from "@/src/lib/requireAgency";
import { getNotifications } from "@/src/lib/notifications";

const when = (date: Date) =>
  date.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" });

export default async function NotificationsPage() {
  const agencyId = await requireAgency();
  const { notices, inquiries } = await getNotifications(agencyId);
  const unread = notices.filter((n) => n.reads.length === 0).length + inquiries.filter((i) => !i.readAt).length;
  const newest = Math.max(0, ...[...notices, ...inquiries].map((m) => m.createdAt.getTime()));

  return (
    <PageBody>
      <PageHeader title="Notifications" note={unread > 0 ? `${unread} new` : "You have seen everything"} />
      <MarkSeen seenUntil={newest ? new Date(newest).toISOString() : null} />

      <Panel title="Notices from MY Digital Solutions">
        {notices.length === 0 ? (
          <EmptyState>No notices.</EmptyState>
        ) : (
          <ul className="divide-y divide-ink/10 border-t border-ink/10">
            {notices.map((n) => (
              <li key={n.id} className="px-5 py-4">
                <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                  {n.title}
                  {n.reads.length === 0 && <Badge tone="info">New</Badge>}
                </p>
                <p className="mt-1 max-w-prose whitespace-pre-line text-gray-700">{n.message}</p>
                <p className="mt-1.5 text-sm text-gray-600">{when(n.createdAt)}</p>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Inquiries from your website" note={inquiries.length === 100 ? "The latest 100" : undefined}>
        {inquiries.length === 0 ? (
          <EmptyState>When a visitor asks about a package, it appears here.</EmptyState>
        ) : (
          <ul className="divide-y divide-ink/10 border-t border-ink/10">
            {inquiries.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div>
                  <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                    {i.package.title}
                    {!i.readAt && <Badge tone="info">New</Badge>}
                  </p>
                  <p className="mt-0.5 text-sm text-gray-600">
                    {i.peopleCount} {i.peopleCount === 1 ? "person" : "people"}, {when(i.createdAt)}
                  </p>
                  <p className="mt-0.5 text-sm text-gray-600">
                    Travel date: {i.travelDate ?? "as per package"}. Budget: {i.budget ?? "as per package"}.
                  </p>
                </div>
                <a href={`tel:${i.phone.replace(/[^\d+]/g, "")}`} className="font-semibold text-brand underline-offset-2 hover:underline">{i.phone}</a>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </PageBody>
  );
}
