"use client";

import { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import AppHeader from "@/components/AppHeader";
import BottomNav from "@/components/BottomNav";

interface PostAuthor {
  id: string;
  name: string | null;
  role: "STUDENT" | "TEACHER" | "ADMIN";
  designation: string | null;
  image: string | null;
}

interface PostDepartment {
  id: number;
  name: string;
  slug: string;
}

interface PostEvent {
  id: number;
  eventDate: string;
  venue: string;
  rsvps?: { userId: string }[];
  _count: {
    rsvps: number;
  };
}

interface UpcomingEventItem {
  id: number;
  postId: number;
  eventDate: string;
  venue: string;
  post: {
    id: number;
    title: string;
  };
}

interface PostItem {
  id: number;
  type: "ACHIEVEMENT" | "EVENT" | "OPPORTUNITY";
  title: string;
  description: string;
  imageUrl: string | null;
  isAnnouncement?: boolean;
  announcedAt?: string | null;
  createdAt: string;
  author: PostAuthor;
  department: PostDepartment | null;
  event: PostEvent | null;
  _count: {
    comments: number;
  };
}

interface CommentEntry {
  id: string;
  authorId?: string;
  authorName: string;
  authorRole: string;
  text: string;
  createdAt: string;
  initials: string;
}

const MAX_POST_LENGTH = 5000;
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB limit

const TABS = [
  { label: "All Posts", value: null },
  { label: "Achievements", value: "ACHIEVEMENT" },
  { label: "Events", value: "EVENT" },
  { label: "Opportunities", value: "OPPORTUNITY" },
];

function formatName(name: string | null | undefined): string {
  if (!name) return "User";
  return name
    .split(/[\s._-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

function formatRelativeTime(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = Math.max(0, now.getTime() - date.getTime());
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  const diffWeeks = Math.floor(diffDays / 7);
  const diffMonths = Math.floor(diffDays / 30);
  const diffYears = Math.floor(diffDays / 365);

  if (diffSecs < 60) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  if (diffWeeks < 4) return `${diffWeeks}w ago`;
  if (diffMonths < 12) return `${diffMonths}mo ago`;
  return `${diffYears}y ago`;
}

function formatEventDate(dateString: string) {
  const date = new Date(dateString);
  return {
    month: date.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
    day: date.getDate(),
    time: date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
  };
}

export default function HomePage() {
  const { data: session } = useSession();

  // Departments & Events State
  const [departments, setDepartments] = useState<PostDepartment[]>([]);
  const [upcomingEvents, setUpcomingEvents] = useState<UpcomingEventItem[]>([]);

  // used in JSX below for category tabs, do not remove
  const [activeTab, setActiveTab] = useState<string | null>(null);

  // used in JSX below for department filter dropdown, do not remove
  const [selectedDepartment, setSelectedDepartment] = useState<string | null>(null);

  // Feed Loading State
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Composer State
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [composerTitle, setComposerTitle] = useState("");
  const [composerText, setComposerText] = useState("");
  const [composerType, setComposerType] = useState<"ACHIEVEMENT" | "EVENT" | "OPPORTUNITY">("ACHIEVEMENT");
  const [composerDepartmentId, setComposerDepartmentId] = useState<string>("");
  const [composerEventDate, setComposerEventDate] = useState("");
  const [composerVenue, setComposerVenue] = useState("");

  // Image Upload File State & Preview
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Share State
  const [copiedPostId, setCopiedPostId] = useState<number | null>(null);

  // Comments State (Inline Expanding Panel)
  const [openCommentPostIds, setOpenCommentPostIds] = useState<Set<number>>(new Set());
  const [commentsMap, setCommentsMap] = useState<Record<number, CommentEntry[]>>({});
  const [loadingCommentPostIds, setLoadingCommentPostIds] = useState<Set<number>>(new Set());
  const [submittingCommentPostIds, setSubmittingCommentPostIds] = useState<Set<number>>(new Set());
  const [newCommentInputs, setNewCommentInputs] = useState<Record<number, string>>({});

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [pendingNotice, setPendingNotice] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("message") === "pending" || params.get("submitted") === "true") {
        setPendingNotice("Your post has been submitted successfully and is pending department approval before appearing in the public feed.");
      }
    }
  }, []);

  // used in JSX below for event RSVP toggles, do not remove
  const [rsvpedEventIds, setRsvpedEventIds] = useState<Set<number>>(new Set());
  const [rsvpCounts, setRsvpCounts] = useState<Record<number, number>>({});

  const currentUserId = session?.user?.id || "";

  useEffect(() => {
    fetch("/api/departments")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data)) {
          setDepartments(data);
        }
      })
      .catch(console.error);

    fetch("/api/events")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.upcoming)) {
          setUpcomingEvents(data.upcoming);
        }
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    async function fetchPosts() {
      setIsLoading(true);
      setErrorMessage(null);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);

      try {
        const url = activeTab ? `/api/posts?type=${activeTab}` : "/api/posts";
        const res = await fetch(url, { signal: controller.signal });
        clearTimeout(timeoutId);

        if (res.ok) {
          const data: PostItem[] = await res.json();
          setPosts(data);

          const initialRsvps: Record<number, number> = {};
          const initialUserRsvped = new Set<number>();
          data.forEach((p) => {
            if (p.event) {
              initialRsvps[p.event.id] = p.event._count.rsvps || 0;
              if (currentUserId && p.event.rsvps?.some((r) => r.userId === currentUserId)) {
                initialUserRsvped.add(p.event.id);
              }
            }
          });
          setRsvpCounts(initialRsvps);
          setRsvpedEventIds(initialUserRsvped);
        } else {
          setErrorMessage("Failed to load feed updates. Please try refreshing.");
        }
      } catch (err: unknown) {
        clearTimeout(timeoutId);
        if ((err as Error).name === "AbortError") {
          setErrorMessage("Request timed out while loading feed updates.");
        } else {
          console.error("Failed to fetch posts:", err);
          setErrorMessage("Network error: Could not connect to feed server.");
        }
      } finally {
        setIsLoading(false);
      }
    }
    fetchPosts();
  }, [activeTab, currentUserId]);

  const rawName = session?.user?.name || session?.user?.email?.split("@")[0] || "User";
  const userName = formatName(rawName);
  const userRole = session?.user?.role || "STUDENT";
  const userDesignation =
    session?.user?.designation ||
    (userRole === "ADMIN" ? "Administrator" : userRole === "TEACHER" ? "Faculty Member" : "Student");
  const userDepartment =
    departments.find((d) => d.id === session?.user?.departmentId)?.name ||
    "ARKA JAIN University";

  const userInitials = userName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMessage(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      setErrorMessage("File size exceeds maximum limit of 5MB.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setSelectedFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreviewUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setSelectedFile(null);
    setImagePreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const toggleRsvp = async (eventId: number, initialCount: number) => {
    const currentlyRsvped = rsvpedEventIds.has(eventId);
    const prevCount = rsvpCounts[eventId] ?? initialCount;

    // Optimistic update
    setRsvpedEventIds((prev) => {
      const next = new Set(prev);
      if (currentlyRsvped) next.delete(eventId);
      else next.add(eventId);
      return next;
    });
    setRsvpCounts((prev) => ({
      ...prev,
      [eventId]: currentlyRsvped ? Math.max(0, prevCount - 1) : prevCount + 1,
    }));

    try {
      const res = await fetch(`/api/events/${eventId}/rsvp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      if (!res.ok) {
        throw new Error("Failed to update RSVP.");
      }

      const data = await res.json();
      setRsvpedEventIds((prev) => {
        const next = new Set(prev);
        if (data.rsvped) next.add(eventId);
        else next.delete(eventId);
        return next;
      });
      setRsvpCounts((prev) => ({
        ...prev,
        [eventId]: data.rsvpCount,
      }));
    } catch (err) {
      console.error("RSVP toggle error:", err);
      // Revert optimistic update
      setRsvpedEventIds((prev) => {
        const next = new Set(prev);
        if (currentlyRsvped) next.add(eventId);
        else next.delete(eventId);
        return next;
      });
      setRsvpCounts((prev) => ({
        ...prev,
        [eventId]: prevCount,
      }));
      setErrorMessage("Could not update RSVP. Please try again.");
    }
  };

  const toggleComments = async (postId: number) => {
    const willOpen = !openCommentPostIds.has(postId);
    setOpenCommentPostIds((prev) => {
      const next = new Set(prev);
      if (next.has(postId)) next.delete(postId);
      else next.add(postId);
      return next;
    });

    if (willOpen && !commentsMap[postId]) {
      setLoadingCommentPostIds((prev) => new Set(prev).add(postId));
      try {
        const res = await fetch(`/api/posts/${postId}`);
        if (res.ok) {
          const detail = await res.json();
          const mapped: CommentEntry[] = (detail.comments || []).map(
            (c: {
              id: number;
              text: string;
              createdAt: string;
              author: PostAuthor;
            }) => {
              const name = formatName(c.author?.name);
              return {
                id: String(c.id),
                authorId: c.author?.id,
                authorName: name,
                authorRole:
                  c.author?.role === "ADMIN"
                    ? "Admin"
                    : c.author?.role === "TEACHER"
                    ? "Faculty"
                    : "Student",
                text: c.text,
                createdAt: c.createdAt,
                initials: name
                  .split(" ")
                  .map((w) => w[0])
                  .join("")
                  .substring(0, 2)
                  .toUpperCase(),
              };
            }
          );
          setCommentsMap((prev) => ({ ...prev, [postId]: mapped }));
        }
      } catch (err) {
        console.error("Failed to fetch post comments:", err);
      } finally {
        setLoadingCommentPostIds((prev) => {
          const next = new Set(prev);
          next.delete(postId);
          return next;
        });
      }
    }
  };

  const handleAddComment = async (e: React.FormEvent, postId: number) => {
    e.preventDefault();
    const text = newCommentInputs[postId]?.trim();
    if (!text) return;

    setErrorMessage(null);
    setSubmittingCommentPostIds((prev) => new Set(prev).add(postId));

    try {
      const res = await fetch(`/api/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Failed to post comment.");
        return;
      }

      const name = formatName(data.author?.name || userName);
      const newComment: CommentEntry = {
        id: String(data.id),
        authorId: data.author?.id,
        authorName: name,
        authorRole:
          data.author?.role === "ADMIN"
            ? "Admin"
            : data.author?.role === "TEACHER"
            ? "Faculty"
            : "Student",
        text: data.text,
        createdAt: data.createdAt,
        initials: name
          .split(" ")
          .map((w) => w[0])
          .join("")
          .substring(0, 2)
          .toUpperCase(),
      };

      setCommentsMap((prev) => ({
        ...prev,
        [postId]: [...(prev[postId] || []), newComment],
      }));

      setPosts((prevPosts) =>
        prevPosts.map((p) =>
          p.id === postId
            ? { ...p, _count: { comments: p._count.comments + 1 } }
            : p
        )
      );

      setNewCommentInputs((prev) => ({ ...prev, [postId]: "" }));
    } catch (err) {
      console.error("Failed to submit comment:", err);
      setErrorMessage("Could not submit comment. Please try again.");
    } finally {
      setSubmittingCommentPostIds((prev) => {
        const next = new Set(prev);
        next.delete(postId);
        return next;
      });
    }
  };

  const handleCopyLink = (postId: number) => {
    if (typeof window !== "undefined") {
      const shareUrl = `${window.location.origin}/posts/${postId}`;
      navigator.clipboard.writeText(shareUrl).then(() => {
        setCopiedPostId(postId);
        showToast("Link copied to clipboard!");
        setTimeout(() => setCopiedPostId(null), 2000);
      });
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!composerTitle.trim()) {
      setErrorMessage("Please enter a post title.");
      return;
    }

    if (!composerText.trim()) {
      setErrorMessage("Please enter a post description.");
      return;
    }

    if (composerText.length > MAX_POST_LENGTH) {
      setErrorMessage(`Post exceeds maximum limit of ${MAX_POST_LENGTH} characters.`);
      return;
    }

    if (composerType === "EVENT") {
      if (!composerEventDate || Number.isNaN(Date.parse(composerEventDate))) {
        setErrorMessage("Please enter a valid event date and time.");
        return;
      }
      if (!composerVenue.trim()) {
        setErrorMessage("Please enter the event venue.");
        return;
      }
    }

    setIsSubmitting(true);

    try {
      let uploadedImageUrl: string | null = null;

      if (selectedFile) {
        const uploadFormData = new FormData();
        uploadFormData.append("file", selectedFile);

        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          body: uploadFormData,
        });

        if (uploadRes.ok) {
          const uploadData = await uploadRes.json();
          uploadedImageUrl = uploadData.url;
        } else {
          const errData = await uploadRes.json().catch(() => ({}));
          setErrorMessage(errData.error || "Failed to upload image. Please try again.");
          setIsSubmitting(false);
          return;
        }
      }

      const payload: Record<string, unknown> = {
        title: composerTitle.trim(),
        description: composerText.trim(),
        type: composerType,
        imageUrl: uploadedImageUrl,
        departmentId: composerDepartmentId ? Number(composerDepartmentId) : null,
      };

      if (composerType === "EVENT") {
        payload.eventDate = new Date(composerEventDate).toISOString();
        payload.venue = composerVenue.trim();
      }

      const postRes = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const postData = await postRes.json().catch(() => ({}));
      if (!postRes.ok) {
        setErrorMessage(postData.error || "Couldn't submit post. Please try again.");
        setIsSubmitting(false);
        return;
      }

      setComposerTitle("");
      setComposerText("");
      setComposerEventDate("");
      setComposerVenue("");
      setComposerDepartmentId("");
      setSelectedFile(null);
      setImagePreviewUrl(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setIsComposerOpen(false);
      setPendingNotice(
        "Your post has been submitted successfully and is pending department approval before appearing in the public feed."
      );
      showToast("Submitted for approval!");
    } catch (err) {
      console.error("Failed to create post:", err);
      setErrorMessage("Couldn't post, please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayedPosts = posts.filter((p) => {
    if (activeTab && p.type !== activeTab) return false;
    if (selectedDepartment && p.department?.name !== selectedDepartment) return false;
    return true;
  });

  const getEmptyStateDetails = () => {
    if (selectedDepartment) {
      return {
        icon: "domain_disabled",
        title: `No updates in ${selectedDepartment}`,
        subtitle: "Select a different department or reset the filter.",
        showResetSearch: true,
      };
    }
    switch (activeTab) {
      case "ACHIEVEMENT":
        return {
          icon: "emoji_events",
          title: "No achievements shared yet",
          subtitle: "Be the first to publish a research paper or student achievement.",
          showResetSearch: false,
        };
      case "EVENT":
        return {
          icon: "event_busy",
          title: "No events scheduled in this filter",
          subtitle: "Check back soon for upcoming campus symposia and workshops.",
          showResetSearch: false,
        };
      case "ANNOUNCEMENT":
        return {
          icon: "campaign",
          title: "No announcements published yet",
          subtitle: "Official department announcements will be listed here.",
          showResetSearch: false,
        };
      default:
        return {
          icon: "post_add",
          title: "No posts yet",
          subtitle: "Be the first to share an update with the AJU Engineering community.",
          showResetSearch: false,
        };
    }
  };

  return (
    <div className="bg-surface-container-low text-on-background min-h-screen flex flex-col font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-primary text-on-primary px-4 py-2.5 rounded-lg shadow-lg font-label-bold text-xs flex items-center gap-2 animate-bounce">
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          {toastMessage}
        </div>
      )}

      {/* ── Top App Bar ── */}
      <AppHeader />

      {/* ── Main Layout Container ── */}
      <div className="flex-grow pt-[64px] pb-[88px] md:pb-container-padding px-4 md:px-container-padding w-full max-w-max-width mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-container-padding">
          {/* Left Sidebar (Desktop Only) */}
          <aside className="hidden lg:block lg:col-span-3 pt-stack-md">
            <div className="flex flex-col gap-stack-md sticky top-[88px]">
              {/* Profile Card */}
              <div className="bg-surface-container-lowest border border-outline-variant rounded p-stack-md">
                <div className="flex flex-col items-center text-center">
                  <div
                    aria-label={`${userName}'s avatar`}
                    className="w-16 h-16 rounded-full bg-surface-container-highest border-2 border-surface mb-3 flex items-center justify-center text-primary font-bold text-xl shadow-sm"
                  >
                    {userInitials}
                  </div>
                  <h2 className="font-headline-md text-body-lg text-on-surface font-semibold">
                    {userName}
                  </h2>
                  <p className="font-body-sm text-on-surface-variant font-medium mt-0.5 text-xs">
                    {userDesignation}
                  </p>
                  <p className="font-label-bold text-primary text-[11px] mt-1 font-semibold">
                    {userDepartment}
                  </p>
                </div>
              </div>

              {/* My Activity Stats Card */}
              <div className="bg-surface-container-lowest border border-outline-variant rounded p-stack-md">
                <h3 className="font-headline-md text-[11px] font-semibold text-on-surface-variant border-b border-outline-variant pb-2 mb-2.5 uppercase tracking-wider">
                  My Activity
                </h3>
                <div className="flex flex-col gap-2 text-xs">
                  <div className="flex justify-between items-center text-on-surface-variant hover:bg-surface-container-low p-1.5 rounded transition-colors">
                    <span className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[16px] text-primary">
                        article
                      </span>{" "}
                      Posts Published
                    </span>
                    <span className="font-label-bold text-primary font-semibold">
                      {currentUserId
                        ? posts.filter((p) => p.author.id === currentUserId).length
                        : 0}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-on-surface-variant hover:bg-surface-container-low p-1.5 rounded transition-colors">
                    <span className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[16px] text-primary">
                        emoji_events
                      </span>{" "}
                      Approved Achievements
                    </span>
                    <span className="font-label-bold text-primary font-semibold">
                      {posts.filter((p) => p.type === "ACHIEVEMENT").length}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-on-surface-variant hover:bg-surface-container-low p-1.5 rounded transition-colors">
                    <span className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[16px] text-primary">
                        event_available
                      </span>{" "}
                      Events RSVP&apos;d
                    </span>
                    <span className="font-label-bold text-primary font-semibold">
                      {rsvpedEventIds.size}
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Navigation Card */}
              <div className="bg-surface-container-lowest border border-outline-variant rounded p-stack-md">
                <h3 className="font-headline-md text-[11px] font-semibold text-on-surface-variant border-b border-outline-variant pb-2 mb-2.5 uppercase tracking-wider">
                  Quick Navigation
                </h3>
                <div className="flex flex-col gap-1 text-xs font-label-bold">
                  <Link
                    href="/events"
                    className="flex items-center gap-2 text-on-surface-variant hover:text-primary hover:bg-surface-container-low p-1.5 rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      calendar_month
                    </span>{" "}
                    Campus Schedule
                  </Link>
                  <Link
                    href="/posts/create"
                    className="flex items-center gap-2 text-on-surface-variant hover:text-primary hover:bg-surface-container-low p-1.5 rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      add_box
                    </span>{" "}
                    Submit Post
                  </Link>
                  <Link
                    href="/notifications"
                    className="flex items-center gap-2 text-on-surface-variant hover:text-primary hover:bg-surface-container-low p-1.5 rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      notifications
                    </span>{" "}
                    Notifications
                  </Link>
                  <Link
                    href="/profile"
                    className="flex items-center gap-2 text-on-surface-variant hover:text-primary hover:bg-surface-container-low p-1.5 rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      account_circle
                    </span>{" "}
                    My Profile
                  </Link>
                </div>
              </div>
            </div>
          </aside>

          {/* Center Column: Main Feed */}
          <main className="col-span-12 md:col-span-8 lg:col-span-6 flex flex-col gap-stack-md pt-stack-md">
            {/* Pending Approval Notice Banner */}
            {pendingNotice && (
              <div
                role="status"
                className="bg-primary-container/20 border border-primary/30 text-on-surface rounded p-3.5 text-xs flex justify-between items-center shadow-sm"
              >
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[20px] text-primary">schedule</span>
                  <span className="font-medium text-xs leading-relaxed">{pendingNotice}</span>
                </div>
                <button
                  onClick={() => setPendingNotice(null)}
                  className="hover:opacity-80 p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded shrink-0"
                  aria-label="Dismiss notice"
                >
                  <span className="material-symbols-outlined text-[16px]">close</span>
                </button>
              </div>
            )}

            {/* Inline Error State Alert */}
            {errorMessage && (
              <div
                role="alert"
                className="bg-error-container text-on-error-container border border-error/30 rounded p-3 text-xs flex justify-between items-center shadow-sm"
              >
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px]">error</span>
                  <span className="font-medium">{errorMessage}</span>
                </div>
                <button
                  onClick={() => setErrorMessage(null)}
                  className="hover:opacity-80 p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error rounded"
                  aria-label="Dismiss error notification"
                >
                  <span className="material-symbols-outlined text-[16px]">close</span>
                </button>
              </div>
            )}

            {/* Filter Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 filter-tabs pb-1">
              <div className="flex overflow-x-auto gap-2" role="tablist" aria-label="Filter posts by category">
                {TABS.map((tab) => {
                  const isActive = activeTab === tab.value;
                  return (
                    <button
                      key={tab.label}
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveTab(tab.value)}
                      className={`px-3.5 py-1.5 rounded-full font-label-bold text-xs whitespace-nowrap flex-shrink-0 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        isActive
                          ? "bg-primary text-on-primary shadow-sm font-semibold"
                          : "bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:bg-surface-container-low"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Department Dropdown Filter */}
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-on-surface-variant">domain</span>
                <select
                  value={selectedDepartment || ""}
                  onChange={(e) => setSelectedDepartment(e.target.value || null)}
                  aria-label="Filter posts by department"
                  className="text-xs font-label-bold bg-surface-container-lowest border border-outline-variant text-on-surface-variant rounded-full px-3 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer hover:bg-surface-container-low"
                >
                  <option value="">All Departments</option>
                  {departments.map((dept) => (
                    <option key={dept.id} value={dept.name}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Create Post Composer */}
            <div id="composer" className="bg-surface-container-lowest border border-outline-variant rounded p-stack-md flex flex-col gap-3 card-hover-fx">
              {!isComposerOpen ? (
                <div className="flex gap-stack-md items-center">
                  <div
                    aria-label={`${userName}'s avatar`}
                    className="w-10 h-10 rounded-full bg-surface-container-highest flex-shrink-0 overflow-hidden border border-outline-variant flex items-center justify-center font-bold text-sm text-primary"
                  >
                    {userInitials}
                  </div>
                  <button
                    onClick={() => setIsComposerOpen(true)}
                    className="flex-grow text-left text-on-surface-variant font-body-md border border-outline-variant rounded-full h-10 px-4 hover:bg-surface-container-low transition-colors bg-surface-bright flex items-center text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    Share an update, paper, or achievement...
                  </button>
                  <button
                    onClick={() => {
                      setIsComposerOpen(true);
                      setTimeout(() => fileInputRef.current?.click(), 100);
                    }}
                    className="w-10 h-10 flex items-center justify-center text-primary hover:bg-surface-container-low rounded-full transition-colors flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    aria-label="Upload photo from device"
                    title="Upload Photo (Max 5MB)"
                  >
                    <span className="material-symbols-outlined">add_a_photo</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={handleCreatePost} className="flex flex-col gap-3">
                  <div className="flex justify-between items-center pb-2 border-b border-outline-variant">
                    <span className="font-label-bold text-xs text-primary font-semibold">
                      Create Post
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsComposerOpen(false)}
                      className="text-on-surface-variant hover:text-primary text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded p-1"
                      aria-label="Close post composer"
                    >
                      <span className="material-symbols-outlined text-[18px]">close</span>
                    </button>
                  </div>

                  {/* Type Selection */}
                  <div className="flex flex-wrap gap-2 items-center">
                    <span className="text-xs text-on-surface-variant font-medium">Type:</span>
                    {(["ACHIEVEMENT", "EVENT", "OPPORTUNITY"] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setComposerType(type)}
                        className={`text-[10px] font-label-bold px-2.5 py-1 rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                          composerType === type
                            ? "bg-primary-container text-on-primary-container border-primary-container font-semibold"
                            : "border-outline-variant text-on-surface-variant hover:bg-surface-container-low"
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>

                  {/* Department Selection */}
                  <div className="flex flex-wrap gap-2 items-center">
                    <span className="text-xs text-on-surface-variant font-medium">Department:</span>
                    <select
                      value={composerDepartmentId}
                      onChange={(e) => setComposerDepartmentId(e.target.value)}
                      aria-label="Select post department"
                      className="text-xs font-label-bold bg-surface-container-low border border-outline-variant text-on-surface rounded px-2.5 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <option value="">General / All Departments</option>
                      {departments.map((dept) => (
                        <option key={dept.id} value={String(dept.id)}>
                          {dept.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {composerType === "EVENT" && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-2.5 bg-surface-container-low border border-outline-variant rounded">
                      <input
                        type="datetime-local"
                        value={composerEventDate}
                        onChange={(e) => setComposerEventDate(e.target.value)}
                        aria-label="Event date and time"
                        required
                        className="text-xs bg-surface-container-lowest border border-outline-variant rounded px-2.5 py-1.5 text-on-surface focus-visible:outline-none focus-visible:border-primary"
                      />
                      <input
                        type="text"
                        placeholder="Venue (e.g. Main Auditorium)"
                        value={composerVenue}
                        onChange={(e) => setComposerVenue(e.target.value)}
                        aria-label="Event venue"
                        maxLength={150}
                        required
                        className="text-xs bg-surface-container-lowest border border-outline-variant rounded px-2.5 py-1.5 text-on-surface focus-visible:outline-none focus-visible:border-primary"
                      />
                    </div>
                  )}

                  <input
                    type="text"
                    placeholder="Post Title *"
                    value={composerTitle}
                    onChange={(e) => setComposerTitle(e.target.value)}
                    aria-label="Post title"
                    maxLength={150}
                    required
                    className="w-full text-sm font-semibold border-b border-outline-variant pb-1 focus-visible:outline-none focus-visible:border-primary bg-transparent text-on-surface"
                  />

                  <div className="relative">
                    <textarea
                      rows={3}
                      placeholder="Share an update, paper, or achievement..."
                      value={composerText}
                      onChange={(e) => setComposerText(e.target.value)}
                      aria-label="Post description content"
                      maxLength={MAX_POST_LENGTH}
                      className="w-full text-sm border border-outline-variant rounded p-2 focus-visible:outline-none focus-visible:border-primary bg-transparent text-on-surface resize-none"
                      autoFocus
                    />
                    <div
                      className={`text-[10px] text-right font-medium mt-0.5 ${
                        composerText.length >= MAX_POST_LENGTH
                          ? "text-error font-bold"
                          : "text-on-surface-variant"
                      }`}
                    >
                      {composerText.length} / {MAX_POST_LENGTH} characters
                    </div>
                  </div>

                  {/* Device File Upload */}
                  <div className="flex flex-col gap-2 p-2.5 bg-surface-container-low border border-outline-variant rounded">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-on-surface flex items-center gap-1.5 cursor-pointer">
                        <span className="material-symbols-outlined text-[18px] text-primary">
                          add_photo_alternate
                        </span>
                        Attach Photo (JPG, PNG, WEBP, GIF • Max 5MB)
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          onChange={handleFileSelect}
                          className="hidden"
                        />
                      </label>

                      {imagePreviewUrl && (
                        <button
                          type="button"
                          onClick={handleRemoveImage}
                          className="text-[10px] text-error hover:underline flex items-center gap-0.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-error rounded"
                        >
                          <span className="material-symbols-outlined text-[14px]">cancel</span>
                          Remove Photo
                        </button>
                      )}
                    </div>

                    {imagePreviewUrl && (
                      <div className="relative w-full h-40 rounded overflow-hidden border border-outline-variant bg-black/5 mt-1">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={imagePreviewUrl}
                          alt="Selected upload preview"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute bottom-2 left-2 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded backdrop-blur-sm">
                          {selectedFile ? `${selectedFile.name} (${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)` : "Preview"}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end gap-2 pt-1 border-t border-outline-variant">
                    <button
                      type="button"
                      onClick={() => setIsComposerOpen(false)}
                      className="px-3 py-1.5 rounded font-label-bold text-xs text-on-surface-variant hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={
                        !composerText.trim() ||
                        !composerTitle.trim() ||
                        composerText.length > MAX_POST_LENGTH ||
                        isSubmitting
                      }
                      className="px-5 py-1.5 rounded-full font-label-bold text-xs bg-primary text-on-primary disabled:opacity-40 disabled:cursor-not-allowed hover:bg-primary-container transition-all shadow-sm flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      {isSubmitting ? (
                        <span className="material-symbols-outlined text-[16px] animate-spin">
                          progress_activity
                        </span>
                      ) : (
                        <span className="material-symbols-outlined text-[16px]">send</span>
                      )}
                      Post
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Feed List */}
            {isLoading ? (
              <div className="flex flex-col gap-stack-md" aria-busy="true" aria-label="Loading posts feed">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="bg-surface-container-lowest border border-outline-variant rounded p-stack-md flex flex-col animate-pulse"
                  >
                    <div className="flex items-center gap-stack-sm mb-stack-sm">
                      <div className="w-12 h-12 rounded-full bg-surface-container-highest" />
                      <div className="flex flex-col gap-2 flex-grow">
                        <div className="h-4 w-1/3 bg-surface-container-highest rounded" />
                        <div className="h-3 w-1/4 bg-surface-container-highest rounded" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : displayedPosts.length === 0 ? (
              (() => {
                const emptyDetails = getEmptyStateDetails();
                return (
                  <div className="flex flex-col items-center justify-center py-10 text-center my-2 bg-surface-container-lowest border border-outline-variant rounded p-8 shadow-sm">
                    <span className="material-symbols-outlined text-[52px] text-on-surface-variant mb-3">
                      {emptyDetails.icon}
                    </span>
                    <h3 className="font-headline-md text-base text-on-surface font-semibold mb-1">
                      {emptyDetails.title}
                    </h3>
                    <p className="font-body-md text-xs text-on-surface-variant max-w-sm mb-4 leading-relaxed">
                      {emptyDetails.subtitle}
                    </p>
                  </div>
                );
              })()
            ) : (
              displayedPosts.map((post) => {
                const isFaculty = post.author.role === "TEACHER" || post.author.role === "ADMIN";
                const eventDetails = post.event ? formatEventDate(post.event.eventDate) : null;
                const authorFormattedName = formatName(post.author.name);
                const eventId = post.event?.id;
                const isRsvped = eventId ? rsvpedEventIds.has(eventId) : false;
                const currentRsvps = eventId ? rsvpCounts[eventId] ?? (post.event?._count.rsvps || 0) : 0;
                const authorInitials = authorFormattedName
                  .split(" ")
                  .map((w) => w[0])
                  .join("")
                  .substring(0, 2)
                  .toUpperCase();

                const isCommentsOpen = openCommentPostIds.has(post.id);
                const postCommentsList = commentsMap[post.id] || [];
                const currentCommentCount = Math.max(post._count.comments, postCommentsList.length);

                return (
                  <article
                    key={post.id}
                    id={`post-${post.id}`}
                    className="bg-surface-container-lowest border border-outline-variant rounded p-stack-md flex flex-col card-hover-fx relative"
                  >
                    {/* Header & Department/Announcement Badges */}
                    <div className="flex flex-wrap items-start justify-between gap-2 mb-stack-sm">
                      <div className="flex gap-stack-sm items-center">
                        <div
                          aria-label={`${authorFormattedName}'s avatar`}
                          className="w-12 h-12 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-headline-md text-base shadow-inner border border-outline-variant font-semibold shrink-0"
                        >
                          {authorInitials}
                        </div>
                        <div className="flex flex-col justify-center">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Link
                              href={`/users/${post.author.id}`}
                              className="font-headline-md text-body-lg text-on-surface hover:text-primary transition-colors leading-tight font-semibold text-base"
                            >
                              {authorFormattedName}
                            </Link>
                            {isFaculty && (
                              <span className="bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-bold text-[10px] px-1.5 py-0.5 rounded border border-tertiary-fixed-dim inline-flex items-center gap-1 shadow-sm shrink-0">
                                <span className="material-symbols-outlined text-[12px] icon-fill">
                                  verified
                                </span>{" "}
                                {post.author.role === "ADMIN" ? "Admin" : "Faculty"}
                              </span>
                            )}
                          </div>
                          <span className="font-body-sm text-on-surface-variant text-[11px] mt-1 font-medium">
                            {formatRelativeTime(post.createdAt)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap justify-end">
                        {post.isAnnouncement && (
                          <span className="bg-amber-100 text-amber-900 border border-amber-300 font-label-bold text-[10px] px-2 py-0.5 rounded shadow-sm flex items-center gap-1">
                            <span className="material-symbols-outlined text-[12px] icon-fill text-amber-700">
                              campaign
                            </span>
                            Announcement
                          </span>
                        )}
                        {post.department && (
                          <span className="bg-primary-container text-on-primary-container font-label-bold text-[10px] px-2 py-0.5 rounded shadow-sm">
                            {post.department.name}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Post Content */}
                    <div className="font-body-md text-on-surface mb-stack-md pt-1">
                      {/* Title renders FIRST as bold heading and links to detail page */}
                      {post.title && (
                        <h4 className="font-headline-md text-base text-on-surface font-semibold mb-1.5 hover:text-primary transition-colors">
                          <Link href={`/posts/${post.id}`}>{post.title}</Link>
                        </h4>
                      )}

                      {/* Description/Body text renders SECOND */}
                      {post.description && (
                        <p className="mb-2 text-on-surface font-body-md leading-relaxed">
                          {post.description}
                        </p>
                      )}
                    </div>

                    {/* Event Banner */}
                    {post.event && eventDetails && (
                      <div className="bg-surface-container-low border border-outline-variant rounded p-3 mb-stack-md flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-primary text-on-primary rounded flex flex-col items-center justify-center shrink-0">
                            <span className="font-label-bold text-[10px] uppercase">
                              {eventDetails.month}
                            </span>
                            <span className="font-headline-md text-body-lg leading-none mt-0.5">
                              {eventDetails.day}
                            </span>
                          </div>
                          <div>
                            <h4 className="font-label-bold text-on-surface">
                              {post.event.venue}
                            </h4>
                            <span className="font-body-sm text-on-surface-variant text-[11px] font-medium">
                              {eventDetails.time}
                            </span>
                          </div>
                        </div>

                        <button
                          onClick={() => toggleRsvp(post.event!.id, post.event!._count.rsvps)}
                          aria-label={`RSVP to event at ${post.event.venue}`}
                          className={`flex items-center gap-1.5 text-[11px] font-label-bold px-3 py-1.5 rounded-full transition-all border shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                            isRsvped
                              ? "bg-primary text-on-primary border-primary"
                              : "bg-surface-container-lowest text-primary border-outline-variant hover:bg-surface-container-low"
                          }`}
                        >
                          <span className={`material-symbols-outlined text-[15px] ${isRsvped ? "icon-fill" : ""}`}>
                            {isRsvped ? "check_circle" : "how_to_reg"}
                          </span>{" "}
                          {isRsvped ? "RSVP'd ✓" : "RSVP"}{" "}
                          <span className="ml-0.5 opacity-90 font-normal">({currentRsvps})</span>
                        </button>
                      </div>
                    )}

                    {/* Image Attachment */}
                    {post.imageUrl && (
                      <div className="w-full h-64 bg-surface-container-lowest border border-outline-variant rounded mb-stack-md overflow-hidden relative">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={post.imageUrl}
                          alt={`Attachment for post titled ${post.title}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}

                    {/* Action Bar: Comment | Share */}
                    <div className="border-t border-outline-variant pt-stack-sm flex items-center justify-between">
                      <button
                        onClick={() => toggleComments(post.id)}
                        aria-label={`Comment on post. Currently ${currentCommentCount} comments.`}
                        className={`flex items-center gap-1.5 font-label-bold text-xs py-1.5 px-3 rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                          isCommentsOpen
                            ? "text-primary bg-primary-fixed/30 font-semibold"
                            : "text-on-surface-variant hover:text-primary hover:bg-surface-container-low"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          chat_bubble_outline
                        </span>{" "}
                        Comment{" "}
                        <span className="font-body-sm font-normal ml-0.5">
                          {currentCommentCount}
                        </span>
                      </button>

                      <button
                        onClick={() => handleCopyLink(post.id)}
                        aria-label="Copy direct link to post"
                        className="flex items-center gap-1.5 text-on-surface-variant hover:text-primary transition-colors font-label-bold text-xs py-1.5 px-3 rounded hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          {copiedPostId === post.id ? "check" : "share"}
                        </span>{" "}
                        {copiedPostId === post.id ? "Link Copied!" : "Share"}
                      </button>
                    </div>

                    {/* Interactive Inline Expanding Comment Section */}
                    {isCommentsOpen && (
                      <div className="mt-3 pt-3 border-t border-outline-variant/60 flex flex-col gap-3 bg-surface-container-low/30 -mx-stack-md -mb-stack-md p-stack-md rounded-b">
                        <div className="flex justify-between items-center">
                          <span className="font-label-bold text-[11px] font-semibold text-primary uppercase tracking-wider">
                            Comments ({postCommentsList.length})
                          </span>
                          <button
                            onClick={() => toggleComments(post.id)}
                            className="text-[10px] text-on-surface-variant hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded p-0.5"
                            aria-label="Close comments"
                          >
                            Hide
                          </button>
                        </div>

                        {/* Comment List */}
                        <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
                          {loadingCommentPostIds.has(post.id) ? (
                            <p className="text-xs text-on-surface-variant text-center py-2">
                              Loading comments...
                            </p>
                          ) : postCommentsList.length === 0 ? (
                            <p className="text-xs text-on-surface-variant italic text-center py-2">
                              No comments yet. Be the first to share your thoughts!
                            </p>
                          ) : (
                            postCommentsList.map((cmt) => (
                              <div
                                key={cmt.id}
                                className="flex items-start gap-2.5 bg-surface-container-lowest border border-outline-variant rounded p-2.5 shadow-2xs"
                              >
                                <div className="w-7 h-7 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-bold text-[10px] shrink-0">
                                  {cmt.initials}
                                </div>
                                <div className="flex-grow min-w-0">
                                  <div className="flex justify-between items-center">
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-semibold text-xs text-on-surface">
                                        {cmt.authorName}
                                      </span>
                                      <span className="bg-primary-container/40 text-primary font-label-bold text-[9px] px-1.5 py-0.2 rounded">
                                        {cmt.authorRole}
                                      </span>
                                    </div>
                                    <span className="text-[9px] text-on-surface-variant">
                                      {formatRelativeTime(cmt.createdAt)}
                                    </span>
                                  </div>
                                  <p className="text-xs text-on-surface mt-1 leading-snug">
                                    {cmt.text}
                                  </p>
                                </div>
                              </div>
                            ))
                          )}
                        </div>

                        {/* Add Comment Input Form */}
                        <form
                          onSubmit={(e) => handleAddComment(e, post.id)}
                          className="flex gap-2 items-center mt-1"
                        >
                          <input
                            type="text"
                            placeholder="Add a comment..."
                            value={newCommentInputs[post.id] || ""}
                            onChange={(e) =>
                              setNewCommentInputs((prev) => ({
                                ...prev,
                                [post.id]: e.target.value,
                              }))
                            }
                            className="flex-grow bg-surface-container-lowest border border-outline-variant rounded-full px-3.5 py-1.5 text-xs text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          />
                          <button
                            type="submit"
                            disabled={
                              !newCommentInputs[post.id]?.trim() ||
                              submittingCommentPostIds.has(post.id)
                            }
                            aria-label="Submit comment"
                            className="px-3.5 py-1.5 bg-primary text-on-primary font-label-bold text-xs rounded-full disabled:opacity-40 disabled:cursor-not-allowed hover:bg-primary-container transition-all flex items-center gap-1 shadow-sm shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            <span className="material-symbols-outlined text-[14px]">send</span>
                            Comment
                          </button>
                        </form>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </main>

          {/* Right Sidebar */}
          <aside className="hidden md:block col-span-4 lg:col-span-3 flex flex-col gap-stack-md pt-stack-md">
            <div className="bg-surface-container-lowest border border-outline-variant rounded p-stack-md">
              <div className="flex items-center justify-between border-b border-outline-variant pb-2 mb-3">
                <h3 className="font-headline-md text-body-lg text-on-surface flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">event</span>
                  Upcoming Events
                </h3>
                <Link
                  href="/events"
                  className="text-[11px] font-label-bold text-primary hover:underline"
                >
                  View all
                </Link>
              </div>
              {upcomingEvents.length === 0 ? (
                <p className="text-xs text-on-surface-variant py-2">
                  No upcoming events scheduled yet.
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  {upcomingEvents.slice(0, 4).map((ev) => {
                    const evDate = formatEventDate(ev.eventDate);
                    return (
                      <Link
                        key={ev.id}
                        href={`/posts/${ev.postId}`}
                        className="flex gap-3 hover:bg-surface-container-low p-1 -m-1 rounded transition-colors"
                      >
                        <div className="w-12 h-12 bg-surface-container-low rounded border border-outline-variant flex flex-col items-center justify-center shrink-0 text-primary">
                          <span className="font-label-bold text-[10px] uppercase">
                            {evDate.month}
                          </span>
                          <span className="font-headline-md text-body-lg leading-none mt-0.5">
                            {evDate.day}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-label-bold text-on-surface truncate">
                            {ev.post.title}
                          </h4>
                          <span className="font-body-sm text-on-surface-variant text-[11px] font-medium block truncate">
                            {ev.venue} • {evDate.time}
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* ── Mobile 4-Tab Bottom Navigation Bar ── */}
      <BottomNav />
    </div>
  );
}
