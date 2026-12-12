import type { Prisma } from "@prisma/client";

/** An event remains open for RSVP through its scheduled start time. */
export function isRsvpOpen(eventDate: string | Date, now = new Date()) {
  const startsAt = typeof eventDate === "string" ? Date.parse(eventDate) : eventDate.getTime();
  return startsAt >= now.getTime();
}

export function viewerRsvpSelection(viewerId: string | undefined) {
  const where: Prisma.EventRsvpWhereInput = viewerId ? { userId: viewerId } : { id: { in: [] } };
  return {
    rsvps: { where, select: { id: true } },
    _count: { select: { rsvps: true } },
  } as const;
}

export function withRsvpSummary<T extends { rsvps: { id: number }[]; _count: { rsvps: number } }>(
  { rsvps, _count, ...event }: T
) {
  return { ...event, rsvped: rsvps.length > 0, rsvpCount: _count.rsvps };
}
