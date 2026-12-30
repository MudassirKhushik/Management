import { PlanGate } from "@/src/components/plan/PlanGate";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <PlanGate feature="monthlyReport">{children}</PlanGate>;
}
