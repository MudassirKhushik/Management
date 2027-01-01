// src/lib/groups.ts
// Umrah groups: passengers, their rooms, and the hotels the group stays in.

import { BadRequestError, num, optDate, reqDate, str } from "@/src/lib/validation";

export const VISA_STATUSES = ["Not sent", "Submitted", "Approved", "Refused"] as const;
export const ROOM_SIZES: Record<string, number> = { Single: 1, Double: 2, Triple: 3, Quad: 4, Quint: 5 };

export type Stay = { hotel: string; city: string; checkIn: string; checkOut: string };

export function readGroup(body: Record<string, unknown>) {
  const name = str(body.name).slice(0, 120);
  if (!name) throw new BadRequestError("Group name is required.");
  const departOn = reqDate(body.departOn, "Departure date");
  const returnOn = reqDate(body.returnOn, "Return date");
  if (returnOn < departOn) throw new BadRequestError("The return date cannot be before the departure date.");
  return { name, departOn, returnOn };
}

export function readStays(value: unknown): Stay[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 10).map((row, i) => {
    const hotel = str(row?.hotel).slice(0, 120);
    if (!hotel) throw new BadRequestError(`Hotel ${i + 1}: enter the hotel's name.`);
    const checkIn = reqDate(row?.checkIn, `Hotel ${i + 1} check-in`).toISOString().slice(0, 10);
    const checkOut = reqDate(row?.checkOut, `Hotel ${i + 1} check-out`).toISOString().slice(0, 10);
    if (checkOut <= checkIn) throw new BadRequestError(`Hotel ${i + 1}: check-out must be after check-in.`);
    return { hotel, city: str(row?.city).slice(0, 80), checkIn, checkOut };
  });
}

export function readPassenger(body: Record<string, unknown>) {
  const name = str(body.name).slice(0, 120);
  if (!name) throw new BadRequestError("Passenger name is required.");
  const age = str(body.age) === "" ? null : num(body.age, "Age", { max: 120 });
  const roomNumber = num(body.roomNumber, "Room number", { max: 999 }) || null;
  if ((age !== null && !Number.isInteger(age)) || (roomNumber !== null && !Number.isInteger(roomNumber))) {
    throw new BadRequestError("Age and room number must be whole numbers.");
  }
  const visaStatus = str(body.visaStatus) || VISA_STATUSES[0];
  if (!(VISA_STATUSES as readonly string[]).includes(visaStatus)) throw new BadRequestError("Unknown visa status.");
  const roomType = str(body.roomType);
  if (roomType && !(roomType in ROOM_SIZES)) throw new BadRequestError("Unknown room type.");
  return {
    name,
    age,
    passportNumber: str(body.passportNumber).slice(0, 30),
    passportExpiry: optDate(body.passportExpiry, "Passport expiry"),
    visaStatus,
    roomNumber,
    roomType: roomNumber ? roomType || "Quad" : null,
  };
}

// Many countries want a passport valid for 6 months after the journey begins.
export function passportTooShort(expiry: Date | null, departOn: Date): boolean {
  if (!expiry) return false;
  const needed = new Date(departOn);
  needed.setUTCMonth(needed.getUTCMonth() + 6);
  return expiry < needed;
}

type Roomed = { name: string; passportNumber: string; roomNumber: number | null; roomType: string | null };

export function roomsOf<T extends Roomed>(passengers: T[]) {
  const rooms = new Map<number, T[]>();
  for (const p of passengers) if (p.roomNumber) rooms.set(p.roomNumber, [...(rooms.get(p.roomNumber) ?? []), p]);
  return Array.from(rooms, ([number, guests]) => {
    const type = guests[0].roomType ?? "Quad";
    const size = ROOM_SIZES[type] ?? guests.length;
    // More people than the room is made for is allowed (an extra bed, a child). It is only pointed out.
    return { number, type, guests, size, extra: Math.max(0, guests.length - size) };
  }).sort((a, b) => a.number - b.number);
}
