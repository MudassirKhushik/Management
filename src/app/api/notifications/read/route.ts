import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { countUnread, markRead } from "@/src/lib/notifications";
import { reqDate, routeError } from "@/src/lib/validation";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.agencyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { seenUntil } = await req.json();
    await markRead(session.user.agencyId, reqDate(seenUntil, "Seen time"));
    return NextResponse.json({ unread: await countUnread(session.user.agencyId) });
  } catch (error) {
    return routeError(error, "POST /api/notifications/read");
  }
}
