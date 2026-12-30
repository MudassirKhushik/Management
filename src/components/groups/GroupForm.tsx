"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { primaryButton, secondaryButton } from "@/src/components/portal/ui";
import type { Stay } from "@/src/lib/groups";
import { sendJson } from "@/src/lib/sendJson";

type Group = { id: string; name: string; departOn: string; returnOn: string; stays: Stay[] };

const label = "text-sm font-medium text-gray-700";
const input = "mt-1 block w-full border bg-white text-sm font-normal";

// Adds a group, or edits one together with its hotels.
export function GroupForm({ group }: { group?: Group }) {
  const router = useRouter();
  const [stays, setStays] = useState<Stay[]>(group?.stays ?? []);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(null);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    const body = { ...Object.fromEntries(new FormData(e.currentTarget)), stays };
    try {
      if (group) {
        await sendJson(`/api/groups/${group.id}`, "PUT", body);
        setMessage({ text: "Saved.", bad: false });
        router.refresh();
      } else {
        const { id } = await sendJson<{ id: string }>("/api/groups", "POST", body);
        router.push(`/portal/groups/${id}`);
      }
    } catch (err) {
      setMessage({ text: (err as Error).message, bad: true });
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!group || !confirm(`Delete ${group.name} and its passenger list? This cannot be undone.`)) return;
    try {
      await sendJson(`/api/groups/${group.id}`, "DELETE");
      router.push("/portal/groups");
      router.refresh();
    } catch (err) {
      setMessage({ text: (err as Error).message, bad: true });
    }
  }

  const change = (i: number, field: keyof Stay, value: string) => setStays((list) => list.map((s, n) => (n === i ? { ...s, [field]: value } : s)));

  return (
    <form onSubmit={save} className="space-y-4 p-5 pt-0">
      <div className="flex flex-wrap items-end gap-3">
        <label className={`${label} min-w-52 flex-1`}>Group name<input name="name" required maxLength={120} placeholder="e.g. February Umrah group" defaultValue={group?.name} className={input} /></label>
        <label className={`${label} w-44`}>Departure<input name="departOn" type="date" required defaultValue={group?.departOn} className={input} /></label>
        <label className={`${label} w-44`}>Return<input name="returnOn" type="date" required defaultValue={group?.returnOn} className={input} /></label>
        {!group && <button disabled={saving} className={primaryButton}>{saving ? "Saving..." : "Add group"}</button>}
      </div>
      {group && (
        <>
          {stays.map((s, i) => (
            <div key={i} className="flex flex-wrap items-end gap-3 rounded-lg bg-paper p-4">
              <label className={`${label} min-w-48 flex-1`}>Hotel {i + 1}<input required value={s.hotel} onChange={(e) => change(i, "hotel", e.target.value)} className={input} /></label>
              <label className={`${label} w-36`}>City<input value={s.city} onChange={(e) => change(i, "city", e.target.value)} className={input} /></label>
              <label className={`${label} w-40`}>Check-in<input type="date" required value={s.checkIn} onChange={(e) => change(i, "checkIn", e.target.value)} className={input} /></label>
              <label className={`${label} w-40`}>Check-out<input type="date" required value={s.checkOut} onChange={(e) => change(i, "checkOut", e.target.value)} className={input} /></label>
              <button type="button" onClick={() => setStays((list) => list.filter((_, n) => n !== i))} className="py-2.5 text-sm font-semibold text-red-700">Remove</button>
            </div>
          ))}
          <div className="flex flex-wrap gap-3">
            <button disabled={saving} className={primaryButton}>{saving ? "Saving..." : "Save"}</button>
            <button type="button" className={secondaryButton} onClick={() => setStays((list) => [...list, { hotel: "", city: "", checkIn: "", checkOut: "" }])}>Add a hotel</button>
            <button type="button" onClick={remove} className="px-2 text-sm font-semibold text-red-700">Delete group</button>
          </div>
        </>
      )}
      {message && <p role="status" className={`text-sm font-medium ${message.bad ? "text-red-700" : "text-emerald-700"}`}>{message.text}</p>}
    </form>
  );
}
