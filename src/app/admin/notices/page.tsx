import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { DeleteNotice, NoticeForm } from "@/src/components/admin/NoticeForm";
import { prisma } from "@/src/lib/prisma";

export default async function NoticesPage() {
  const session = await auth();
  if (!session?.user?.isSuperAdmin) redirect("/portal/login");

  const [agencies, notices] = await Promise.all([
    prisma.agency.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.notice.findMany({
      include: { agency: { select: { name: true } }, _count: { select: { reads: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Notices</h1>
        <p className="mt-1 text-sm text-gray-600">Agencies see these on their Notifications page.</p>
      </div>
      <NoticeForm agencies={agencies} />
      <section className="rounded-xl border border-ink/10 bg-white shadow-xs">
        <h2 className="px-5 py-4 text-base font-semibold text-ink">Sent</h2>
        {notices.length === 0 ? (
          <p className="border-t border-ink/10 px-5 py-10 text-center text-gray-600">No notices sent yet.</p>
        ) : (
          <ul className="divide-y divide-ink/10 border-t border-ink/10">
            {notices.map((n) => (
              <li key={n.id} className="flex items-start justify-between gap-4 px-5 py-4">
                <div className="min-w-0">
                  <p className="font-semibold text-ink">{n.title}</p>
                  <p className="mt-0.5 max-w-prose whitespace-pre-line text-sm text-gray-700">{n.message}</p>
                  <p className="mt-1.5 text-sm text-gray-600">
                    {n.agency ? n.agency.name : "All agencies"}, {n.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" })}, read by {n._count.reads}
                  </p>
                </div>
                <DeleteNotice id={n.id} title={n.title} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
