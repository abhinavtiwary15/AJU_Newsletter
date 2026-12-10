"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { useParams } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import BottomNav from "@/components/BottomNav";

interface CommentAuthor {
  id: string;
  name: string | null;
  role: "STUDENT" | "TEACHER" | "ADMIN";
  designation: string | null;
  image: string | null;
}

interface CommentItem {
  id: number;
  text: string;
  createdAt: string;
  author: CommentAuthor;
}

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
  _count?: {
    rsvps: number;
  };
}

interface PostDetail {
  id: number;
  type: "ACHIEVEMENT" | "EVENT" | "OPPORTUNITY";
  title: string;
  description: string;
  imageUrl: string | null;
  isAnnouncement: boolean;
  announcedAt: string | null;
  createdAt: string;
  author: PostAuthor;
  department: PostDepartment | null;
  event: PostEvent | null;
  comments: CommentItem[];
  _count?: {
    comments: number;
  };
}

export default function PostDetailPage() {
  const { id } = useParams();
  const { data: session } = useSession();

  const [post, setPost] = useState<PostDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Comment Form State
  const [commentText, setCommentText] = useState("");
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchPostDetail() {
      if (!id) return;
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const res = await fetch(`/api/posts/${id}`);
        if (!res.ok) {
          if (res.status === 404) {
            throw new Error("Post not found.");
          }
          throw new Error("Failed to load post details.");
        }
        const data = await res.json();
        setPost(data);
      } catch (err: unknown) {
        console.error("Fetch post error:", err);
        setErrorMessage((err as Error).message || "Could not load post.");
      } finally {
        setIsLoading(false);
      }
    }

    fetchPostDetail();
  }, [id]);

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || !id) return;
    setCommentError(null);
    setIsSubmittingComment(true);

    try {
      const res = await fetch(`/api/posts/${id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: commentText.trim() }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to post comment");
      }

      const newComment: CommentItem = await res.json();
      setPost((prev) => (prev ? { ...prev, comments: [...prev.comments, newComment] } : prev));
      setCommentText("");
    } catch (err: unknown) {
      console.error("Comment submit error:", err);
      setCommentError((err as Error).message || "Could not submit comment.");
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const formatName = (name: string | null) => name || "AJU Member";
  const userInitials = session?.user?.name
    ? session.user.name.split(" ").map((w: string) => w[0]).join("").substring(0, 2).toUpperCase()
    : "AJ";

  const formatDate = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getTypeBadgeStyle = (type: string) => {
    switch (type) {
      case "ACHIEVEMENT":
        return "bg-primary-container/40 text-primary border-primary/30";
      case "EVENT":
        return "bg-tertiary-fixed-dim/30 text-tertiary border-tertiary/30";
      case "OPPORTUNITY":
        return "bg-secondary-fixed/40 text-secondary border-secondary/30";
      default:
        return "bg-surface-container-high text-on-surface-variant border-outline-variant";
    }
  };

  return (
    <div className="bg-surface-container-low text-on-background min-h-screen flex flex-col font-sans">
      {/* Top Header Bar */}
      <AppHeader />

      {/* Main Content Area */}
      <main className="flex-grow pt-[84px] pb-24 md:pb-12 px-container-padding max-w-3xl mx-auto w-full">
        {/* Navigation Breadcrumb */}
        <div className="mb-4 flex items-center gap-2 text-xs text-on-surface-variant">
          <Link href="/" className="hover:text-primary transition-colors flex items-center gap-1">
            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
            Back to Home Feed
          </Link>
        </div>

        {isLoading ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-8 animate-pulse flex flex-col gap-4">
            <div className="h-6 w-1/3 bg-surface-container-highest rounded" />
            <div className="h-8 w-3/4 bg-surface-container-highest rounded" />
            <div className="h-48 w-full bg-surface-container-highest rounded" />
            <div className="h-24 w-full bg-surface-container-highest rounded" />
          </div>
        ) : errorMessage || !post ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-10 text-center flex flex-col items-center gap-3">
            <span className="material-symbols-outlined text-[48px] text-error">error_outline</span>
            <h2 className="text-lg font-bold text-on-surface">{errorMessage || "Post not found"}</h2>
            <Link
              href="/"
              className="mt-2 px-4 py-2 bg-primary text-on-primary rounded-full text-xs font-label-bold hover:bg-primary-container transition-all"
            >
              Return to Home Feed
            </Link>
          </div>
        ) : (
          <article className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 sm:p-8 shadow-sm flex flex-col gap-6">
            {/* Header Badges: Type & Announcement Flag */}
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                {/* Category Type Badge */}
                <span
                  className={`text-xs font-label-bold px-3 py-1 rounded-full border inline-flex items-center gap-1 ${getTypeBadgeStyle(
                    post.type
                  )}`}
                >
                  <span className="material-symbols-outlined text-[14px]">
                    {post.type === "ACHIEVEMENT"
                      ? "emoji_events"
                      : post.type === "EVENT"
                      ? "event"
                      : "work"}
                  </span>
                  {post.type}
                </span>

                {/* CRITICAL: Visually Distinct Announcement Badge */}
                {post.isAnnouncement && (
                  <span className="bg-amber-100 text-amber-900 border border-amber-300 font-label-bold text-xs px-3 py-1 rounded-full inline-flex items-center gap-1 shadow-sm animate-pulse">
                    <span className="material-symbols-outlined text-[14px] icon-fill text-amber-700">
                      campaign
                    </span>
                    Official Announcement
                  </span>
                )}
              </div>

              <span className="text-xs text-on-surface-variant">
                {formatDate(post.announcedAt || post.createdAt)}
              </span>
            </div>

            {/* Post Title */}
            <h1 className="font-headline-md text-2xl sm:text-3xl font-bold text-on-surface leading-tight">
              {post.title}
            </h1>

            {/* Author Profile Bar */}
            <div className="flex items-center gap-3 py-3 border-y border-outline-variant/60">
              <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container font-bold text-xs flex items-center justify-center shrink-0 border border-outline-variant">
                {formatName(post.author.name)
                  .split(" ")
                  .map((w) => w[0])
                  .join("")
                  .substring(0, 2)
                  .toUpperCase()}
              </div>

              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-on-surface">
                    {formatName(post.author.name)}
                  </span>
                  {post.author.role !== "STUDENT" && (
                    <span className="bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-bold text-[10px] px-1.5 py-0.5 rounded border border-tertiary-fixed-dim inline-flex items-center gap-0.5">
                      <span className="material-symbols-outlined text-[10px] icon-fill">
                        verified
                      </span>
                      {post.author.role === "ADMIN" ? "Admin" : "Faculty"}
                    </span>
                  )}
                </div>
                <span className="text-xs text-on-surface-variant">
                  {post.author.designation || post.author.role}
                  {post.department && ` • ${post.department.name}`}
                </span>
              </div>
            </div>

            {/* Event Specific Card Details (If Type is Event) */}
            {post.type === "EVENT" && post.event && (
              <div className="p-4 bg-tertiary-container/20 border border-tertiary-container/40 rounded-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-tertiary text-on-tertiary flex flex-col items-center justify-center font-bold text-xs shrink-0">
                    <span className="material-symbols-outlined text-[20px]">calendar_month</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-bold text-sm text-on-surface">
                      {formatDate(post.event.eventDate)}
                    </span>
                    <span className="text-xs text-on-surface-variant flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">location_on</span>
                      {post.event.venue}
                    </span>
                  </div>
                </div>

                <div className="text-xs font-label-bold text-tertiary bg-tertiary-container/40 px-3 py-1 rounded-full border border-tertiary-container">
                  {post.event._count?.rsvps || 0} Attending
                </div>
              </div>
            )}

            {/* Cover Image */}
            {post.imageUrl && (
              <div className="w-full max-h-96 bg-surface-container-low rounded-lg overflow-hidden border border-outline-variant">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={post.imageUrl}
                  alt={post.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {/* Description Body */}
            <div className="text-sm text-on-surface leading-relaxed whitespace-pre-line pt-2">
              {post.description}
            </div>

            {/* Comment Thread Section */}
            <section className="border-t border-outline-variant pt-6 mt-4 flex flex-col gap-6">
              <div className="flex items-center justify-between">
                <h3 className="font-headline-md text-base font-bold text-on-surface flex items-center gap-2">
                  <span className="material-symbols-outlined text-[20px]">forum</span>
                  Discussion & Comments ({post.comments.length})
                </h3>
              </div>

              {/* Add Comment Input Form */}
              <form onSubmit={handleAddComment} className="flex flex-col gap-3">
                {commentError && (
                  <div className="text-xs text-error font-medium p-2 bg-error-container/20 rounded border border-error/30">
                    {commentError}
                  </div>
                )}
                <div className="flex gap-3 items-start">
                  <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container font-bold text-xs flex items-center justify-center shrink-0 border border-outline-variant mt-1">
                    {userInitials}
                  </div>
                  <div className="flex-grow flex flex-col gap-2">
                    <textarea
                      rows={3}
                      placeholder="Write a comment or response..."
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      className="w-full bg-surface-container-low border border-outline-variant rounded-lg p-3 text-xs text-on-surface focus-visible:outline-none focus-visible:border-primary transition-colors leading-relaxed"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={isSubmittingComment || !commentText.trim()}
                        className="px-4 py-1.5 rounded-full bg-primary text-on-primary hover:bg-primary-container text-xs font-label-bold transition-all disabled:opacity-50 flex items-center gap-1"
                      >
                        {isSubmittingComment ? (
                          <>
                            <span className="material-symbols-outlined text-[14px] animate-spin">
                              progress_activity
                            </span>
                            Posting...
                          </>
                        ) : (
                          <>
                            <span className="material-symbols-outlined text-[14px]">send</span>
                            Post Comment
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </form>

              {/* Comments List */}
              {post.comments.length === 0 ? (
                <div className="p-6 bg-surface-container-low border border-outline-variant/60 rounded-lg text-center text-xs text-on-surface-variant">
                  No comments yet. Be the first to start the discussion!
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {post.comments.map((comment) => (
                    <div
                      key={comment.id}
                      className="p-4 bg-surface-container-low border border-outline-variant/60 rounded-lg flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-primary-container text-on-primary-container font-bold text-[10px] flex items-center justify-center shrink-0">
                            {formatName(comment.author.name)
                              .split(" ")
                              .map((w) => w[0])
                              .join("")
                              .substring(0, 2)
                              .toUpperCase()}
                          </div>
                          <span className="font-bold text-xs text-on-surface">
                            {formatName(comment.author.name)}
                          </span>
                          {comment.author.role !== "STUDENT" && (
                            <span className="bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-bold text-[9px] px-1 py-0.2 rounded border border-tertiary-fixed-dim">
                              {comment.author.role === "ADMIN" ? "Admin" : "Faculty"}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-on-surface-variant">
                          {formatDate(comment.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-on-surface leading-relaxed pl-8">
                        {comment.text}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </article>
        )}
      </main>

      {/* ── Exact 4-Tab Mobile Bottom Navigation (Home, Post, Notifications, Events) ── */}
      <BottomNav />
    </div>
  );
}
