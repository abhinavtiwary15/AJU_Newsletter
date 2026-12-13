"use client";

import Icon from "@/components/Icon";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import BottomNav from "@/components/BottomNav";
import { imageUrlError, isAllowedImageUrl } from "@/lib/image-policy.mjs";

interface DepartmentOption {
  id: number;
  name: string;
  slug: string;
}

export default function CreatePostPage() {
  const router = useRouter();

  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [postType, setPostType] = useState<"ACHIEVEMENT" | "EVENT" | "OPPORTUNITY">("ACHIEVEMENT");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [departmentId, setDepartmentId] = useState<number | "">("");
  
  // Event-specific fields
  const [eventDate, setEventDate] = useState("");
  const [venue, setVenue] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/departments")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setDepartments(data);
      })
      .catch(console.error);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!title.trim()) {
      setErrorMessage("Please enter a title.");
      return;
    }
    if (!description.trim()) {
      setErrorMessage("Please enter a description.");
      return;
    }

    if (postType === "EVENT") {
      if (!eventDate) {
        setErrorMessage("Please specify the event date and time.");
        return;
      }
      if (!venue.trim()) {
        setErrorMessage("Please enter the event venue location.");
        return;
      }
    }

    if (imageUrl.trim() && !isAllowedImageUrl(imageUrl.trim())) {
      setErrorMessage(imageUrlError);
      return;
    }

    setIsSubmitting(true);

    try {
      const payload: Record<string, unknown> = {
        title: title.trim(),
        description: description.trim(),
        type: postType,
        imageUrl: imageUrl.trim() || null,
        departmentId: departmentId ? Number(departmentId) : null,
      };

      if (postType === "EVENT") {
        payload.eventDate = new Date(eventDate).toISOString();
        payload.venue = venue.trim();
      }

      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create post");
      }

      // On success, redirect to Home with pending approval status notice
      router.push("/?message=pending");
    } catch (err: unknown) {
      console.error("Post creation error:", err);
      setErrorMessage((err as Error).message || "An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-surface-container-low text-on-background min-h-screen flex flex-col font-sans">
      {/* Top Header Navigation */}
      <AppHeader />

      {/* Main Content Area */}
      <main className="flex-grow pt-[84px] pb-24 md:pb-12 px-container-padding max-w-2xl mx-auto w-full">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 sm:p-8 shadow-sm">
          {/* Card Title Header */}
          <div className="flex items-center gap-3 border-b border-outline-variant pb-4 mb-6">
            <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
              <Icon name="post_add" className="text-[22px]" />
            </div>
            <div>
              <h1 className="font-headline-md text-xl font-bold text-on-surface">Submit Newsletter Post</h1>
              <p className="text-xs text-on-surface-variant">
                Share academic achievements, campus events, or research opportunities. All submissions undergo department approval prior to publishing.
              </p>
            </div>
          </div>

          {/* Error Message */}
          {errorMessage && (
            <div className="mb-6 p-4 bg-error-container text-on-error-container border border-error/30 rounded-lg text-xs font-semibold flex items-center gap-2">
              <Icon name="error" className="text-[18px]" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Create Post Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            {/* Post Type Selector (Achievement, Event, Opportunity) */}
            <div>
              <label className="block text-xs font-label-bold text-on-surface mb-2">
                Post Category <span className="text-error">*</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setPostType("ACHIEVEMENT")}
                  className={`py-2.5 px-3 rounded-lg border text-xs font-label-bold flex flex-col items-center gap-1 transition-all ${
                    postType === "ACHIEVEMENT"
                      ? "bg-primary text-on-primary border-primary shadow-sm"
                      : "bg-surface-container-low text-on-surface-variant border-outline-variant hover:border-primary/50"
                  }`}
                >
                  <Icon name="emoji_events" className="text-[20px]" />
                  Achievement
                </button>

                <button
                  type="button"
                  onClick={() => setPostType("EVENT")}
                  className={`py-2.5 px-3 rounded-lg border text-xs font-label-bold flex flex-col items-center gap-1 transition-all ${
                    postType === "EVENT"
                      ? "bg-primary text-on-primary border-primary shadow-sm"
                      : "bg-surface-container-low text-on-surface-variant border-outline-variant hover:border-primary/50"
                  }`}
                >
                  <Icon name="event" className="text-[20px]" />
                  Event
                </button>

                <button
                  type="button"
                  onClick={() => setPostType("OPPORTUNITY")}
                  className={`py-2.5 px-3 rounded-lg border text-xs font-label-bold flex flex-col items-center gap-1 transition-all ${
                    postType === "OPPORTUNITY"
                      ? "bg-primary text-on-primary border-primary shadow-sm"
                      : "bg-surface-container-low text-on-surface-variant border-outline-variant hover:border-primary/50"
                  }`}
                >
                  <Icon name="work" className="text-[20px]" />
                  Opportunity
                </button>
              </div>
            </div>

            {/* Title */}
            <div>
              <label htmlFor="post-title" className="block text-xs font-label-bold text-on-surface mb-1.5">
                Post Title <span className="text-error">*</span>
              </label>
              <input
                id="post-title"
                type="text"
                required
                placeholder="e.g. 1st Place at National Robotics Championship"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-xs text-on-surface focus-visible:outline-none focus-visible:border-primary transition-colors"
              />
            </div>

            {/* Department Selector */}
            <div>
              <label htmlFor="post-dept" className="block text-xs font-label-bold text-on-surface mb-1.5">
                Department Tag
              </label>
              <select
                id="post-dept"
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value ? Number(e.target.value) : "")}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-xs text-on-surface focus-visible:outline-none focus-visible:border-primary transition-colors cursor-pointer"
              >
                <option value="">General / All Departments</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Event Specific Inputs */}
            {postType === "EVENT" && (
              <div className="p-4 bg-tertiary-container/10 border border-tertiary-container/30 rounded-lg flex flex-col gap-4">
                <div className="flex items-center gap-1.5 text-tertiary text-xs font-bold">
                  <Icon name="event_available" className="text-[18px]" />
                  <span>Event Details</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="event-date" className="block text-xs font-label-bold text-on-surface mb-1.5">
                      Event Date & Time <span className="text-error">*</span>
                    </label>
                    <input
                      id="event-date"
                      type="datetime-local"
                      required
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-3 py-2 text-xs text-on-surface focus-visible:outline-none focus-visible:border-primary"
                    />
                  </div>

                  <div>
                    <label htmlFor="event-venue" className="block text-xs font-label-bold text-on-surface mb-1.5">
                      Venue Location <span className="text-error">*</span>
                    </label>
                    <input
                      id="event-venue"
                      type="text"
                      required
                      placeholder="e.g. Main Auditorium, Block A"
                      value={venue}
                      onChange={(e) => setVenue(e.target.value)}
                      className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-3 py-2 text-xs text-on-surface focus-visible:outline-none focus-visible:border-primary"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Description */}
            <div>
              <label htmlFor="post-desc" className="block text-xs font-label-bold text-on-surface mb-1.5">
                Description / Body Text <span className="text-error">*</span>
              </label>
              <textarea
                id="post-desc"
                required
                rows={5}
                placeholder="Provide detailed description, findings, background, or guidelines..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg p-3.5 text-xs text-on-surface focus-visible:outline-none focus-visible:border-primary transition-colors leading-relaxed"
              />
            </div>

            {/* Image URL */}
            <div>
              <label htmlFor="post-img" className="block text-xs font-label-bold text-on-surface mb-1.5">
                Cover Image URL (Optional)
              </label>
              <input
                id="post-img"
                type="text"
                inputMode="url"
                placeholder="HTTPS Vercel Blob URL or /uploads/ image path"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-xs text-on-surface focus-visible:outline-none focus-visible:border-primary transition-colors"
              />
            </div>

            {/* Submission Actions */}
            <div className="flex items-center justify-end gap-3 border-t border-outline-variant pt-5 mt-2">
              <Link
                href="/"
                className="px-4 py-2 rounded-full border border-outline-variant text-xs font-label-bold text-on-surface-variant hover:bg-surface-container-low transition-colors"
              >
                Cancel
              </Link>

              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-2 rounded-full bg-primary text-on-primary hover:bg-primary-container text-xs font-label-bold transition-all shadow-sm flex items-center gap-1.5 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Icon name="progress_activity" className="text-[16px] animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Icon name="send" className="text-[16px]" />
                    Submit for Approval
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </main>

      {/* ── Exact 4-Tab Mobile Bottom Navigation (Home, Post, Notifications, Events) ── */}
      <BottomNav />
    </div>
  );
}
