"use client";

import { useState, useRef, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function AppHeader() {
  const { data: session } = useSession();
  const pathname = usePathname();

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside or escape key
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsDropdownOpen(false);
      }
    }

    if (isDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isDropdownOpen]);

  const user = session?.user;
  const userName = user?.name || "AJU Member";
  const userRole = (user as { role?: string })?.role || "STUDENT";
  const userDesignation = (user as { designation?: string | null })?.designation;
  const userInitials = userName
    .split(/[\s._-]+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .substring(0, 2)
    .toUpperCase() || "AJ";

  const isHomeActive = pathname === "/";
  const isEventsActive = pathname.startsWith("/events");
  const isCreateActive = pathname === "/posts/create";
  const isNotificationsActive = pathname.startsWith("/notifications");

  return (
    <header className="fixed top-0 w-full z-50 bg-surface-container-lowest border-b border-outline-variant flex justify-between items-center px-container-padding py-stack-sm h-[64px]">
      {/* Left Section: Logo */}
      <div className="flex items-center gap-4 flex-1">
        <Link
          href="/"
          className="flex items-center text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded p-0.5 shrink-0"
          aria-label="ARKA JAIN University Portal Home"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="ARKA JAIN University Logo"
            className="h-8 sm:h-9 md:h-10 w-auto object-contain max-w-[170px] sm:max-w-[210px] md:max-w-[250px]"
          />
        </Link>
      </div>

        {/* Center Section: Desktop Navigation */}
        <nav
          className="hidden md:flex items-center justify-center gap-stack-lg h-full mx-4"
          aria-label="Main Navigation"
        >
          <Link
            className={`flex flex-col items-center justify-center h-full px-2 font-label-bold text-label-bold transition-colors ${
              isHomeActive
                ? "text-primary border-b-2 border-primary"
                : "text-on-surface-variant hover:text-primary opacity-80 hover:opacity-100"
            }`}
            href="/"
          >
            <span
              className={`material-symbols-outlined ${
                isHomeActive ? "icon-fill" : ""
              }`}
            >
              home
            </span>
            <span className="font-label-bold text-label-bold mt-1">Home</span>
          </Link>
          <Link
            className={`flex flex-col items-center justify-center h-full px-2 font-label-bold text-label-bold transition-colors ${
              isEventsActive
                ? "text-primary border-b-2 border-primary"
                : "text-on-surface-variant hover:text-primary opacity-80 hover:opacity-100"
            }`}
            href="/events"
          >
            <span
              className={`material-symbols-outlined ${
                isEventsActive ? "icon-fill" : ""
              }`}
            >
              calendar_month
            </span>
            <span className="font-label-bold text-label-bold mt-1">Events</span>
          </Link>
          <Link
            className={`flex flex-col items-center justify-center h-full px-2 font-label-bold text-label-bold transition-colors ${
              isCreateActive
                ? "text-primary border-b-2 border-primary"
                : "text-on-surface-variant hover:text-primary opacity-80 hover:opacity-100"
            }`}
            href="/posts/create"
          >
            <span
              className={`material-symbols-outlined ${
                isCreateActive ? "icon-fill" : ""
              }`}
            >
              add_box
            </span>
            <span className="font-label-bold text-label-bold mt-1">
              Create Post
            </span>
          </Link>
          <Link
            className={`flex flex-col items-center justify-center h-full px-2 font-label-bold text-label-bold transition-colors ${
              isNotificationsActive
                ? "text-primary border-b-2 border-primary"
                : "text-on-surface-variant hover:text-primary opacity-80 hover:opacity-100"
            }`}
            href="/notifications"
          >
            <span
              className={`material-symbols-outlined ${
                isNotificationsActive ? "icon-fill" : ""
              }`}
            >
              notifications
            </span>
            <span className="font-label-bold text-label-bold mt-1">
              Notifications
            </span>
          </Link>
        </nav>

        {/* Right Section: Admin Queue + User Avatar Dropdown */}
        <div className="flex items-center justify-end text-primary gap-stack-md flex-1">

          {/* Admin Queue Button (TEACHER or ADMIN only) */}
          {(userRole === "TEACHER" || userRole === "ADMIN") && (
            <Link
              href="/admin"
              className="hidden lg:flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-label-bold bg-primary text-on-primary hover:bg-primary-container transition-all shadow-sm"
              title="Admin Approval Queue"
            >
              <span className="material-symbols-outlined text-[16px]">
                admin_panel_settings
              </span>
              Admin Queue
            </Link>
          )}

          {/* User Avatar with Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              aria-expanded={isDropdownOpen}
              aria-haspopup="true"
              aria-label="User account menu"
              title={`${userName} (${userRole})`}
              className="w-9 h-9 rounded-full bg-primary-container text-on-primary-container font-bold text-xs flex items-center justify-center border border-outline-variant shadow-sm hover:ring-2 hover:ring-primary-fixed transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {userInitials}
            </button>

            {/* Dropdown Menu */}
            {isDropdownOpen && (
              <div
                className="absolute right-0 top-full mt-2 w-64 bg-surface-container-lowest border border-outline-variant rounded-md shadow-lg py-2 z-50"
                style={{
                  boxShadow:
                    "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
                }}
              >
                {/* User info header */}
                <div className="px-4 py-2 border-b border-outline-variant">
                  <div className="font-label-bold text-sm text-on-surface truncate">
                    {userName}
                  </div>
                  {userDesignation ? (
                    <div className="font-body-sm text-[11px] text-on-surface-variant truncate mt-0.5">
                      {userDesignation}
                    </div>
                  ) : (
                    <div className="font-body-sm text-[11px] text-on-surface-variant truncate mt-0.5">
                      {user?.email}
                    </div>
                  )}
                  <span
                    className={`inline-block mt-1.5 px-2 py-0.5 text-[10px] font-bold uppercase rounded ${
                      userRole === "ADMIN"
                        ? "bg-[#ba1a1a]/10 text-[#ba1a1a] border border-[#ba1a1a]/20"
                        : userRole === "TEACHER"
                        ? "bg-[#1b365d]/10 text-[#1b365d] border border-[#1b365d]/20"
                        : "bg-surface-container-high text-on-surface-variant"
                    }`}
                  >
                    {userRole}
                  </span>
                </div>

                {/* Dropdown Items */}
                <div className="py-1">
                  <Link
                    href="/profile"
                    onClick={() => setIsDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-on-surface hover:bg-surface-container-low transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px] text-primary">
                      account_circle
                    </span>
                    My Profile
                  </Link>

                  {(userRole === "TEACHER" || userRole === "ADMIN") && (
                    <Link
                      href="/admin"
                      onClick={() => setIsDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-on-surface hover:bg-surface-container-low transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px] text-primary">
                        admin_panel_settings
                      </span>
                      Admin Queue
                    </Link>
                  )}

                  {userRole === "ADMIN" && (
                    <Link
                      href="/admin/users"
                      onClick={() => setIsDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-on-surface hover:bg-surface-container-low transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px] text-primary">
                        manage_accounts
                      </span>
                      Manage Users
                    </Link>
                  )}
                </div>

                {/* Divider */}
                <div className="border-t border-outline-variant my-1" />

                {/* Sign Out */}
                <div className="py-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsDropdownOpen(false);
                      signOut({ callbackUrl: "/auth/signin" });
                    }}
                    className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#ba1a1a] hover:bg-[#ba1a1a]/10 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px] text-[#ba1a1a]">
                      logout
                    </span>
                    Sign out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>
  );
}
