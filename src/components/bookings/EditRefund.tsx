"use client";

import { useRouter } from "next/navigation";
import { IconAction } from "@/src/components/portal/IconAction";
import { IconEdit } from "@/src/components/portal/NavIcons";
import { sendJson } from "@/src/lib/sendJson";

export function EditRefund({ id, refund, currency }: { id: string; refund: number; currency: string }) {
  const router = useRouter();
  async function edit() {
    const answer = prompt(`Total given back to the client (${currency})`, String(refund));
    if (answer === null) return;
    try {
      await sendJson(`/api/cancellations/${id}`, "PUT", { refund: answer });
      router.refresh();
    } catch (err) {
      alert((err as Error).message);
    }
  }
  return <IconAction label="Change refund" onClick={edit}><IconEdit /></IconAction>;
}
