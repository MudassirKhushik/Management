import { PLANS, type Plan } from "@/src/lib/plans";

// The small PRO / ADVANCED label on things that need a higher plan. Gold for Pro
// and violet for Advanced, so the two are told apart at a glance.
export function PlanBadge({ plan, crown = true, className = "" }: { plan: Plan; crown?: boolean; className?: string }) {
  const { name } = PLANS[plan];
  return (
    <span
      title={`Included in the ${name} plan`}
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase leading-4 tracking-wide ${
        plan === "advanced" ? "bg-gradient-to-r from-violet-200 to-fuchsia-200 text-violet-950" : "bg-gradient-to-r from-amber-200 to-amber-400 text-amber-950"
      } ${className}`}
    >
      {crown && <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 12H5z" /></svg>}
      {name}
    </span>
  );
}
