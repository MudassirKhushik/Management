"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { secondaryButton } from "@/src/components/portal/ui";
import { sendJson } from "@/src/lib/sendJson";

const REFRESH_MS = 60_000;

export function NotificationActions({ unread }: { unread: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  // Shows new inquiries without a reload, but only while someone is looking.
  useEffect(() => {
    const timer = setInterval(() => document.visibilityState === "visible" && router.refresh(), REFRESH_MS);
    return () => clearInterval(timer);
  }, [router]);

  async function markRead() {
    setBusy(true);
    try {
      await sendJson("/api/notifications/read", "POST");
      router.refresh();
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (unread === 0) return null;
  return <button type="button" onClick={markRead} disabled={busy} className={secondaryButton}>Mark all as read</button>;
}
