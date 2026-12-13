import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PostStatus } from "@prisma/client";
import { checkUserContentLimit } from "@/lib/ratelimit";
import { stripHtml } from "@/lib/sanitize";

export const dynamic = "force-dynamic";

const createCommentSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Comment text is required")
    .max(1000, "Comment cannot exceed 1000 characters"),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "Unauthorized: Signed-in user required" },
        { status: 401 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized: Signed-in user required" },
        { status: 401 }
      );
    }

    const authorId = user.id;
    const body = await request.json();

    const { id } = await params;
    const postId = parseInt(id, 10);
    if (isNaN(postId)) {
      return NextResponse.json({ error: "Invalid post ID" }, { status: 400 });
    }

    // Rate limit check: 20 per hour per user
    const rateCheck = await checkUserContentLimit(authorId, "comments");
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error:
            rateCheck.message ||
            "You have reached the limit of 20 comments per hour. Please try again later.",
        },
        { status: rateCheck.status || 429 }
      );
    }

    const parseResult = createCommentSchema.safeParse(body);
    if (!parseResult.success) {
      const errorMsg =
        parseResult.error.issues?.[0]?.message || "Invalid comment input";
      return NextResponse.json({ error: errorMsg }, { status: 400 });
    }

    const sanitizedText = stripHtml(parseResult.data.text);
    if (!sanitizedText) {
      return NextResponse.json(
        { error: "Comment text cannot be empty." },
        { status: 400 }
      );
    }

    // Verify post exists and is approved
    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { id: true, authorId: true, status: true },
    });

    if (!post || post.status !== PostStatus.APPROVED) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const comment = await prisma.comment.create({
      data: {
        postId,
        authorId,
        text: sanitizedText,
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            role: true,
            designation: true,
            image: true,
          },
        },
      },
    });

    return NextResponse.json(comment);
  } catch (error) {
    console.error("Failed to create comment:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
