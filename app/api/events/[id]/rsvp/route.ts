import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

import { PostStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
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

    const eventId = parseInt(params.id, 10);
    if (isNaN(eventId)) {
      return NextResponse.json({ error: "Invalid event ID" }, { status: 400 });
    }

    // Verify event exists and its parent post is approved
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        post: {
          select: { authorId: true, title: true, status: true },
        },
      },
    });

    if (!event || event.post.status !== PostStatus.APPROVED) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    // Check if user already RSVP'd
    const existingRsvp = await prisma.eventRsvp.findUnique({
      where: {
        userId_eventId: {
          userId,
          eventId,
        },
      },
    });

    let isRsvped = false;

    if (existingRsvp) {
      // Toggle OFF: Remove RSVP
      await prisma.eventRsvp.delete({
        where: { id: existingRsvp.id },
      });
      isRsvped = false;
    } else {
      // Toggle ON: Create RSVP
      await prisma.eventRsvp.create({
        data: {
          userId,
          eventId,
        },
      });
      isRsvped = true;
    }

    // Get updated total RSVP count
    const rsvpCount = await prisma.eventRsvp.count({
      where: { eventId },
    });

    return NextResponse.json({
      rsvped: isRsvped,
      rsvpCount,
    });
  } catch (error) {
    console.error("Failed to update RSVP:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
