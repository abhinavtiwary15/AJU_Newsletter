import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isRsvpOpen } from "@/lib/events";
import { PostStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized: Signed-in user required" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true },
    });

    if (!user) {
      return NextResponse.json({ error: "Unauthorized: Signed-in user required" }, { status: 401 });
    }

    const userId = user.id;

    const { id } = await params;
    const eventId = parseInt(id, 10);
    if (!/^\d+$/.test(id) || eventId < 1 || eventId > 2_147_483_647) {
      return NextResponse.json({ error: "Invalid event ID" }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      // Serialize toggles and compute the count from the same transaction.
      const [event] = await tx.$queryRaw<{ eventDate: Date; status: PostStatus }[]>`
        SELECT e."eventDate", p."status"
        FROM "Event" e JOIN "Post" p ON p."id" = e."postId"
        WHERE e."id" = ${eventId} FOR UPDATE OF e
      `;
      if (!event || event.status !== PostStatus.APPROVED) {
        return { status: 404, body: { error: "Event not found" } };
      }
      if (!isRsvpOpen(event.eventDate)) {
        return { status: 409, body: { error: "This event has concluded. RSVP is closed." } };
      }

      const removed = await tx.eventRsvp.deleteMany({ where: { userId, eventId } });
      const rsvped = removed.count === 0;
      if (rsvped) {
        await tx.eventRsvp.create({ data: { userId, eventId } });
      }
      const rsvpCount = await tx.eventRsvp.count({ where: { eventId } });
      return { status: 200, body: { rsvped, rsvpCount } };
    });

    return NextResponse.json(result.body, { status: result.status });
  } catch (error) {
    console.error("Failed to update RSVP:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
