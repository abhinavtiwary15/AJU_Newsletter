"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import AppHeader from "@/components/AppHeader";
import BottomNav from "@/components/BottomNav";

interface EventAuthor {
  id: string;
  name: string | null;
  role: "STUDENT" | "TEACHER" | "ADMIN";
  designation: string | null;
  image: string | null;
}

interface EventDepartment {
  id: number;
  name: string;
  slug: string;
}

interface EventPost {
  id: number;
  type: string;
  title: string;
  description: string;
  imageUrl: string | null;
  createdAt: string;
  author: EventAuthor;
  department: EventDepartment | null;
}

interface EventRecord {
  id: number;
  postId: number;
  eventDate: string;
  venue: string;
  post: EventPost;
  rsvps: { userId: string }[];
  _count: {
    rsvps: number;
  };
}

export default function DedicatedEventsPage() {
  const { data: session } = useSession();

  const [departments, setDepartments] = useState<EventDepartment[]>([]);
  const [eventTab, setEventTab] = useState<"UPCOMING" | "PAST">("UPCOMING");
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string>("");

  const [upcomingEvents, setUpcomingEvents] = useState<EventRecord[]>([]);
  const [pastEvents, setPastEvents] = useState<EventRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // User RSVP Tracking State
  const [userRsvps, setUserRsvps] = useState<Record<number, boolean>>({});
  const [rsvpCounts, setRsvpCounts] = useState<Record<number, number>>({});

  const currentUserId = session?.user?.id || "";

  useEffect(() => {
    fetch("/api/departments")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setDepartments(data);
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    async function loadEventsData() {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const url = selectedDepartmentId
          ? `/api/events?departmentId=${selectedDepartmentId}`
          : "/api/events";
        const res = await fetch(url);
        if (!res.ok) throw new Error("Failed to load events.");
        const data = await res.json();

        const upcoming: EventRecord[] = data.upcoming || [];
        const past: EventRecord[] = data.past || [];

        setUpcomingEvents(upcoming);
        setPastEvents(past);

        // Populate initial user RSVP maps
        const rsvpState: Record<number, boolean> = {};
        const countState: Record<number, number> = {};

        [...upcoming, ...past].forEach((ev) => {
          countState[ev.id] = ev._count?.rsvps || 0;
          if (currentUserId && ev.rsvps?.some((r) => r.userId === currentUserId)) {
            rsvpState[ev.id] = true;
          }
        });

        setUserRsvps(rsvpState);
        setRsvpCounts(countState);
      } catch (err: unknown) {
        console.error("Fetch events error:", err);
        setErrorMessage((err as Error).message || "Could not load events.");
      } finally {
        setIsLoading(false);
      }
    }

    loadEventsData();
  }, [selectedDepartmentId, currentUserId]);

  const handleRsvpToggle = async (eventId: number) => {
    try {
      // Optimistic update
      const currentlyRsvped = !!userRsvps[eventId];
      setUserRsvps((prev) => ({ ...prev, [eventId]: !currentlyRsvped }));
      setRsvpCounts((prev) => ({
        ...prev,
        [eventId]: (prev[eventId] || 0) + (currentlyRsvped ? -1 : 1),
      }));

      const res = await fetch(`/api/events/${eventId}/rsvp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      if (!res.ok) {
        // Revert on error
        setUserRsvps((prev) => ({ ...prev, [eventId]: currentlyRsvped }));
        setRsvpCounts((prev) => ({
          ...prev,
          [eventId]: (prev[eventId] || 0) + (currentlyRsvped ? 1 : -1),
        }));
        const errData = await res.json().catch(() => ({}));
        setErrorMessage(errData.error || "Failed to update RSVP. Please try again.");
        return;
      }

      const result = await res.json();
      setUserRsvps((prev) => ({ ...prev, [eventId]: result.rsvped }));
      setRsvpCounts((prev) => ({ ...prev, [eventId]: result.rsvpCount }));
    } catch (err) {
      console.error("RSVP error:", err);
    }
  };

  const formatName = (name: string | null) => name || "AJU Member";

  const formatEventDateParts = (isoString: string) => {
    const date = new Date(isoString);
    return {
      month: date.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
      day: date.getDate(),
      fullDate: date.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      time: date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
    };
  };

  const activeEventsList = eventTab === "UPCOMING" ? upcomingEvents : pastEvents;

  return (
    <div className="bg-surface-container-low text-on-background min-h-screen flex flex-col font-sans">
      {/* Top App Header */}
      <AppHeader />

      {/* Main Content Area */}
      <main className="flex-grow pt-[84px] pb-[72px] md:pb-12 px-container-padding max-w-4xl mx-auto w-full">
        {/* Banner Header */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 mb-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="material-symbols-outlined text-[24px] text-tertiary">calendar_month</span>
              <h1 className="font-headline-md text-xl md:text-2xl font-bold text-on-surface">
                Campus Engineering & IT Events
              </h1>
            </div>
            <p className="text-xs text-on-surface-variant">
              Discover upcoming academic symposiums, robotics challenges, and technical workshops across departments.
            </p>
          </div>

          <Link
            href="/posts/create"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full font-label-bold text-xs bg-tertiary text-on-tertiary hover:bg-tertiary-container transition-all shadow-sm self-start md:self-auto"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            Submit Event Post
          </Link>
        </div>

        {/* Error Banner */}
        {errorMessage && (
          <div className="mb-6 p-4 bg-error-container text-on-error-container border border-error/30 rounded-lg text-xs font-semibold flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">error</span>
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Controls Bar: Tab Selector & Department Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 bg-surface-container-lowest border border-outline-variant p-3.5 rounded-xl shadow-sm">
          {/* Upcoming vs Past Tabs */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setEventTab("UPCOMING")}
              className={`px-4 py-1.5 rounded-full text-xs font-label-bold transition-all flex items-center gap-1.5 ${
                eventTab === "UPCOMING"
                  ? "bg-tertiary text-on-tertiary shadow-sm font-semibold"
                  : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container-highest border border-outline-variant"
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">upcoming</span>
              Upcoming Events ({upcomingEvents.length})
            </button>

            <button
              onClick={() => setEventTab("PAST")}
              className={`px-4 py-1.5 rounded-full text-xs font-label-bold transition-all flex items-center gap-1.5 ${
                eventTab === "PAST"
                  ? "bg-tertiary text-on-tertiary shadow-sm font-semibold"
                  : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container-highest border border-outline-variant"
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">history</span>
              Past Events ({pastEvents.length})
            </button>
          </div>

          {/* Department Filter Dropdown */}
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <span className="material-symbols-outlined text-[18px] text-on-surface-variant">domain</span>
            <select
              value={selectedDepartmentId}
              onChange={(e) => setSelectedDepartmentId(e.target.value)}
              className="text-xs font-label-bold bg-surface-container-low border border-outline-variant text-on-surface rounded-md px-3 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer hover:bg-surface-container-lowest transition-colors"
            >
              <option value="">All Departments</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Events Grid Stream */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col gap-3 animate-pulse"
              >
                <div className="h-6 w-1/3 bg-surface-container-highest rounded" />
                <div className="h-8 w-3/4 bg-surface-container-highest rounded" />
                <div className="h-16 w-full bg-surface-container-highest rounded" />
              </div>
            ))}
          </div>
        ) : activeEventsList.length === 0 ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-10 text-center flex flex-col items-center gap-3 shadow-sm">
            <span className="material-symbols-outlined text-[48px] text-on-surface-variant/40">
              event_busy
            </span>
            <h3 className="text-base font-bold text-on-surface">
              No {eventTab.toLowerCase()} events found
            </h3>
            <p className="text-xs text-on-surface-variant max-w-sm">
              {selectedDepartmentId
                ? "No events found for this department. Try selecting All Departments."
                : `There are currently no ${eventTab.toLowerCase()} events scheduled.`}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeEventsList.map((eventRec) => {
              const dateInfo = formatEventDateParts(eventRec.eventDate);
              const post = eventRec.post;
              const isRsvped = !!userRsvps[eventRec.id];
              const count = rsvpCounts[eventRec.id] ?? (eventRec._count?.rsvps || 0);

              return (
                <article
                  key={eventRec.id}
                  className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between gap-4 shadow-sm card-hover-fx"
                >
                  <div className="flex flex-col gap-3">
                    {/* Date Lockup Badge + Author */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg bg-tertiary-container text-on-tertiary-container border border-tertiary/20 flex flex-col items-center justify-center shrink-0 shadow-sm">
                          <span className="font-bold text-[10px] tracking-wider uppercase text-tertiary">
                            {dateInfo.month}
                          </span>
                          <span className="font-headline-md text-base font-bold text-on-surface">
                            {dateInfo.day}
                          </span>
                        </div>

                        <div className="flex flex-col">
                          <span className="font-bold text-xs text-on-surface">
                            {formatName(post.author.name)}
                          </span>
                          <span className="text-[11px] text-on-surface-variant">
                            {post.department ? post.department.name : "Engineering & IT"}
                          </span>
                        </div>
                      </div>

                      <span className="text-[10px] font-label-bold text-tertiary bg-tertiary-container/30 px-2.5 py-0.5 rounded-full border border-tertiary-container">
                        Event
                      </span>
                    </div>

                    {/* Title & Description */}
                    <div className="flex flex-col gap-1.5 pt-1">
                      <h3 className="font-headline-md text-base font-bold text-on-surface hover:text-primary transition-colors">
                        <Link href={`/posts/${post.id}`}>{post.title}</Link>
                      </h3>
                      <p className="text-xs text-on-surface-variant leading-relaxed line-clamp-3">
                        {post.description}
                      </p>
                    </div>

                    {/* Event Venue & Time details */}
                    <div className="p-3 bg-surface-container-low border border-outline-variant/60 rounded-lg flex flex-col gap-1.5 text-xs text-on-surface-variant">
                      <div className="flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[16px] text-tertiary">schedule</span>
                        <span>{dateInfo.fullDate} at {dateInfo.time}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[16px] text-tertiary">location_on</span>
                        <span>{eventRec.venue}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions Bar: RSVP Button + Count */}
                  <div className="flex items-center justify-between border-t border-outline-variant/60 pt-3 mt-1">
                    <span className="text-xs font-label-bold text-on-surface flex items-center gap-1">
                      <span className="material-symbols-outlined text-[16px] text-tertiary">group</span>
                      {count} Attending
                    </span>

                    {eventTab === "UPCOMING" ? (
                      <button
                        onClick={() => handleRsvpToggle(eventRec.id)}
                        className={`px-4 py-1.5 rounded-full text-xs font-label-bold transition-all shadow-sm flex items-center gap-1.5 ${
                          isRsvped
                            ? "bg-tertiary text-on-tertiary font-semibold"
                            : "border border-tertiary text-tertiary hover:bg-tertiary-container/40"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          {isRsvped ? "event_available" : "event"}
                        </span>
                        {isRsvped ? "Attending (RSVP'd)" : "RSVP Now"}
                      </button>
                    ) : (
                      <span className="text-[11px] text-on-surface-variant font-medium italic">
                        Event Concluded
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* ── Exact 4-Tab Mobile Bottom Navigation ── */}
      <BottomNav />
    </div>
  );
}
