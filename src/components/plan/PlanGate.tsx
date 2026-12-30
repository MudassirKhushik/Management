import { PageBody, PageHeader } from "@/src/components/portal/ui";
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
  return (
    <PageBody>
      <PageHeader title={name} />
      <section className="max-w-xl rounded-xl border border-ink/10 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-semibold text-ink">This is in the {PLANS[needed].name} plan</h2>
        <p className="mt-1 text-sm text-gray-600">Your agency is on the {PLANS[plan as keyof typeof PLANS].name} plan. {PLANS[needed].name} also adds:</p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink">
          <li>{PLANS[needed].monthly === null ? "Bookings and PDFs without a limit" : `${PLANS[needed].monthly} bookings and ${PLANS[needed].monthly} booking PDFs a month`}</li>
          {included.filter((f) => f.name !== name).map((f) => <li key={f.name}>{f.name}</li>)}
        </ul>
        <p className="mt-4 text-sm font-medium text-ink">To upgrade, contact MY Digital Solutions. Everything you have saved stays as it is.</p>
      </section>
    </PageBody>
  );
}

const keyOf = (value: (typeof FEATURES)[Feature]) => (Object.keys(FEATURES) as Feature[]).find((k) => FEATURES[k] === value)!;
