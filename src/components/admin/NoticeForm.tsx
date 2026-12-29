"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/src/lib/sendJson";

export function NoticeForm({ agencies }: { agencies: { id: string; name: string }[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ text: string; bad: boolean } | null>(null);

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    if (data.target === "all" && !confirm(`Send this notice to all ${agencies.length} agencies?`)) return;

    setBusy(true);
    setResult(null);
    try {
      await sendJson("/api/admin/notices", "POST", data);
      form.reset();
      setResult({ text: "Notice sent.", bad: false });
      router.refresh();
    } catch (err) {
      setResult({ text: (err as Error).message, bad: true });
    } finally {
      setBusy(false);
    }
  }

  const label = "block text-sm font-medium text-gray-700";
  const input = "mt-1 w-full border bg-white text-sm font-normal";
  return (
    <form onSubmit={send} className="space-y-4 rounded-xl border border-ink/10 bg-white p-5 shadow-xs">
      <label className={label}>Send to
        <select name="target" required defaultValue="" className={input}>
          <option value="" disabled>Choose</option>
          <option value="all">All agencies</option>
          {agencies.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </label>
      <label className={label}>Title<input name="title" required maxLength={120} className={input} /></label>
      <label className={label}>Message<textarea name="message" required maxLength={2000} rows={5} className={input} /></label>
      <button disabled={busy} className="rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
        {busy ? "Sending..." : "Send notice"}
      </button>
      {result && <p role="status" className={`text-sm font-medium ${result.bad ? "text-red-700" : "text-emerald-700"}`}>{result.text}</p>}
    </form>
  );
}

export function DeleteNotice({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  async function remove() {
    if (!confirm(`Delete "${title}"? Agencies will no longer see it.`)) return;
    try {
      await sendJson(`/api/admin/notices/${id}`, "DELETE");
      router.refresh();
    } catch (err) {
      alert((err as Error).message);
    }
  }
  return <button type="button" onClick={remove} className="text-sm font-medium text-red-700 hover:underline">Delete</button>;
}
