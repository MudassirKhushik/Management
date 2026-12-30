import { IconExcel } from "@/src/components/portal/NavIcons";
import { secondaryButton } from "@/src/components/portal/ui";

// `query` = the dates or search the page is showing now.
export function ExcelButton({ what, query = {} }: { what: string; query?: Record<string, string> }) {
  const search = new URLSearchParams(Object.entries(query).filter(([, value]) => value)).toString();
  return (
    <a href={`/api/export/${what}${search && `?${search}`}`} download className={secondaryButton}>
      <IconExcel /> Excel
    </a>
  );
}
