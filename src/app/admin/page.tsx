"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SubscriptionBadge } from "@/src/components/admin/SubscriptionBadge";
import { MarkPaidDialog } from "@/src/components/admin/MarkPaidDialog";
import { isPlan, PLANS } from "@/src/lib/plans";
import { DeleteAgencyDialog } from "@/src/components/admin/DeleteAgencyDialog";

const BRAND = "#D2232A";
const CELL =
  "px-4 py-3 max-lg:flex max-lg:items-center max-lg:justify-between max-lg:gap-4 max-lg:px-0 max-lg:py-1.5";

// The column's name, for the cards on a phone.
const Label = ({ children }: { children: string }) => <span className="shrink-0 text-gray-600 lg:hidden">{children}</span>;

type Agency = {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  plan: string;
  publicSiteEnabled: boolean;
  customDomain: string | null;
  subscriptionDueAt: string | null;
  users: { email: string }[];
};

function EditIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 20h9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function TrashIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="3 6 5 6 21 6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
// Power icon — toggles whether the agency's portal account is Active/Inactive
function PowerIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18.36 6.64a9 9 0 1 1-12.73 0" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="12" y1="2" x2="12" y2="12" strokeLinecap="round" />
    </svg>
  );
}
// Globe icon — toggles whether the agency's public website is On/Off
function GlobeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}

function IconButton({
  href,
  onClick,
  children,
  title,
}: {
  href?: string;
  onClick?: () => void;
  children: React.ReactNode;
  title: string;
}) {
  const cls =
    "flex size-11 items-center justify-center rounded-lg text-gray-600 transition-colors hover:bg-[#D2232A] hover:text-white lg:size-9";
  return href ? (
    <Link href={href} className={cls} title={title} aria-label={title}>{children}</Link>
  ) : (
    <button type="button" onClick={onClick} className={cls} title={title} aria-label={title}>{children}</button>
  );
}

// Colored by current state (green = on, gray = off) rather than swapping
// icons — the icon identifies WHICH toggle this is, the color shows its state.
function IconToggle({
  on,
  onClick,
  icon,
  title,
}: {
  on: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className={`size-11 lg:size-9 flex items-center justify-center rounded-lg transition-colors ${
        on ? "bg-emerald-50 text-emerald-600 hover:bg-emerald-100" : "bg-gray-100 text-gray-500 hover:bg-gray-200"
      }`}
    >
      {icon}
    </button>
  );
}

export default function AdminAgenciesPage() {
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [payFor, setPayFor] = useState<Agency | null>(null);
  const [toDelete, setToDelete] = useState<Agency | null>(null);

  async function loadAgencies() {
    const res = await fetch("/api/admin/agencies");
    const data = await res.json();
    setAgencies(data);
    setLoading(false);
  }

  useEffect(() => {
    loadAgencies();
  }, []);

  async function save(id: string, change: Partial<Agency>) {
    const res = await fetch(`/api/admin/agencies/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(change),
    });
    if (!res.ok) alert("Could not save this change. Please try again.");
    loadAgencies();
  }

  function toggleActive(a: Agency) {
    if (
      a.isActive &&
      !confirm(`Lock "${a.name}"? Its login and its public website will stop working until you unlock it.`)
    ) {
      return;
    }
    save(a.id, { isActive: !a.isActive });
  }

  const filtered = agencies.filter((a) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return a.name.toLowerCase().includes(q) || a.slug.toLowerCase().includes(q) || !!a.customDomain?.includes(q);
  });

  return (
    <div className="p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h1 className="text-2xl font-bold text-[#121212]">Agencies</h1>
        <Link
          href="/admin/add"
          className="rounded-lg px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          style={{ backgroundColor: BRAND }}
        >
          + Add Agency
        </Link>
      </div>

      <div className="mb-4">
        <input
          type="text"
          placeholder="Search by name, slug or domain..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-md rounded-lg border border-gray-200 px-3.5 py-2.5 text-sm focus:outline-none"
        />
      </div>

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : (
        <div className="lg:overflow-x-auto lg:rounded-2xl lg:border lg:border-gray-100 lg:bg-white lg:shadow-sm">
          {/* Below lg every agency is a card: the cells are laid out as lines with their own names. */}
          <table className="w-full text-sm max-lg:block">
            <thead className="max-lg:hidden">
              <tr className="border-b border-gray-100 text-left">
                <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wide text-gray-500">Name</th>
                <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wide text-gray-500">Slug</th>
                <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wide text-gray-500">Login Email</th>
                <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wide text-gray-500">Account</th>
                <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wide text-gray-500">Plan</th>
                <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wide text-gray-500">Subscription</th>
                <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wide text-gray-500">Public Site</th>
                <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wide text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody className="max-lg:grid max-lg:gap-4 md:max-lg:grid-cols-2">
              {filtered.map((a) => (
                <tr key={a.id} className="border-b border-gray-50 transition-colors max-lg:block max-lg:rounded-2xl max-lg:border max-lg:border-gray-200 max-lg:bg-white max-lg:p-4 lg:hover:bg-gray-50/50">
                  <td className="px-4 py-3 font-medium text-[#121212] max-lg:block max-lg:px-0 max-lg:pb-2 max-lg:pt-0 max-lg:text-lg max-lg:font-bold">{a.name}</td>
                  <td className={`${CELL} text-gray-600`}>
                    <Label>Website</Label>
                    <div className="min-w-0 break-words max-lg:text-right">
                      /{a.slug}
                      {a.customDomain && <p className="mt-0.5 text-xs text-gray-600">{a.customDomain}</p>}
                    </div>
                  </td>
                  <td className={`${CELL} text-gray-600`}><Label>Login</Label><span className="min-w-0 break-all max-lg:text-right">{a.users[0]?.email || "—"}</span></td>
                  <td className={CELL}>
                    <Label>Account</Label>
                    <span
                      className={`text-xs font-semibold rounded-full border px-2.5 py-1 ${
                        a.isActive
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-red-50 text-red-700 border-red-200"
                      }`}
                    >
                      {a.isActive ? "Active" : "Locked"}
                    </span>
                  </td>
                  <td className={`${CELL} font-medium text-[#121212]`}><Label>Plan</Label>{isPlan(a.plan) ? PLANS[a.plan].name : a.plan}</td>
                  <td className={CELL}>
                    <Label>Subscription</Label>
                    <SubscriptionBadge dueAt={a.subscriptionDueAt} />
                  </td>
                  <td className={CELL}>
                    <Label>Public site</Label>
                    <span
                      className={`text-xs font-semibold rounded-full border px-2.5 py-1 ${
                        a.publicSiteEnabled
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-gray-100 text-gray-500 border-gray-200"
                      }`}
                    >
                      {a.publicSiteEnabled ? "On" : "Off"}
                    </span>
                  </td>
                  <td className="px-4 py-3 max-lg:mt-2 max-lg:block max-lg:border-t max-lg:border-gray-100 max-lg:px-0 max-lg:pb-0">
                    <div className="flex items-center gap-1 max-lg:justify-between">
                      <button
                        type="button"
                        onClick={() => setPayFor(a)}
                        className="whitespace-nowrap rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold hover:bg-gray-50 max-lg:px-4 max-lg:py-3 max-lg:text-sm"
                      >
                        Mark paid
                      </button>
                      <IconButton href={`/admin/${a.id}/edit`} title="Edit">
                        <EditIcon />
                      </IconButton>
                      <IconToggle
                        on={a.isActive}
                        onClick={() => toggleActive(a)}
                        icon={<PowerIcon />}
                        title={a.isActive ? "Lock agency" : "Unlock agency"}
                      />
                      <IconToggle
                        on={a.publicSiteEnabled}
                        onClick={() => save(a.id, { publicSiteEnabled: !a.publicSiteEnabled })}
                        icon={<GlobeIcon />}
                        title={a.publicSiteEnabled ? "Disable Site" : "Enable Site"}
                      />
                      <IconButton onClick={() => setToDelete(a)} title="Delete">
                        <TrashIcon />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr className="max-lg:block">
                  <td colSpan={8} className="px-4 py-10 text-center text-gray-500 max-lg:block">
                    {search ? "No matches." : "No agencies yet."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {payFor && (
        <MarkPaidDialog
          agency={payFor}
          onClose={() => setPayFor(null)}
          onSaved={() => {
            setPayFor(null);
            loadAgencies();
          }}
        />
      )}
      {toDelete && (
        <DeleteAgencyDialog
          agency={toDelete}
          onClose={() => setToDelete(null)}
          onDeleted={(filesDeleted) => {
            setToDelete(null);
            loadAgencies();
            if (!filesDeleted) {
              alert("The agency was deleted, but some of its images could not be removed from storage.");
            }
          }}
        />
      )}
    </div>
  );
}