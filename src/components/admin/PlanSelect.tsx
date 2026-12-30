import { FEATURES, planHas, PLANS, type Feature, type Plan } from "@/src/lib/plans";

export function PlanSelect({ value, onChange }: { value: string; onChange: (plan: string) => void }) {
  const missing = (Object.keys(FEATURES) as Feature[]).filter((f) => !planHas(value, f)).map((f) => FEATURES[f].name);
  return (
    <div>
      <label htmlFor="plan" className="block text-sm mb-1">Plan</label>
      <select id="plan" className="w-full border rounded px-3 py-2" value={value} onChange={(e) => onChange(e.target.value)}>
        {(Object.keys(PLANS) as Plan[]).map((key) => (
          <option key={key} value={key}>
            {PLANS[key].name}, {PLANS[key].monthly === null ? "no monthly limit" : `${PLANS[key].monthly} bookings and ${PLANS[key].monthly} PDFs a month`}
          </option>
        ))}
      </select>
      <p className="text-xs text-gray-500 mt-1">{missing.length ? `Locked in this plan: ${missing.join(", ")}.` : "Everything is included."}</p>
    </div>
  );
}
