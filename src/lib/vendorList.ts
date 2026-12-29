// src/lib/vendorList.ts
import { prisma } from "@/src/lib/prisma";
import { getVendorBalances, type VendorBalance } from "@/src/lib/vendorHelpers";

export const VENDOR_PAGE_SIZE = 25;

export type VendorListRow = {
  id: string;
  name: string;
  vendorCode: string | null;
  country: string | null;
  phone: string | null;
  isActive: boolean;
  balance: VendorBalance;
};

export async function getVendorList(agencyId: string, q: string, page: number) {
  const like = { contains: q, mode: "insensitive" as const };
  const where = { agencyId, ...(q && { OR: [{ name: like }, { vendorCode: like }, { phone: like }, { country: like }] }) };
  const [total, vendors, balances] = await Promise.all([
    prisma.vendor.count({ where }),
    prisma.vendor.findMany({
      where,
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
      skip: (page - 1) * VENDOR_PAGE_SIZE,
      take: VENDOR_PAGE_SIZE,
      select: { id: true, name: true, vendorCode: true, country: true, phone: true, isActive: true },
    }),
    getVendorBalances(agencyId),
  ]);
  const rows: VendorListRow[] = vendors.map((v) => ({
    ...v,
    balance: balances.get(v.id) ?? { owed: 0, paid: 0, remaining: 0, tier: "none" },
  }));
  return { rows, total };
}

// Every vendor, inactive ones too: their ledgers can still be printed.
export function getVendorNames(agencyId: string) {
  return prisma.vendor.findMany({ where: { agencyId }, orderBy: { name: "asc" }, select: { id: true, name: true, vendorCode: true } });
}
