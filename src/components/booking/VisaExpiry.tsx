import { expiryIsNear } from "@/src/lib/expiry";
import { formatDateDDMMYYYY } from "@/src/lib/formatDate";

export function VisaExpiry({ date }: { date: string | null }) {
  return (
    <span className={expiryIsNear(date) ? "font-semibold text-red-700" : undefined}>
      Expires: {formatDateDDMMYYYY(date) || "—"}
    </span>
  );
}
