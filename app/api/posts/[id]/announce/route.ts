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
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const dbUser = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!dbUser || dbUser.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Admin access required" },
        { status: 403 }
      );
    }

    const postId = parseInt(params.id, 10);
    if (isNaN(postId)) {
      return NextResponse.json({ error: "Invalid post ID" }, { status: 400 });
    }

    // Check existing post status
    const existingPost = await prisma.post.findUnique({
      where: { id: postId },
      select: { id: true, status: true, title: true, isAnnouncement: true },
    });

    if (!existingPost) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    if (existingPost.isAnnouncement) {
      return NextResponse.json(
        { error: "Bad Request: Post is already marked as an announcement" },
        { status: 400 }
      );
    }

    if (existingPost.status !== PostStatus.APPROVED) {
      return NextResponse.json(
        { error: "Bad Request: Only already-APPROVED posts can be marked as announcements" },
        { status: 400 }
      );
    }

    const updatedPost = await prisma.post.update({
      where: { id: postId },
      data: {
        isAnnouncement: true,
        announcedAt: new Date(),
      },
    });

    // Trigger ANNOUNCEMENT notification to EVERY user in the database
    try {
      const allUsers = await prisma.user.findMany({
        select: { id: true },
      });

      if (allUsers.length > 0) {
        await prisma.notification.createMany({
          data: allUsers.map((u) => ({
            recipientId: u.id,
            actorId: dbUser.id,
            type: "ANNOUNCEMENT",
            postId: updatedPost.id,
          })),
        });
      }
    } catch (notifErr) {
      console.error("Non-fatal bulk announcement notification error:", notifErr);
    }

    return NextResponse.json(updatedPost);
  } catch (error) {
    console.error("Failed to mark post as announcement:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
