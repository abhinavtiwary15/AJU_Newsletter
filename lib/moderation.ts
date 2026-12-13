import { NotificationType, PostStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type ModerationAction =
  | { type: "approve" }
  | { type: "reject"; reason: string }
  | { type: "announce" };

const postDetails = {
  author: {
    select: { id: true, name: true, role: true, designation: true, image: true },
  },
};

export async function moderatePost(postId: number, actorId: string, action: ModerationAction) {
  const result = await prisma.$transaction(async (tx) => {
    // Hold the post lock through notification insertion so retries see a complete action.
    const [current] = await tx.$queryRaw<{ status: PostStatus; isAnnouncement: boolean }[]>`
      SELECT "status", "isAnnouncement" FROM "Post" WHERE "id" = ${postId} FOR UPDATE
    `;
    if (!current) return { status: 404, body: { error: "Post not found" } };

    const announcement = action.type === "announce";
    const nextStatus = action.type === "reject" ? PostStatus.REJECTED : PostStatus.APPROVED;
    const alreadyApplied = announcement ? current.isAnnouncement : current.status === nextStatus;
    if (alreadyApplied) {
      const post = await tx.post.findUniqueOrThrow({ where: { id: postId }, include: postDetails });
      return { status: 200, body: post };
    }

    if (announcement ? current.status !== PostStatus.APPROVED : current.status !== PostStatus.PENDING) {
      const error = announcement
        ? "Only approved posts can be marked as announcements."
        : "This post has already been reviewed.";
      return { status: announcement ? 400 : 409, body: { error } };
    }

    const post = await tx.post.update({
      where: { id: postId },
      data: announcement
        ? { isAnnouncement: true, announcedAt: new Date() }
        : { status: nextStatus, rejectionReason: action.type === "reject" ? action.reason : null },
      include: postDetails,
    });

    if (announcement) {
      const recipients = await tx.user.findMany({ select: { id: true } });
      await tx.notification.createMany({
        data: recipients.map(({ id }) => ({
          recipientId: id,
          actorId,
          type: NotificationType.ANNOUNCEMENT,
          postId,
        })),
      });
    } else {
      await tx.notification.create({
        data: {
          recipientId: post.authorId,
          actorId,
          type: action.type === "approve" ? NotificationType.POST_APPROVED : NotificationType.POST_REJECTED,
          postId,
        },
      });
    }
    return { status: 200, body: post };
  });

  return NextResponse.json(result.body, { status: result.status });
}
