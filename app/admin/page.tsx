"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import BottomNav from "@/components/BottomNav";

interface AdminPostItem {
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
  };
  department: {
    id: number;
    name: string;
  } | null;
  event?: {
    id: number;
    eventDate: string;
    venue: string;
  } | null;
}

export default function AdminQueuePage() {
  const { data: session, status: sessionStatus } = useSession();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<"PENDING" | "APPROVED">("PENDING");
  const [posts, setPosts] = useState<AdminPostItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Server/Role Verification & Guard
  useEffect(() => {
    if (sessionStatus === "loading") return;

    if (!session || !session.user) {
      router.push("/auth/signin");
      return;
    }

    const userRole = (session.user as { role?: string }).role;
    if (userRole !== "TEACHER" && userRole !== "ADMIN") {
      // Redirect non-teachers/admins away immediately!
      router.push("/");
    }
  }, [session, sessionStatus, router]);

  useEffect(() => {
    async function loadAdminPosts() {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const res = await fetch(`/api/admin/posts?status=${activeTab}`);
        if (!res.ok) {
          if (res.status === 403) {
            router.push("/");
            return;
          }
          throw new Error("Failed to load admin queue posts.");
        }
        const data = await res.json();
        setPosts(data);
      } catch (err: unknown) {
        console.error("Admin fetch error:", err);
        setErrorMessage((err as Error).message || "Could not fetch posts.");
      } finally {
        setIsLoading(false);
      }
    }

    if (sessionStatus === "authenticated") {
      loadAdminPosts();
    }
  }, [activeTab, sessionStatus, router]);

  const handleApprove = async (postId: number) => {
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/posts/${postId}/approve`, { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Approval failed");
      }

      setPosts((prev) => prev.filter((p) => p.id !== postId));
      setActionMessage(`Post #${postId} approved successfully.`);
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err) {
      console.error(err);
      setErrorMessage((err as Error).message || "Failed to approve post.");
    }
  };

  const handleReject = async (postId: number) => {
    const reason = prompt("Reason for rejection:", "Does not meet submission guidelines");
    if (reason === null) return; // User cancelled

    setErrorMessage(null);
    try {
      const res = await fetch(`/api/posts/${postId}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rejectionReason: reason }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Rejection failed");
      }

      setPosts((prev) => prev.filter((p) => p.id !== postId));
      setActionMessage(`Post #${postId} rejected.`);
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err) {
      console.error(err);
      setErrorMessage((err as Error).message || "Failed to reject post.");
    }
  };

  const handleAnnounce = async (postId: number) => {
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/posts/${postId}/announce`, { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Mark as announcement failed");
      }

      const updated = await res.json();
      setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, ...updated } : p)));
      setActionMessage(`Post #${postId} is now an Official Announcement! Notification sent to all users.`);
      setTimeout(() => setActionMessage(null), 5000);
    } catch (err) {
      console.error(err);
      setErrorMessage((err as Error).message || "Failed to mark post as announcement.");
    }
  };

  if (sessionStatus === "loading") {
    return (
      <div className="min-h-screen bg-surface-container-low flex items-center justify-center">
        <span className="material-symbols-outlined text-[36px] text-primary animate-spin">
          progress_activity
        </span>
      </div>
    );
  }

  return (
    <div className="bg-surface-container-low text-on-background min-h-screen flex flex-col font-sans">
      {/* Top App Header */}
      <AppHeader />

      {/* Main Content Area */}
      <main className="flex-grow pt-[84px] pb-24 md:pb-12 px-container-padding max-w-4xl mx-auto w-full">
        {/* Banner Header */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 mb-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="material-symbols-outlined text-[24px] text-primary">admin_panel_settings</span>
              <h1 className="font-headline-md text-xl md:text-2xl font-bold text-on-surface">
                Department Newsletter Approval Queue
              </h1>
            </div>
            <p className="text-xs text-on-surface-variant">
              Review pending post submissions from students and faculty. Approved posts enter the newsletter feed; high-priority notices can be marked as Official Announcements.
            </p>
          </div>
        </div>

        {/* Success Action Notification Toast */}
        {actionMessage && (
          <div className="mb-6 p-4 bg-primary-container/30 text-on-primary-container border border-primary/30 rounded-lg text-xs font-semibold flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-primary">check_circle</span>
              <span>{actionMessage}</span>
            </div>
            <button onClick={() => setActionMessage(null)} className="hover:opacity-80 p-1">
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          </div>
        )}

        {/* Error Banner */}
        {errorMessage && (
          <div className="mb-6 p-4 bg-error-container text-on-error-container border border-error/30 rounded-lg text-xs font-semibold flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">error</span>
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Tab Controls: Pending Queue vs Approved Posts */}
        <div className="flex items-center gap-2 mb-6 border-b border-outline-variant pb-2">
          <button
            onClick={() => setActiveTab("PENDING")}
            className={`px-4 py-2 rounded-lg text-xs font-label-bold flex items-center gap-2 transition-all ${
              activeTab === "PENDING"
                ? "bg-primary text-on-primary shadow-sm"
                : "bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:bg-surface-container-low"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">pending_actions</span>
            Pending Submissions
          </button>

          <button
            onClick={() => setActiveTab("APPROVED")}
            className={`px-4 py-2 rounded-lg text-xs font-label-bold flex items-center gap-2 transition-all ${
              activeTab === "APPROVED"
                ? "bg-primary text-on-primary shadow-sm"
                : "bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:bg-surface-container-low"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">verified</span>
            Approved Posts
          </button>

          {session?.user && (session.user as { role?: string }).role === "ADMIN" && (
            <Link
              href="/admin/users"
              className="ml-auto px-4 py-2 rounded-lg text-xs font-label-bold flex items-center gap-2 bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:text-primary hover:bg-surface-container-low transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">manage_accounts</span>
              Manage Users
            </Link>
          )}
        </div>

        {/* Queue Items Listing */}
        {isLoading ? (
          <div className="flex flex-col gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 animate-pulse flex flex-col gap-3"
              >
                <div className="h-4 w-1/3 bg-surface-container-highest rounded" />
                <div className="h-6 w-3/4 bg-surface-container-highest rounded" />
                <div className="h-16 w-full bg-surface-container-highest rounded" />
              </div>
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-10 text-center flex flex-col items-center gap-3 shadow-sm">
            <span className="material-symbols-outlined text-[48px] text-on-surface-variant/40">
              task_alt
            </span>
            <h3 className="text-base font-bold text-on-surface">
              {activeTab === "PENDING"
                ? "No pending submissions in queue"
                : "No approved posts found"}
            </h3>
            <p className="text-xs text-on-surface-variant max-w-sm">
              {activeTab === "PENDING"
                ? "All newsletter post submissions have been reviewed."
                : "Approved posts will be listed here for management and announcement tagging."}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {posts.map((post) => (
              <div
                key={post.id}
                className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6 flex flex-col gap-4 shadow-sm"
              >
                {/* Header Row: Type Badge, Dept Tag, Author Info */}
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container font-bold text-xs flex items-center justify-center shrink-0 border border-outline-variant">
                      {post.author.name
                        ? post.author.name.split(" ").map((w) => w[0]).join("").substring(0, 2).toUpperCase()
                        : "U"}
                    </div>
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-on-surface">{post.author.name}</span>
                        <span className="text-[10px] font-label-bold px-1.5 py-0.2 rounded border bg-surface-container-low text-on-surface-variant">
                          {post.author.role}
                        </span>
                      </div>
                      <span className="text-xs text-on-surface-variant">
                        {post.author.designation || post.author.role}
                        {post.department && ` • ${post.department.name}`}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-label-bold px-2.5 py-1 rounded-full border bg-primary-container/20 text-primary border-primary/30">
                      {post.type}
                    </span>
                    {post.isAnnouncement && (
                      <span className="text-xs font-label-bold px-2.5 py-1 rounded-full border bg-amber-100 text-amber-900 border-amber-300 flex items-center gap-1">
                        <span className="material-symbols-outlined text-[14px] icon-fill text-amber-700">campaign</span>
                        Announcement
                      </span>
                    )}
                  </div>
                </div>

                {/* Content */}
                <div className="flex flex-col gap-1">
                  <h3 className="font-headline-md text-base font-bold text-on-surface">{post.title}</h3>
                  <p className="text-xs text-on-surface-variant leading-relaxed">{post.description}</p>

                  {post.type === "EVENT" && post.event && (
                    <div className="mt-2 p-3 bg-tertiary-container/20 border border-tertiary-container/30 rounded-lg text-xs flex items-center gap-4">
                      <div className="flex items-center gap-1.5 text-tertiary font-bold">
                        <span className="material-symbols-outlined text-[16px]">calendar_month</span>
                        <span>{new Date(post.event.eventDate).toLocaleString()}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-on-surface-variant">
                        <span className="material-symbols-outlined text-[16px]">location_on</span>
                        <span>{post.event.venue}</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Actions Row */}
                <div className="flex items-center justify-between border-t border-outline-variant/60 pt-3 mt-1">
                  <span className="text-[11px] text-on-surface-variant">
                    Submitted: {new Date(post.createdAt).toLocaleDateString()}
                  </span>

                  <div className="flex items-center gap-2">
                    {activeTab === "PENDING" ? (
                      <>
                        <button
                          onClick={() => handleReject(post.id)}
                          className="px-3.5 py-1.5 rounded-full border border-error/40 text-error hover:bg-error-container/30 text-xs font-label-bold transition-colors flex items-center gap-1"
                        >
                          <span className="material-symbols-outlined text-[16px]">close</span>
                          Reject
                        </button>
                        <button
                          onClick={() => handleApprove(post.id)}
                          className="px-4 py-1.5 rounded-full bg-primary text-on-primary hover:bg-primary-container text-xs font-label-bold transition-colors shadow-sm flex items-center gap-1"
                        >
                          <span className="material-symbols-outlined text-[16px]">check</span>
                          Approve Post
                        </button>
                      </>
                    ) : (
                      <>
                        {!post.isAnnouncement && (session?.user as { role?: string })?.role === "ADMIN" && (
                          <button
                            onClick={() => handleAnnounce(post.id)}
                            className="px-4 py-1.5 rounded-full bg-amber-600 text-white hover:bg-amber-700 text-xs font-label-bold transition-all shadow-sm flex items-center gap-1"
                          >
                            <span className="material-symbols-outlined text-[16px]">campaign</span>
                            Mark as Announcement
                          </button>
                        )}
                        <Link
                          href={`/posts/${post.id}`}
                          className="px-3.5 py-1.5 rounded-full border border-outline-variant text-on-surface-variant hover:bg-surface-container-low text-xs font-label-bold"
                        >
                          View Detail
                        </Link>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* ── Exact 4-Tab Mobile Bottom Navigation (Home, Post, Notifications, Events) ── */}
      <BottomNav />
    </div>
  );
}
