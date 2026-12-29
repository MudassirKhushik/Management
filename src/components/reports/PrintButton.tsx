"use client";

import { IconPrint } from "@/src/components/portal/NavIcons";
import { primaryButton } from "@/src/components/portal/ui";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className={primaryButton}>
      <IconPrint /> Print or save PDF
    </button>
  );
}
