"use client";

import { useState } from "react";
import { Dialog, dialogInput } from "./Dialog";

export function DeleteAgencyDialog({
  agency,
  onClose,
  onDeleted,
}: {
  agency: { id: string; name: string; slug: string; isActive: boolean };
  onClose: () => void;
  onDeleted: (filesDeleted: boolean) => void;
}) {
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  if (agency.isActive) {
    return (
      <Dialog title={`Lock ${agency.name} first`} onClose={onClose}>
        <p className="text-sm text-gray-600 mb-5">
          Only a locked agency can be deleted. Lock it with the power button, then delete it.
        </p>
        <button type="button" onClick={onClose} className="w-full rounded-lg border px-4 py-2 text-sm">
          Close
        </button>
      </Dialog>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setDeleting(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/agencies/${agency.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmSlug: typed.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not delete this agency.");
      onDeleted(data.filesDeleted);
    } catch (err) {
      setError((err as Error).message);
      setDeleting(false);
    }
  }

  return (
    <Dialog title={`Delete ${agency.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-gray-600">
          This permanently deletes all of its bookings, payments, vendors, packages, images and
          login. It cannot be undone.
        </p>
        <label className="block text-sm">
          <span className="block mb-1">
            Type <strong>{agency.slug}</strong> to confirm
          </span>
          <input
            className={dialogInput}
            autoFocus
            autoComplete="off"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
          />
        </label>

        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

        <div className="flex gap-3 pt-1">
          <button type="button" onClick={onClose} className="flex-1 rounded-lg border px-4 py-2 text-sm">
            Cancel
          </button>
          <button
            type="submit"
            disabled={deleting || typed.trim() !== agency.slug}
            className="flex-1 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
          >
            {deleting ? "Deleting..." : "Delete forever"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
