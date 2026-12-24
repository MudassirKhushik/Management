import { getSubscriptionState } from "@/src/lib/subscription";
import { formatDateDDMMYYYY } from "@/src/lib/formatDate";

const LOOK = {
  none: { label: "No due date", cls: "bg-gray-100 text-gray-500 border-gray-200" },
  ok: { label: "Paid", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  warning: { label: "Overdue", cls: "bg-amber-50 text-amber-800 border-amber-200" },
  locked: { label: "Unpaid, login off", cls: "bg-red-50 text-red-700 border-red-200" },
};

export function SubscriptionBadge({ dueAt }: { dueAt: string | null }) {
  const { status, daysLeft } = getSubscriptionState(dueAt);
  const { label, cls } = LOOK[status];
  return (
    <div className="whitespace-nowrap">
      <span className={`text-xs font-semibold rounded-full border px-2.5 py-1 ${cls}`}>
        {label}
        {status === "warning" && `, ${daysLeft} day${daysLeft === 1 ? "" : "s"} left`}
      </span>
      {dueAt && <p className="text-xs text-gray-500 mt-1.5">Due {formatDateDDMMYYYY(dueAt)}</p>}
    </div>
  );
}
