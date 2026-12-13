"use client";

import Icon from "@/components/Icon";
import { useState, useEffect } from "react";
import Link from "next/link";
import AppHeader from "@/components/AppHeader";
import BottomNav from "@/components/BottomNav";

interface NotificationActor {
  id: string;
  name: string | null;
  role: string;
  designation: string | null;
  image: string | null;
}

interface NotificationItem {
  id: string;
  type: "ANNOUNCEMENT" | "POST_APPROVED" | "POST_REJECTED";
  actorId?: string | null;
  actor?: NotificationActor | null;
  postId?: number | null;
  post?: {
    id: number;
    title: string;
    type: string;
    description: string;
  } | null;
  isRead: boolean;
  createdAt: string;
}

export default function DedicatedNotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    async function loadNotifications() {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const res = await fetch("/api/notifications");
        if (!res.ok) {
          throw new Error("Failed to load notifications.");
        }
        const data = await res.json();
        setNotifications(Array.isArray(data) ? data : []);

        // Auto mark as read
        if (Array.isArray(data) && data.some((n: NotificationItem) => !n.isRead)) {
          fetch("/api/notifications", { method: "PATCH" }).catch(console.error);
        }
      } catch (err: unknown) {
        console.error("Fetch notifications error:", err);
        setErrorMessage((err as Error).message || "Could not fetch notifications.");
      } finally {
        setIsLoading(false);
      }
    }

    loadNotifications();
  }, []);

  const formatRelativeTime = (isoString: string) => {
    const date = new Date(isoString);
    const now = new Date();
    const diffInSecs = Math.floor((now.getTime() - date.getTime()) / 1000);
    if (diffInSecs < 60) return "Just now";
    if (diffInSecs < 3600) return `${Math.floor(diffInSecs / 60)}m ago`;
    if (diffInSecs < 86400) return `${Math.floor(diffInSecs / 3600)}h ago`;
    return `${Math.floor(diffInSecs / 86400)}d ago`;
  };

  const getNotifDetails = (notif: NotificationItem) => {
    switch (notif.type) {
      case "ANNOUNCEMENT":
        return {
          icon: "campaign",
          iconColor: "text-amber-700",
          bgColor: "bg-amber-100 border-amber-300",
          title: "Official Announcement",
          text: notif.post ? `New official announcement: "${notif.post.title}"` : "A new official campus announcement was published.",
        };
      case "POST_APPROVED":
        return {
          icon: "task_alt",
          iconColor: "text-emerald-700",
          bgColor: "bg-emerald-100 border-emerald-300",
          title: "Submission Approved",
          text: notif.post ? `Your post "${notif.post.title}" has been approved and published to the newsletter feed.` : "Your post submission was approved.",
        };
      case "POST_REJECTED":
        return {
          icon: "cancel",
          iconColor: "text-error",
          bgColor: "bg-error-container/40 border-error/30",
          title: "Submission Status Update",
          text: notif.post ? `Your post "${notif.post.title}" requires revisions before approval.` : "Your post submission was not approved.",
        };
      default:
        return {
          icon: "notifications",
          iconColor: "text-primary",
          bgColor: "bg-surface-container-low border-outline-variant",
          title: "Campus Notification",
          text: "Activity update on your post.",
        };
    }
  };

  return (
    <div className="bg-surface-container-low text-on-background min-h-screen flex flex-col font-sans">
      {/* Top Header App Bar */}
      <AppHeader />

      {/* Main Content Area */}
      <main className="flex-grow pt-[84px] pb-[72px] md:pb-12 px-container-padding max-w-3xl mx-auto w-full">
        {/* Banner Header */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 mb-6 shadow-sm flex items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Icon name="notifications" className="text-[24px] text-primary" />
              <h1 className="font-headline-md text-xl font-bold text-on-surface">Campus Activity & Notifications</h1>
            </div>
            <p className="text-xs text-on-surface-variant">
              Stay informed with approval updates, official department announcements, and post discussions.
            </p>
          </div>
        </div>

        {/* Error Banner */}
        {errorMessage && (
          <div className="mb-6 p-4 bg-error-container text-on-error-container border border-error/30 rounded-lg text-xs font-semibold flex items-center gap-2">
            <Icon name="error" className="text-[18px]" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Notifications Stream */}
        {isLoading ? (
          <div className="flex flex-col gap-3">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex gap-3 animate-pulse"
              >
                <div className="w-10 h-10 rounded-full bg-surface-container-highest shrink-0" />
                <div className="flex flex-col gap-2 flex-grow">
                  <div className="h-4 w-1/3 bg-surface-container-highest rounded" />
                  <div className="h-3 w-2/3 bg-surface-container-highest rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-10 text-center flex flex-col items-center gap-3 shadow-sm">
            <Icon name="notifications_off" className="text-[48px] text-on-surface-variant/40" />
            <h3 className="text-base font-bold text-on-surface">No notifications yet</h3>
            <p className="text-xs text-on-surface-variant max-w-sm">
              When your posts are reviewed or announcements are published, they will appear here.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {notifications.map((notif) => {
              const details = getNotifDetails(notif);
              return (
                <Link
                  key={notif.id}
                  href={notif.postId ? `/posts/${notif.postId}` : "/"}
                  className="bg-surface-container-lowest hover:bg-surface-container-low border border-outline-variant rounded-xl p-4 flex items-center justify-between gap-4 transition-all card-hover-fx shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <div className="flex items-center gap-3.5">
                    {/* Icon Badge */}
                    <div
                      className={`w-10 h-10 rounded-full ${details.bgColor} border flex items-center justify-center shrink-0 shadow-sm`}
                    >
                      <Icon name={details.icon} className={`text-[20px] ${details.iconColor}`} />
                    </div>

                    {/* Content */}
                    <div className="flex flex-col gap-0.5">
                      <span className="font-bold text-xs text-on-surface">{details.title}</span>
                      <p className="text-xs text-on-surface-variant leading-snug">{details.text}</p>
                      <span className="text-[10px] text-on-surface-variant/80 font-medium mt-0.5">
                        {formatRelativeTime(notif.createdAt)}
                      </span>
                    </div>
                  </div>

                  <Icon name="chevron_right" className="text-[18px] text-on-surface-variant/50 shrink-0" />
                </Link>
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
