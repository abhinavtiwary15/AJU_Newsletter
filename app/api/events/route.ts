import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PostStatus, PostType } from "@prisma/client";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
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

    const [upcomingEvents, pastEvents] = await Promise.all([
      // Upcoming events (eventDate >= now, sorted ascending)
      prisma.event.findMany({
        where: {
          eventDate: { gte: now },
          post: wherePost,
        },
        orderBy: { eventDate: "asc" },
        include: {
          post: {
            include: {
              author: {
                select: { id: true, name: true, role: true, designation: true, image: true },
              },
              department: {
                select: { id: true, name: true, slug: true },
              },
            },
          },
          rsvps: {
            select: { userId: true },
          },
          _count: {
            select: { rsvps: true },
          },
        },
      }),

      // Past events (eventDate < now, sorted descending)
      prisma.event.findMany({
        where: {
          eventDate: { lt: now },
          post: wherePost,
        },
        orderBy: { eventDate: "desc" },
        include: {
          post: {
            include: {
              author: {
                select: { id: true, name: true, role: true, designation: true, image: true },
              },
              department: {
                select: { id: true, name: true, slug: true },
              },
            },
          },
          rsvps: {
            select: { userId: true },
          },
          _count: {
            select: { rsvps: true },
          },
        },
      }),
    ]);

    return NextResponse.json({
      upcoming: upcomingEvents,
      past: pastEvents,
    });
  } catch (error) {
    console.error("Failed to fetch events:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
