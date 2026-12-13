import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PostStatus, Prisma } from "@prisma/client";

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

    // Resolve target user ID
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

    // Verify target user exists
    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, email: true },
    });

    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Determine ownership:
    // If the requesting session is the author, they see PENDING, APPROVED, and REJECTED posts.
    // Otherwise, any other user (or guest) only sees APPROVED posts.
    const isOwner = Boolean(
      (session?.user?.id && session.user.id === targetUser.id) ||
      (sessionEmail && sessionEmail === targetUser.email)
    );

    const where: Prisma.PostWhereInput = {
      authorId: targetUser.id,
      ...(isOwner ? {} : { status: PostStatus.APPROVED }),
    };

    const posts = await prisma.post.findMany({
      where,
      orderBy: {
        createdAt: "desc",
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
        department: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        event: {
          select: {
            id: true,
            eventDate: true,
            venue: true,
            _count: {
              select: {
                rsvps: true,
              },
            },
          },
        },
        _count: {
          select: {
            comments: true,
          },
        },
      },
    });

    return NextResponse.json(posts);
  } catch (error) {
    console.error("Failed to fetch user posts:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
