import { ExpenseManager } from "@/src/components/expenses/ExpenseManager";
import { ExcelButton } from "@/src/components/portal/ExcelButton";
import { PageBody, PageHeader } from "@/src/components/portal/ui";
import { DateControls, DateField } from "@/src/components/reports/parts";
import { requireAgency } from "@/src/lib/requireAgency";
import { nextDay } from "@/src/lib/pakistanTime";
import { prisma } from "@/src/lib/prisma";
import { monthRange, monthTitle, readMonth, shortDate, type ReportParams } from "@/src/lib/reportDates";
import { toDay } from "@/src/lib/subscription";

export default async function ExpensesPage({ searchParams }: { searchParams: ReportParams }) {
  const agencyId = await requireAgency();
  const month = readMonth((await searchParams).month);
  const { from, to } = monthRange(month);
  const expenses = await prisma.expense.findMany({
    where: { agencyId, spentOn: { gte: new Date(from), lt: new Date(nextDay(to)) } },
    orderBy: [{ spentOn: "desc" }, { createdAt: "desc" }],
  });

  return (
    <PageBody>
      <PageHeader title="Expenses" note="These are taken off your profit in the reports"><ExcelButton what="expenses" query={{ month }} /></PageHeader>
      <DateControls><DateField label="Month" name="month" type="month" value={month} /></DateControls>
      <ExpenseManager
        period={monthTitle(month)}
        expenses={expenses.map((e) => ({ id: e.id, category: e.category, note: e.note, amount: Number(e.amount), date: shortDate(toDay(e.spentOn)) }))}
      />
    </PageBody>
  );
}
