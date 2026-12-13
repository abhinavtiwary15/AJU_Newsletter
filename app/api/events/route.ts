import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PostStatus, PostType } from "@prisma/client";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { viewerRsvpSelection, withRsvpSummary } from "@/lib/events";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const { searchParams } = new URL(request.url);
    const departmentIdParam = searchParams.get("departmentId");

    const wherePost: Record<string, unknown> = {
      type: PostType.EVENT,
      status: PostStatus.APPROVED,
    };

    if (departmentIdParam) {
      const parsedDeptId = parseInt(departmentIdParam, 10);
      if (!isNaN(parsedDeptId)) {
        wherePost.departmentId = parsedDeptId;
      }
    }

    const now = new Date();
    const include = {
      post: {
        include: {
          author: {
            select: { id: true, name: true, role: true, designation: true, image: true },
          },
          department: { select: { id: true, name: true, slug: true } },
        },
      },
      ...viewerRsvpSelection(session?.user?.id),
    } as const;

    const [upcomingEvents, pastEvents] = await Promise.all([
      // Upcoming events (eventDate >= now, sorted ascending)
      prisma.event.findMany({
        where: {
          eventDate: { gte: now },
          post: wherePost,
        },
        orderBy: { eventDate: "asc" },
        include,
      }),

      // Past events (eventDate < now, sorted descending)
      prisma.event.findMany({
        where: {
          eventDate: { lt: now },
          post: wherePost,
        },
        orderBy: { eventDate: "desc" },
        include,
      }),
    ]);

    return NextResponse.json(
      { upcoming: upcomingEvents.map(withRsvpSummary), past: pastEvents.map(withRsvpSummary) },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("Failed to fetch events:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
