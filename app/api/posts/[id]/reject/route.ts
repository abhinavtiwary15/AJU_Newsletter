import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { moderatePost } from "@/lib/moderation";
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
  { params }: { params: Promise<{ id: string }> }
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

    const { id } = await params;
    const postId = parseInt(id, 10);
    if (isNaN(postId)) {
      return NextResponse.json({ error: "Invalid post ID" }, { status: 400 });
    }

    const body = await request.json().catch(() => ({}));
    const parseResult = rejectSchema.safeParse(body);
    const rawReason = parseResult.success && parseResult.data.rejectionReason
      ? parseResult.data.rejectionReason
      : "Does not meet newsletter submission guidelines";

    const rejectionReason = stripHtml(rawReason);

    return await moderatePost(postId, dbUser.id, { type: "reject", reason: rejectionReason });
  } catch (error) {
    console.error("Failed to reject post:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
