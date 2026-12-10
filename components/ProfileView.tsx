"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import BottomNav from "@/components/BottomNav";

interface UserProfileData {
  id: string;
  name: string | null;
  email: string | null;
  role: "STUDENT" | "TEACHER" | "ADMIN";
  designation: string | null;
  image: string | null;
  department: {
    id: number;
    name: string;
    slug: string;
  } | null;
}

interface PostItem {
  id: number;
  type: "ACHIEVEMENT" | "EVENT" | "OPPORTUNITY";
  title: string;
  description: string;
  imageUrl: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  rejectionReason?: string | null;
  isAnnouncement: boolean;
  announcedAt?: string | null;
  createdAt: string;
  author: {
    id: string;
    name: string | null;
    role: string;
    designation: string | null;
    image: string | null;
  };
  department: {
    id: number;
    name: string;
    slug: string;
  } | null;
  event?: {
    id: number;
    eventDate: string;
    venue: string;
    _count?: {
      rsvps: number;
    };
  } | null;
  _count?: {
    comments: number;
  };
}

export function ProfileView({
  forcedUserId,
  allowEmail = true,
}: {
  forcedUserId?: string;
  allowEmail?: boolean;
}) {
  const { data: session, status: sessionStatus } = useSession();
  const searchParams = useSearchParams();
  const router = useRouter();

  const queryUserId = forcedUserId || searchParams.get("id");
  const targetId = queryUserId || (session?.user?.id ? session.user.id : "me");

  const [user, setUser] = useState<UserProfileData | null>(null);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [isLoadingUser, setIsLoadingUser] = useState(true);
  const [isLoadingPosts, setIsLoadingPosts] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (sessionStatus === "loading") return;

    if (!session && !queryUserId) {
      router.push("/auth/signin");
      return;
    }

    const fetchUserProfile = async () => {
      try {
        setIsLoadingUser(true);
        const res = await fetch(`/api/users/${targetId}`);
        if (!res.ok) {
          if (res.status === 404) {
            setErrorMessage("User profile not found.");
          } else {
            setErrorMessage("Unable to load profile information.");
          }
          setIsLoadingUser(false);
          return;
        }
        const data = await res.json();
        setUser(data);
      } catch (err) {
        console.error("Profile fetch error:", err);
        setErrorMessage("Network error: Could not load user profile.");
      } finally {
        setIsLoadingUser(false);
      }
    };

    const fetchUserPosts = async () => {
      try {
        setIsLoadingPosts(true);
        const res = await fetch(`/api/users/${targetId}/posts`);
        if (res.ok) {
          const data = await res.json();
          setPosts(data);
        }
      } catch (err) {
        console.error("User posts fetch error:", err);
      } finally {
        setIsLoadingPosts(false);
      }
    };

    fetchUserProfile();
    fetchUserPosts();
  }, [targetId, sessionStatus, session, queryUserId, router]);

  // Determine ownership
  const isOwner = Boolean(
    (session?.user?.id && user?.id && session.user.id === user.id) ||
    (session?.user?.email && user?.email && session.user.email === user.email)
  );

  // Email is displayed ONLY if it is the signed-in user's own /profile
  // and NOT on /users/[id] (enforced by allowEmail flag and !queryUserId)
  const canDisplayEmail = allowEmail && isOwner && !queryUserId && Boolean(user?.email);

  const formatName = (name: string | null | undefined) => name || "AJU Member";
  const userInitials = (user?.name || session?.user?.name || "AJ")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  const formatDate = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return "Recent";
    }
  };

  const isTeacherOrAdmin =
    session?.user?.role === "TEACHER" || session?.user?.role === "ADMIN";

  return (
    <div className="bg-surface-container-low text-on-background min-h-screen flex flex-col font-sans pb-24 md:pb-12">
      {/* Top Header App Bar */}
      <AppHeader />

      {/* Main Content Area */}
      <main className="max-w-[1440px] mx-auto w-full md:px-container-padding px-4 pt-[84px] md:grid md:grid-cols-12 md:gap-gutter">
        {/* Left Sidebar (Desktop Only - 4 Tabs + Profile indicator) */}
        <aside className="hidden md:block md:col-span-3 lg:col-span-2">
          <nav className="flex flex-col gap-2 sticky top-24">
            <Link
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-on-surface-variant hover:bg-surface-container-lowest transition-colors font-medium text-xs"
              href="/"
            >
              <span className="material-symbols-outlined text-[20px]">home</span>
              Home
            </Link>
            <Link
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-on-surface-variant hover:bg-surface-container-lowest transition-colors font-medium text-xs"
              href="/posts/create"
            >
              <span className="material-symbols-outlined text-[20px]">add_box</span>
              Post
            </Link>
            <Link
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-on-surface-variant hover:bg-surface-container-lowest transition-colors font-medium text-xs"
              href="/notifications"
            >
              <span className="material-symbols-outlined text-[20px]">notifications</span>
              Notifications
            </Link>
            <Link
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-on-surface-variant hover:bg-surface-container-lowest transition-colors font-medium text-xs"
              href="/events"
            >
              <span className="material-symbols-outlined text-[20px]">event</span>
              Events
            </Link>

            {isTeacherOrAdmin && (
              <Link
                className="flex items-center gap-3 px-4 py-3 rounded-lg text-primary hover:bg-primary/10 transition-colors font-semibold text-xs border border-primary/20 mt-2"
                href="/admin"
              >
                <span className="material-symbols-outlined text-[20px]">admin_panel_settings</span>
                Admin Queue
              </Link>
            )}

            <div className="border-t border-outline-variant my-2" />

            <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-surface-container-lowest border border-outline-variant font-bold text-xs text-primary shadow-sm">
              <span className="material-symbols-outlined text-[20px] icon-fill">account_circle</span>
              User Profile
            </div>
          </nav>
        </aside>

        {/* Center / Main Content Column */}
        <div className="md:col-span-9 lg:col-span-10 flex flex-col gap-6">
          {/* Error Banner */}
          {errorMessage && (
            <div className="p-4 bg-error-container/20 border border-error/30 text-error rounded-xl text-xs font-semibold flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px]">error</span>
                <span>{errorMessage}</span>
              </div>
              <button
                onClick={() => setErrorMessage(null)}
                className="text-on-surface-variant hover:text-error"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>
          )}

          {/* Profile Header Card */}
          {isLoadingUser ? (
            <div className="bg-surface-container-lowest rounded-xl border border-outline-variant overflow-hidden shadow-sm animate-pulse">
              {/* Flat color banner skeleton */}
              <div className="h-32 md:h-44 bg-primary/20 w-full" />
              <div className="px-6 pb-6 pt-16 relative">
                <div className="absolute -top-12 md:-top-16 left-6 w-24 h-24 md:w-32 md:h-32 rounded-xl bg-surface-container-high border-4 border-surface-container-lowest" />
                <div className="h-6 bg-surface-container-high rounded w-48 mb-2" />
                <div className="h-4 bg-surface-container-high rounded w-72 mb-4" />
                <div className="h-4 bg-surface-container-high rounded w-36" />
              </div>
            </div>
          ) : user ? (
            <section className="bg-surface-container-lowest rounded-xl border border-outline-variant overflow-hidden shadow-sm relative">
              {/* Flat Solid Institutional Navy Cover Banner (No gradients) */}
              <div className="h-32 md:h-44 w-full bg-[#1b365d]" />

              <div className="px-4 sm:px-6 pb-6 pt-16 relative">
                {/* Overlapping Avatar */}
                <div className="absolute -top-12 md:-top-16 left-4 sm:left-6 w-24 h-24 md:w-32 md:h-32 rounded-xl border-4 border-surface-container-lowest overflow-hidden bg-primary-container text-on-primary-container shadow-md flex items-center justify-center font-bold text-2xl md:text-3xl">
                  {user.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={user.image}
                      alt={formatName(user.name)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{userInitials}</span>
                  )}
                </div>

                {/* Profile Identity Info (Only real DB fields: name, role, designation, department, email if allowed) */}
                <div className="mt-2 flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="font-headline-md text-xl md:text-2xl font-bold text-on-surface">
                      {formatName(user.name)}
                    </h1>

                    {/* Role Badges */}
                    {user.role === "TEACHER" && (
                      <span className="inline-flex items-center gap-1 bg-tertiary-fixed text-on-tertiary-fixed-variant px-2.5 py-0.5 rounded border border-tertiary-fixed-dim shadow-sm font-label-bold text-xs">
                        <span className="material-symbols-outlined text-[14px]">verified</span>
                        FACULTY
                      </span>
                    )}
                    {user.role === "ADMIN" && (
                      <span className="inline-flex items-center gap-1 bg-primary text-on-primary px-2.5 py-0.5 rounded shadow-sm font-label-bold text-xs">
                        <span className="material-symbols-outlined text-[14px]">shield</span>
                        ADMIN
                      </span>
                    )}
                    {user.role === "STUDENT" && (
                      <span className="inline-flex items-center gap-1 bg-surface-container-high text-on-surface px-2.5 py-0.5 rounded border border-outline-variant shadow-sm font-label-bold text-xs">
                        <span className="material-symbols-outlined text-[14px]">school</span>
                        STUDENT
                      </span>
                    )}
                  </div>

                  {user.designation && (
                    <p className="text-xs md:text-sm text-on-surface-variant font-medium">
                      {user.designation}
                    </p>
                  )}

                  {user.department && (
                    <p className="text-xs text-primary font-semibold flex items-center gap-1">
                      <span className="material-symbols-outlined text-[16px]">apartment</span>
                      {user.department.name}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-x-5 gap-y-2 mt-3 pt-3 border-t border-outline-variant/60 text-secondary text-xs">
                    {/* Email address: only visible on signed-in user's own /profile */}
                    {canDisplayEmail && (
                      <div className="flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[16px] text-outline">mail</span>
                        <span>{user.email}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[16px] text-outline">
                        history_edu
                      </span>
                      <span>{posts.length} Submissions</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          ) : null}

          {/* Post History Feed */}
          <section className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[22px] text-primary">dynamic_feed</span>
                <h2 className="font-headline-md text-base md:text-lg font-bold text-on-surface">
                  {isOwner ? "My Submissions & Post History" : `${formatName(user?.name)}'s Posts`}
                </h2>
                <span className="bg-surface-container-high text-on-surface-variant px-2 py-0.5 rounded text-xs font-bold font-mono">
                  {posts.length}
                </span>
              </div>

              {isOwner && (
                <Link
                  href="/posts/create"
                  className="text-xs font-label-bold text-primary hover:underline flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[16px]">add</span>
                  Create Post
                </Link>
              )}
            </div>

            {/* Posts Content */}
            {isLoadingPosts ? (
              <div className="flex flex-col gap-3">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="p-5 bg-surface-container-lowest border border-outline-variant rounded-xl animate-pulse flex flex-col gap-3 shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-surface-container-high" />
                      <div className="flex flex-col gap-1.5 flex-1">
                        <div className="h-4 bg-surface-container-high rounded w-36" />
                        <div className="h-3 bg-surface-container-high rounded w-20" />
                      </div>
                    </div>
                    <div className="h-4 bg-surface-container-high rounded w-3/4" />
                    <div className="h-3 bg-surface-container-high rounded w-full" />
                  </div>
                ))}
              </div>
            ) : posts.length === 0 ? (
              /* Consistent Empty State */
              <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-8 text-center flex flex-col items-center justify-center shadow-sm">
                <div className="w-12 h-12 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant mb-3">
                  <span className="material-symbols-outlined text-[28px]">article</span>
                </div>
                <h3 className="font-bold text-sm text-on-surface mb-1">
                  {isOwner ? "You haven't submitted any posts yet" : "No posts published yet"}
                </h3>
                <p className="text-xs text-on-surface-variant max-w-sm mb-4">
                  {isOwner
                    ? "Share academic research, departmental achievements, upcoming events, or campus opportunities with the AJU community."
                    : "This user has not published any approved posts yet."}
                </p>
                {isOwner && (
                  <Link
                    href="/posts/create"
                    className="px-5 py-2 rounded-full bg-primary text-on-primary hover:bg-primary-container text-xs font-label-bold transition-all shadow-sm flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[16px]">add</span>
                    Create Your First Post
                  </Link>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {posts.map((post) => {
                  const isPending = post.status === "PENDING";
                  const isRejected = post.status === "REJECTED";

                  return (
                    <article
                      key={post.id}
                      className={`rounded-xl border p-4 sm:p-5 shadow-sm flex flex-col gap-3 transition-colors ${
                        isRejected
                          ? "bg-error-container/10 border-error/30"
                          : "bg-surface-container-lowest border-outline-variant hover:border-primary/40"
                      }`}
                    >
                      {/* Author Header & Status Badges */}
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-primary-container text-on-primary-container font-bold text-xs flex items-center justify-center border border-outline-variant shadow-sm shrink-0">
                            {formatName(post.author.name)
                              .split(" ")
                              .map((w) => w[0])
                              .join("")
                              .substring(0, 2)
                              .toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-xs text-on-surface">
                                {formatName(post.author.name)}
                              </span>
                              {post.author.role !== "STUDENT" && (
                                <span className="bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-bold text-[9px] px-1.5 py-0.2 rounded border border-tertiary-fixed-dim">
                                  Faculty
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-on-surface-variant">
                              {formatDate(post.createdAt)}
                            </span>
                          </div>
                        </div>

                        {/* Status Badges */}
                        <div className="flex items-center gap-2 flex-wrap justify-end">
                          {post.isAnnouncement && (
                            <span className="inline-flex items-center gap-1 bg-tertiary-fixed text-on-tertiary-fixed-variant border border-tertiary-fixed-dim px-2 py-0.5 rounded text-[10px] font-mono font-bold tracking-wider">
                              <span className="material-symbols-outlined text-[12px]">campaign</span>
                              ANNOUNCEMENT
                            </span>
                          )}

                          {isPending && (
                            <span className="bg-surface-container-highest text-on-surface-variant border border-outline-variant px-2 py-0.5 rounded text-[10px] font-mono font-bold tracking-wider">
                              PENDING APPROVAL
                            </span>
                          )}

                          {isRejected && (
                            <span className="bg-error-container text-on-error-container border border-error/20 px-2 py-0.5 rounded text-[10px] font-mono font-bold tracking-wider">
                              REJECTED
                            </span>
                          )}

                          <span className="bg-surface-container-low text-on-surface-variant px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase">
                            {post.type}
                          </span>
                        </div>
                      </div>

                      {/* Rejection Reason Notice (If Rejected) */}
                      {isRejected && post.rejectionReason && (
                        <div className="p-3 bg-error-container/20 border border-error/20 rounded-lg text-xs text-error flex items-start gap-2">
                          <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5">
                            info
                          </span>
                          <div>
                            <span className="font-bold">Editor Feedback: </span>
                            {post.rejectionReason}
                          </div>
                        </div>
                      )}

                      {/* Post Heading First, then Body */}
                      <Link href={`/posts/${post.id}`} className="group block">
                        <h3 className="font-bold text-sm sm:text-base text-on-surface group-hover:text-primary transition-colors">
                          {post.title}
                        </h3>
                      </Link>

                      <p className="text-xs text-on-surface-variant leading-relaxed line-clamp-3">
                        {post.description}
                      </p>

                      {/* Event Details if type is EVENT */}
                      {post.event && (
                        <div className="p-3 bg-surface-container-low border border-outline-variant rounded-lg flex flex-wrap items-center gap-4 text-xs text-on-surface">
                          <div className="flex items-center gap-1.5 text-primary font-medium">
                            <span className="material-symbols-outlined text-[16px]">calendar_today</span>
                            {formatDate(post.event.eventDate)}
                          </div>
                          <div className="flex items-center gap-1.5 text-on-surface-variant">
                            <span className="material-symbols-outlined text-[16px]">location_on</span>
                            {post.event.venue}
                          </div>
                          {post.event._count?.rsvps !== undefined && (
                            <div className="flex items-center gap-1.5 text-secondary font-medium ml-auto">
                              <span className="material-symbols-outlined text-[16px]">how_to_reg</span>
                              {post.event._count.rsvps} RSVPs
                            </div>
                          )}
                        </div>
                      )}

                      {/* Bottom Footer Actions */}
                      <div className="flex items-center justify-between pt-2 border-t border-outline-variant/60">
                        <Link
                          href={`/posts/${post.id}`}
                          className="flex items-center gap-1.5 text-secondary hover:text-primary transition-colors text-xs font-medium"
                        >
                          <span className="material-symbols-outlined text-[18px]">chat_bubble_outline</span>
                          <span>{post._count?.comments ?? 0} Comments</span>
                        </Link>

                        <Link
                          href={`/posts/${post.id}`}
                          className="text-xs font-label-bold text-primary hover:underline flex items-center gap-0.5"
                        >
                          View Thread
                          <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>

      {/* ── Exact 4-Tab Mobile Bottom Navigation (Home, Post, Notifications, Events) ── */}
      <BottomNav />
    </div>
  );
}
