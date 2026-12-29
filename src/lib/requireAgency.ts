// src/lib/requireAgency.ts
// For portal pages: the signed-in agency, or the login page.

import { redirect } from "next/navigation";
import { auth } from "@/auth";

export async function requireAgency() {
  const session = await auth();
  if (!session?.user?.agencyId) redirect("/portal/login");
  return session.user.agencyId;
}
