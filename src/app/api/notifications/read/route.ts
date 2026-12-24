import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { markAllRead } from "@/src/lib/notifications";
import { routeError } from "@/src/lib/validation";

export async function POST() {
  const session = await auth();
  if (!session?.user?.agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await markAllRead(session.user.agencyId);
    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError(error, "POST /api/notifications/read");
  }
}
