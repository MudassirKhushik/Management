// src/lib/paymentsChanged.ts
// A booking's Edit page shows its payments in two places. Whichever one records
// or removes a payment announces it here, so the other never shows an old total.

const EVENT = "booking-payments-changed";

export const announcePayments = () => window.dispatchEvent(new Event(EVENT));

export function onPaymentsChanged(reload: () => void): () => void {
  window.addEventListener(EVENT, reload);
  return () => window.removeEventListener(EVENT, reload);
}
