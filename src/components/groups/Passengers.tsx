"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { IconAction } from "@/src/components/portal/IconAction";
import { IconEdit, IconTrash } from "@/src/components/portal/NavIcons";
import { Panel } from "@/src/components/portal/Panel";
import { EmptyState, primaryButton, secondaryButton } from "@/src/components/portal/ui";
import { formatDateDDMMYYYY } from "@/src/lib/formatDate";
import { ROOM_SIZES, VISA_STATUSES } from "@/src/lib/groups";
import { sendJson } from "@/src/lib/sendJson";

export type PassengerRow = {
  id: string; name: string; age: number | null; passportNumber: string; passportExpiry: string; tooShort: boolean;
  visaStatus: string; roomNumber: number | null; roomType: string | null;
  roomExtra: number; // people more than the room type is for
};

export function Passengers({ groupId, passengers }: { groupId: string; passengers: PassengerRow[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<PassengerRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const url = `/api/groups/${groupId}/passengers`;

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    setSaving(true);
    setError("");
    try {
      await sendJson(editing ? `${url}/${editing.id}` : url, editing ? "PUT" : "POST", body);
      if (editing) setEditing(null);
      else {
        // The next person is often in the same room.
        form.reset();
        (form.elements.namedItem("roomNumber") as HTMLInputElement).value = String(body.roomNumber);
        (form.elements.namedItem("roomType") as HTMLSelectElement).value = String(body.roomType);
        (form.elements.namedItem("name") as HTMLInputElement).focus();
      }
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(p: PassengerRow) {
    if (!confirm(`Remove ${p.name} from this group?`)) return;
    try {
      await sendJson(`${url}/${p.id}`, "DELETE");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const label = "text-sm font-medium text-gray-700";
  const input = "mt-1 block w-full border bg-white text-sm font-normal";
  return (
    <Panel title="Passengers" note={<>A date in <span className="font-semibold text-red-700">red</span> means the passport ends less than 6 months after departure</>}>
      <form key={editing?.id ?? "new"} onSubmit={save} className="border-t border-ink/10 bg-paper/60 p-5">
        <div className="flex flex-wrap items-end gap-3">
          <label className={`${label} min-w-48 flex-1`}>{editing ? `Edit ${editing.name}` : "Name"}<input name="name" required maxLength={120} defaultValue={editing?.name} className={input} /></label>
          <label className={`${label} w-20`}>Age<input name="age" type="number" min="0" max="120" defaultValue={editing?.age ?? ""} className={input} /></label>
          <label className={`${label} w-36`}>Passport<input name="passportNumber" maxLength={30} defaultValue={editing?.passportNumber} className={input} /></label>
          <label className={`${label} w-40`}>Passport expiry<input name="passportExpiry" type="date" defaultValue={editing?.passportExpiry} className={input} /></label>
          <label className={`${label} w-32`}>Visa
            <select name="visaStatus" defaultValue={editing?.visaStatus} className={input}>{VISA_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
          </label>
          <label className={`${label} w-24`}>Room no.<input name="roomNumber" type="number" min="1" max="999" defaultValue={editing?.roomNumber ?? ""} className={input} /></label>
          <label className={`${label} w-28`}>Room type
            <select name="roomType" defaultValue={editing?.roomType ?? "Quad"} className={input}>{Object.keys(ROOM_SIZES).map((t) => <option key={t}>{t}</option>)}</select>
          </label>
          <button disabled={saving} className={primaryButton}>{saving ? "Saving..." : editing ? "Save" : "Add passenger"}</button>
          {editing && <button type="button" onClick={() => setEditing(null)} className={secondaryButton}>Cancel</button>}
        </div>
        {error && <p role="alert" className="mt-2 text-sm font-medium text-red-700">{error}</p>}
      </form>
      {passengers.length === 0 ? (
        <EmptyState>No passengers yet.</EmptyState>
      ) : (
        <div className="relative overflow-x-auto border-t border-ink/10">
          <table className="w-full min-w-[52rem] text-sm">
            <thead>
              <tr className="text-white [&>th]:bg-brand [&>th]:px-3 [&>th]:py-3 [&>th]:font-medium [&>th:first-child]:pl-5">
                <th>No.</th><th>Passenger</th><th>Age</th><th>Passport</th><th>Passport expiry</th><th>Visa</th><th>Room</th><th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {passengers.map((p, i) => (
                <tr key={p.id} className="border-t border-ink/10 [&>td]:px-3 [&>td]:py-2.5 [&>td:first-child]:pl-5">
                  <td className="text-gray-600">{i + 1}</td>
                  <td className="font-medium text-ink">{p.name}</td>
                  <td>{p.age}</td>
                  <td>{p.passportNumber}</td>
                  <td className={p.tooShort ? "font-semibold text-red-700" : ""}>{formatDateDDMMYYYY(p.passportExpiry)}</td>
                  <td>{p.visaStatus}</td>
                  <td>{p.roomNumber ? `Room ${p.roomNumber}, ${p.roomType}` : <span className="text-gray-600">None</span>}{p.roomExtra > 0 && <span className="block text-xs font-medium text-amber-800">{p.roomExtra} extra in this room</span>}</td>
                  <td>
                    <div className="-my-1 flex justify-end">
                      <IconAction label={`Edit ${p.name}`} onClick={() => setEditing(p)}><IconEdit /></IconAction>
                      <IconAction label={`Remove ${p.name}`} onClick={() => remove(p)}><IconTrash /></IconAction>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
