import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PostStatus } from "@prisma/client";
import { z } from "zod";
import { stripHtml } from "@/lib/sanitize";

export const dynamic = "force-dynamic";

const rejectSchema = z.object({
  rejectionReason: z
    .string()
    .trim()
    .max(500, "Rejection reason cannot exceed 500 characters")
    .optional()
    .nullable(),
});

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

    if (!dbUser || (dbUser.role !== "TEACHER" && dbUser.role !== "ADMIN")) {
      return NextResponse.json(
        { error: "Forbidden: Teacher or Admin access required" },
        { status: 403 }
      );
    }

    const postId = parseInt(params.id, 10);
    if (isNaN(postId)) {
      return NextResponse.json({ error: "Invalid post ID" }, { status: 400 });
    }

    const existing = await prisma.post.findUnique({
      where: { id: postId },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const body = await request.json().catch(() => ({}));
    const parseResult = rejectSchema.safeParse(body);
    const rawReason = parseResult.success && parseResult.data.rejectionReason
      ? parseResult.data.rejectionReason
      : "Does not meet newsletter submission guidelines";

    const rejectionReason = stripHtml(rawReason);

    const post = await prisma.post.update({
      where: { id: postId },
      data: {
        status: PostStatus.REJECTED,
        rejectionReason,
      },
      include: {
        author: {
          select: { id: true, name: true, role: true, designation: true, image: true },
        },
      },
    });

    // Trigger POST_REJECTED notification to post author
    try {
      await prisma.notification.create({
        data: {
          recipientId: post.authorId,
          actorId: dbUser.id,
          type: "POST_REJECTED",
          postId: post.id,
        },
      });
    } catch (notifErr) {
      console.error("Non-fatal notification error:", notifErr);
    }

    return NextResponse.json(post);
  } catch (error) {
    console.error("Failed to reject post:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
