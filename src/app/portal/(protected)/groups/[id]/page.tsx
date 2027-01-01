import Link from "next/link";
import { notFound } from "next/navigation";
import { GroupForm } from "@/src/components/groups/GroupForm";
import { Passengers } from "@/src/components/groups/Passengers";
import { Panel } from "@/src/components/portal/Panel";
import { Badge, PageBody, PageHeader, primaryButton, secondaryButton } from "@/src/components/portal/ui";
import { passportTooShort, roomsOf, type Stay } from "@/src/lib/groups";
import { prisma } from "@/src/lib/prisma";
import { shortDate } from "@/src/lib/reportDates";
import { requireAgency } from "@/src/lib/requireAgency";
import { toDay } from "@/src/lib/subscription";

export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const agencyId = await requireAgency();
  const { id } = await params;
  const group = await prisma.umrahGroup.findFirst({ where: { id, agencyId }, include: { passengers: { orderBy: { createdAt: "asc" } } } });
  if (!group) notFound();

  const stays = group.stays as unknown as Stay[];
  const rooms = roomsOf(group.passengers);
  const [departOn, returnOn] = [toDay(group.departOn), toDay(group.returnOn)];
  const pdf = `/api/groups/${id}/pdf`;
  const lists = stays.length > 0 ? stays.map((s, i) => ({ name: `Rooming list, ${s.hotel}`, href: `${pdf}?type=rooming&stay=${i}` })) : [{ name: "Rooming list", href: `${pdf}?type=rooming` }];

  return (
    <PageBody>
      <PageHeader title={group.name} note={`${shortDate(departOn)} to ${shortDate(returnOn)}. ${group.passengers.length} passengers, ${rooms.length} rooms.`}>
        <Link href="/portal/groups" className={secondaryButton}>All groups</Link>
        <a href={pdf} target="_blank" rel="noopener noreferrer" className={primaryButton}>Passenger list</a>
        {lists.map((l) => <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className={primaryButton}>{l.name}</a>)}
      </PageHeader>
      <Passengers
        groupId={id}
        passengers={group.passengers.map((p) => ({
          id: p.id, name: p.name, age: p.age, passportNumber: p.passportNumber, visaStatus: p.visaStatus,
          roomNumber: p.roomNumber, roomType: p.roomType,
          roomExtra: rooms.find((r) => r.number === p.roomNumber)?.extra ?? 0,
          passportExpiry: p.passportExpiry ? toDay(p.passportExpiry) : "",
          tooShort: passportTooShort(p.passportExpiry, group.departOn),
        }))}
      />
      {rooms.length > 0 && (
        <Panel title="Rooms">
          <ul className="grid gap-3 border-t border-ink/10 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {rooms.map((r) => (
              <li key={r.number} className="rounded-lg bg-paper p-4 text-sm">
                <p className="flex justify-between font-semibold text-ink">
                  Room {r.number}, {r.type}
                  {r.extra > 0 ? <Badge tone="warn">{r.guests.length} people, {r.extra} extra</Badge> : <span className="font-normal text-gray-600">{r.guests.length} of {r.size}</span>}
                </p>
                <p className="mt-1 text-gray-700">{r.guests.map((g) => g.name).join(", ")}</p>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <Panel title="Dates and hotels" note="Each hotel gets its own rooming list"><GroupForm key={JSON.stringify(stays)} group={{ id, name: group.name, departOn, returnOn, stays }} /></Panel>
    </PageBody>
  );
}
