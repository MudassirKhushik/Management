import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { countUnread } from "@/src/lib/notifications";
import { routeError } from "@/src/lib/validation";

export async function GET() {
  const session = await auth();
  if (!session?.user?.agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    return NextResponse.json({ unread: await countUnread(session.user.agencyId) });
  } catch (error) {
    return routeError(error, "GET /api/notifications/unread");
  }
}
