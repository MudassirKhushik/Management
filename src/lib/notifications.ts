// src/lib/notifications.ts
import { prisma } from "@/src/lib/prisma";

// Notices for this agency, or for everyone since the agency joined.
async function noticesFor(agencyId: string) {
  const agency = await prisma.agency.findUniqueOrThrow({ where: { id: agencyId }, select: { createdAt: true } });
  return { OR: [{ agencyId }, { agencyId: null, createdAt: { gte: agency.createdAt } }] };
}

export async function countUnread(agencyId: string): Promise<number> {
  const [inquiries, notices] = await Promise.all([
    prisma.inquiry.count({ where: { agencyId, readAt: null } }),
    prisma.notice.count({ where: { ...(await noticesFor(agencyId)), reads: { none: { agencyId } } } }),
  ]);
  return inquiries + notices;
}

export async function getNotifications(agencyId: string) {
  const [notices, inquiries] = await Promise.all([
    prisma.notice.findMany({
      where: await noticesFor(agencyId),
      include: { reads: { where: { agencyId } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.inquiry.findMany({
      where: { agencyId },
      include: { package: { select: { title: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);
  return { notices, inquiries };
}

// Only what the agency could already see: messages up to `until`.
export async function markRead(agencyId: string, until: Date) {
  const unread = await prisma.notice.findMany({
    where: { ...(await noticesFor(agencyId)), createdAt: { lte: until }, reads: { none: { agencyId } } },
    select: { id: true },
  });
  await prisma.$transaction([
    prisma.inquiry.updateMany({ where: { agencyId, readAt: null, createdAt: { lte: until } }, data: { readAt: new Date() } }),
    prisma.noticeRead.createMany({ data: unread.map(({ id }) => ({ noticeId: id, agencyId })), skipDuplicates: true }),
  ]);
}
