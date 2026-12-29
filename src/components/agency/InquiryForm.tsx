"use client";

import { useState } from "react";
import { sendJson } from "@/src/lib/sendJson";

export function InquiryForm({ packageId }: { packageId: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const answers = Object.fromEntries(new FormData(e.currentTarget));
    setState("sending");
    setError("");
    try {
      await sendJson("/api/inquiries", "POST", { packageId, ...answers });
      setState("sent");
    } catch (err) {
      setError((err as Error).message);
      setState("idle");
    }
  }

  if (state === "sent") {
    return <p role="status" className="mt-6 rounded-md bg-white p-5 font-medium text-ink">Thank you. Your request has reached us and we will call you soon.</p>;
  }
  const field = "mt-1.5 w-full border bg-white text-ink";
  return (
    <form onSubmit={send} className="mt-6 space-y-4">
      <label className="block font-medium">Phone number
        <input name="phone" type="tel" autoComplete="tel" required className={field} />
      </label>
      <label className="block font-medium">Number of travellers
        <input name="peopleCount" type="number" min={1} max={1000} defaultValue={1} required className={field} />
      </label>
      <label className="block font-medium">Expected travel date
        <input name="travelDate" maxLength={60} placeholder="As per package" className={field} />
      </label>
      <label className="block font-medium">Expected budget
        <input name="budget" maxLength={60} placeholder="As per package" className={field} />
      </label>
      {error && <p role="alert" className="rounded-md bg-white p-3 font-medium text-red-700">{error}</p>}
      <button disabled={state === "sending"} className="w-full rounded-md bg-brand px-6 py-3.5 font-semibold text-white hover:bg-white hover:text-ink disabled:opacity-60">
        {state === "sending" ? "Sending..." : "Request a call"}
      </button>
    </form>
  );
}
