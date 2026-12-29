// src/lib/vendorPaymentInput.ts
import { BadRequestError, num, reqDate, str } from "@/src/lib/validation";

export function readVendorPayment(body: Record<string, unknown>) {
  const amount = Math.round(num(body.amount, "Amount") * 100) / 100;
  if (amount <= 0) throw new BadRequestError("Amount must be greater than 0.");
  return { amount, paidOn: reqDate(body.paidOn, "Paid on"), note: str(body.note).slice(0, 200) || null };
}
