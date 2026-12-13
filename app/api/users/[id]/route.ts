import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PostStatus, PostType } from "@prisma/client";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await params;
    if (!rawId) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 });
    }

    const session = await getServerSession(authOptions);
    const sessionEmail = session?.user?.email;

    let targetUserId = rawId;

    if (rawId === "me") {
      if (!sessionEmail) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const selfUser = await prisma.user.findUnique({
        where: { email: sessionEmail },
        select: { id: true },
      });
      if (!selfUser) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }
      targetUserId = selfUser.id;
    }

    const user = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        designation: true,
        image: true,
        department: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        _count: {
          select: {
            posts: true,
            comments: true,
            rsvps: true,
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const isOwner = Boolean(
      (session?.user?.id && session.user.id === user.id) ||
      (sessionEmail && sessionEmail === user.email)
    );

    const approvedAchievements = isOwner
      ? await prisma.post.count({
          where: { authorId: user.id, type: PostType.ACHIEVEMENT, status: PostStatus.APPROVED },
        })
      : undefined;

    // Profile activity and email are provided to the account owner.
    const sanitizedUser = {
      ...user,
      email: isOwner ? user.email : null,
      approvedAchievements,
    };

    return NextResponse.json(sanitizedUser);
  } catch (error) {
    console.error("Failed to fetch user profile:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
