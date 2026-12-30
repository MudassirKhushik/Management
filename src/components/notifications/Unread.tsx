"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { IconMail } from "@/src/components/portal/NavIcons";
import { sendJson } from "@/src/lib/sendJson";

const CHECK_MS = 30_000;

const UnreadContext = createContext<{ count: number; setCount: (count: number) => void }>({ count: 0, setCount: () => {} });
export const useUnread = () => useContext(UnreadContext).count;

// One count for the whole portal, so the envelope and the sidebar always agree.
export function UnreadProvider({ initial, children }: { initial: number; children: React.ReactNode }) {
  const [count, setCount] = useState(initial);

  // Asks for new messages, but only while someone is looking.
  useEffect(() => {
    async function check() {
      if (document.visibilityState !== "visible") return;
      const res = await fetch("/api/notifications/unread").catch(() => null);
      const data = res?.ok ? await res.json().catch(() => null) : null;
      if (typeof data?.unread === "number") setCount(data.unread);
    }
    const timer = setInterval(check, CHECK_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  return <UnreadContext.Provider value={{ count, setCount }}>{children}</UnreadContext.Provider>;
}

export function UnreadBadge({ className }: { className: string }) {
  const count = useUnread();
  if (count === 0) return null;
  return (
    <span className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-semibold ${className}`}>
      {count > 99 ? "99+" : count}
      <span className="sr-only"> new</span>
    </span>
  );
}

export function MessagesLink() {
  return (
    <Link href="/portal/notifications" title="Messages" className="relative flex size-10 items-center justify-center rounded-full text-ink hover:bg-paper [&>svg]:size-6">
      <IconMail />
      <span className="sr-only">Messages</span>
      <UnreadBadge className="absolute -right-1 -top-1 bg-brand text-white" />
    </Link>
  );
}

// On the notifications page: what is on screen counts as seen, as in WhatsApp.
// `seenUntil` is the time of the newest message shown, so one that arrives in
// the meantime stays new. The "New" labels stay until the next visit.
export function MarkSeen({ seenUntil }: { seenUntil: string | null }) {
  const router = useRouter();
  const { count, setCount } = useContext(UnreadContext);
  const done = useRef(false);

  useEffect(() => {
    done.current = false;
    if (!seenUntil) {
      done.current = true;
      return;
    }
    sendJson<{ unread: number }>("/api/notifications/read", "POST", { seenUntil })
      .then((data) => {
        done.current = true;
        setCount(data.unread);
      })
      .catch(() => {}); // the number stays, and the next visit tries again
  }, [seenUntil, setCount]);

  // A message came in while the page is open: show it.
  useEffect(() => {
    if (count > 0 && done.current) router.refresh();
  }, [count, router]);

  return null;
}
