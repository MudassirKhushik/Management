"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { IconAction } from "@/src/components/portal/IconAction";
import { IconEdit, IconTrash } from "@/src/components/portal/NavIcons";
import { sendJson } from "@/src/lib/sendJson";

type Props = { pkg: { id: string; title: string; description: string; imageUrl: string | null }; inquiries: number };

export function PackageCard({ pkg, inquiries }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove() {
    const also = inquiries > 0 ? ` Its ${inquiries} website ${inquiries === 1 ? "inquiry is" : "inquiries are"} deleted too.` : "";
    if (!confirm(`Delete ${pkg.title}?${also} This cannot be undone.`)) return;
    setBusy(true);
    try {
      await sendJson(`/api/packages/${pkg.id}`, "DELETE");
      router.refresh();
    } catch (err) {
      alert((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <li className="flex flex-col overflow-hidden rounded-xl border border-ink/10 bg-white shadow-xs">
      {pkg.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={pkg.imageUrl} alt="" className="aspect-[16/10] w-full object-cover" />
      ) : (
        <div className="flex aspect-[16/10] items-center justify-center bg-paper text-sm text-gray-600">No image</div>
      )}
      <div className="flex-1 px-5 pt-4">
        <h2 className="font-semibold text-ink">{pkg.title}</h2>
        <p className="mt-1 line-clamp-2 text-sm text-gray-600">{pkg.description}</p>
      </div>
      <div className="flex items-center justify-between py-2 pl-5 pr-3 text-sm text-gray-600">
        {inquiries} {inquiries === 1 ? "inquiry" : "inquiries"}
        <span className="flex">
          <IconAction label={`Edit ${pkg.title}`} href={`/portal/packages/${pkg.id}/edit`}><IconEdit /></IconAction>
          <IconAction label={`Delete ${pkg.title}`} onClick={remove} disabled={busy}><IconTrash /></IconAction>
        </span>
      </div>
    </li>
  );
}
