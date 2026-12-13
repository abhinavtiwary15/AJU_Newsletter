import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PostStatus, PostType } from "@prisma/client";
import { checkUserContentLimit } from "@/lib/ratelimit";
import { stripHtml } from "@/lib/sanitize";
import { imageUrlError, isAllowedImageUrl } from "@/lib/image-policy.mjs";
import { viewerRsvpSelection, withRsvpSummary } from "@/lib/events";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const { searchParams } = new URL(request.url);

    const typeParam = searchParams.get("type");
    const departmentIdParam = searchParams.get("departmentId");

    // Build filter criteria
    // HARD RULE: Always filter by status === APPROVED. Never return PENDING or REJECTED.
    const where: {
      status: PostStatus;
      type?: PostType;
      departmentId?: number;
    } = {
      status: PostStatus.APPROVED,
    };

    if (typeParam && Object.values(PostType).includes(typeParam as PostType)) {
      where.type = typeParam as PostType;
    }

    if (departmentIdParam) {
      const parsedDeptId = parseInt(departmentIdParam, 10);
      if (!isNaN(parsedDeptId)) {
        where.departmentId = parsedDeptId;
      }
    }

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
            ...viewerRsvpSelection(session?.user?.id),
          },
        },
        _count: {
          select: {
            comments: true,
          },
        },
      },
    });

    return NextResponse.json(
      posts.map(({ event, ...post }) => ({ ...post, event: event && withRsvpSummary(event) })),
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("Failed to fetch posts:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

const createPostSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Title is required")
      .max(150, "Title cannot exceed 150 characters"),
    description: z
      .string()
      .trim()
      .min(1, "Description is required")
      .max(5000, "Description cannot exceed 5000 characters"),
    type: z.enum(["ACHIEVEMENT", "EVENT", "OPPORTUNITY"]),
    imageUrl: z
      .string()
      .trim()
      .max(1000, "Image URL too long")
      .refine((val) => val === "" || isAllowedImageUrl(val), imageUrlError)
      .optional()
      .nullable(),
    departmentId: z
      .union([z.number(), z.string().transform((v) => parseInt(v, 10))])
      .refine((val) => val === null || (typeof val === "number" && !Number.isNaN(val)), "Invalid department")
      .optional()
      .nullable(),
    eventDate: z
      .string()
      .max(100)
      .refine((val) => !val || !Number.isNaN(Date.parse(val)), "Invalid event date")
      .optional(),
    venue: z.string().trim().max(150, "Venue cannot exceed 150 characters").optional(),
  })
  .refine(
    (data) => {
      if (data.type === "EVENT") {
        return !!data.eventDate && !Number.isNaN(Date.parse(data.eventDate)) && !!data.venue?.trim();
      }
      return true;
    },
    {
      message: "Valid event date and venue are required for Event post type",
      path: ["eventDate"],
    }
  );

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized: Signed-in user required" }, { status: 401 });
    }

    const dbUser = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true },
    });

    if (!dbUser) {
      return NextResponse.json({ error: "Unauthorized: Signed-in user required" }, { status: 401 });
    }

    const authorId = dbUser.id;
    const body = await request.json();

    // Rate limit check: 20 per hour per user
    const rateCheck = await checkUserContentLimit(authorId, "posts");
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: rateCheck.message || "You have reached the posting limit of 20 posts per hour. Please try again later." },
        { status: rateCheck.status || 429 }
      );
    }

    const parseResult = createPostSchema.safeParse(body);
    if (!parseResult.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parseResult.error.format() },
        { status: 400 }
      );
    }

    const data = parseResult.data;

    // Validate departmentId exists if provided
    let resolvedDeptId: number | null = null;
    if (typeof data.departmentId === "number" && !Number.isNaN(data.departmentId)) {
      const dept = await prisma.department.findUnique({
        where: { id: data.departmentId },
        select: { id: true },
      });
      if (!dept) {
        return NextResponse.json({ error: "Invalid department selected" }, { status: 400 });
      }
      resolvedDeptId = dept.id;
    }

    // Sanitize user-provided text against HTML injection
    const sanitizedTitle = stripHtml(data.title);
    const sanitizedDescription = stripHtml(data.description);
    const sanitizedVenue = data.venue ? stripHtml(data.venue) : null;

    if (!sanitizedTitle || !sanitizedDescription) {
      return NextResponse.json(
        { error: "Title and description cannot be empty after sanitization" },
        { status: 400 }
      );
    }

    const event = data.type === "EVENT" && data.eventDate && sanitizedVenue
      ? { create: { eventDate: new Date(data.eventDate), venue: sanitizedVenue } }
      : undefined;
    if (data.type === "EVENT" && !event) {
      return NextResponse.json(
        { error: "Event venue cannot be empty after sanitization." },
        { status: 400 }
      );
    }

    const post = await prisma.post.create({
      data: {
        title: sanitizedTitle,
        description: sanitizedDescription,
        imageUrl: data.imageUrl || null,
        type: data.type as PostType,
        status: PostStatus.PENDING, // Always PENDING regardless of role - no exceptions
        isAnnouncement: false,
        authorId,
        departmentId: resolvedDeptId,
        event,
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
          },
        },
      },
    });

    return NextResponse.json(post);
  } catch (error) {
    console.error("Failed to create post:", error);
    return NextResponse.json({ error: "Failed to create post" }, { status: 500 });
  }
}
