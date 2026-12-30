// src/lib/clientMessages.ts
// WhatsApp messages from an agency to its client. They open in WhatsApp ready
// written; nothing is sent until the agency presses send there.

import type { ArrivalEvent } from "@/src/lib/dashboard";

// Digits for wa.me, or "" when the country is not known; WhatsApp then asks who to
// send to. "03001234567" is completed only for an agency that itself uses +92.
export function clientWhatsApp(mobileNo: string, agencyNumber: string | null): string {
  const digits = mobileNo.replace(/\D/g, "").replace(/^00/, "");
  if (/^03\d{9}$/.test(digits) && /^(\+|00)?92/.test(agencyNumber?.replace(/[\s().-]/g, "") ?? "")) return `92${digits.slice(1)}`;
  return !digits.startsWith("0") && digits.length >= 10 && digits.length <= 15 ? digits : "";
}

export const whatsAppUrl = (digits: string, text: string) => `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;

type About = { guestName: string; booking: string; agencyName: string };

export const voucherMessage = ({ guestName, booking, agencyName }: About, link: string) =>
  `Assalam o Alaikum ${guestName},\n\nHere is the voucher for your ${booking}:\n${link}\n\nPlease keep it with you when you travel.\n\n${agencyName}`;

export const quotationMessage = ({ guestName, booking, agencyName }: About, link: string) =>
  `Assalam o Alaikum ${guestName},\n\nHere is our quotation for your ${booking}:\n${link}\n\nPlease reply here to book, or if you would like to change anything.\n\n${agencyName}`;

export const reminderMessage = ({ guestName, booking, agencyName }: About, amount: string) =>
  `Assalam o Alaikum ${guestName},\n\nThis is a reminder that ${amount} is still to be paid for your ${booking}.\n\nPlease let us know when you have paid. Thank you.\n\n${agencyName}`;

export const scheduleMessage = (title: string, events: ArrivalEvent[]) =>
  [`*${title}*`, ...events.map((e) => `${e.time ? `${e.time} ` : ""}${e.label}: ${e.guestName}\n${e.detail}`)].join("\n\n");
