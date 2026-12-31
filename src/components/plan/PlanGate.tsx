import { PageBody, PageHeader } from "@/src/components/portal/ui";
import { PlanBadge } from "@/src/components/plan/PlanBadge";
import { getPlan } from "@/src/lib/planCheck";
import { FEATURES, planHas, PLANS, type Feature } from "@/src/lib/plans";
import { requireAgency } from "@/src/lib/requireAgency";

// Shows the page, or says which plan it needs. Nothing already saved is lost:
// it is all there again after an upgrade.
export async function PlanGate({ feature, children }: { feature: Feature; children: React.ReactNode }) {
  const plan = await getPlan(await requireAgency());
  if (planHas(plan, feature)) return children;
  const { name, plan: needed } = FEATURES[feature];
  const included = Object.values(FEATURES).filter((f) => !planHas(plan, keyOf(f)) && planHas(needed, keyOf(f)));
  const own = PLANS[plan as keyof typeof PLANS].name;
  const extras = [
    PLANS[needed].monthly === null ? "Bookings and PDFs without a monthly limit" : `${PLANS[needed].monthly} bookings and ${PLANS[needed].monthly} booking PDFs a month`,
    ...included.filter((f) => f.name !== name).map((f) => f.name),
  ];
  return (
    <PageBody>
      <PageHeader title={name} />
      <section className="max-w-2xl overflow-hidden rounded-xl border border-ink/10 bg-white shadow-xs">
        <div className="bg-ink p-6 text-white sm:p-8">
          <PlanBadge plan={needed} />
          <h2 className="mt-3 text-xl font-semibold">Unlock this with {PLANS[needed].name}</h2>
          <p className="mt-1.5 text-sm text-white/80">Nothing is wrong. Your agency is on the {own} plan, and this feature opens when you upgrade to {PLANS[needed].name}.</p>
        </div>
        <div className="p-6 sm:p-8">
          <h3 className="text-sm font-semibold text-ink">{PLANS[needed].name} also gives you</h3>
          <ul className="mt-3 space-y-2.5 text-sm text-ink">
            {extras.map((text) => (
              <li key={text} className="flex items-start gap-2.5">
                <svg className="mt-0.5 shrink-0 text-brand" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7" /></svg>
                {text}
              </li>
            ))}
          </ul>
          <p className="mt-6 border-t border-ink/10 pt-5 text-sm text-gray-700"><strong className="font-semibold text-ink">To upgrade, contact MY Digital Solutions.</strong> Everything you have saved stays as it is.</p>
        </div>
      </section>
    </PageBody>
  );
}

const keyOf = (value: (typeof FEATURES)[Feature]) => (Object.keys(FEATURES) as Feature[]).find((k) => FEATURES[k] === value)!;
