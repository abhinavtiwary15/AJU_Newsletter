"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function BottomNav() {
  const pathname = usePathname();

  const isHome = pathname === "/";
  const isPost = pathname === "/posts/create";
  const isNotifications = pathname.startsWith("/notifications");
  const isEvents = pathname.startsWith("/events");

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 w-full z-50 bg-surface-container-lowest border-t border-outline-variant flex justify-around items-center h-[56px] px-2 shadow-lg"
      aria-label="Mobile Navigation"
    >
      <Link
        href="/"
        className={`flex flex-col items-center justify-center w-full h-full font-label-bold text-[10px] transition-colors ${
          isHome
            ? "text-primary"
            : "text-on-surface-variant hover:text-primary opacity-80 hover:opacity-100"
        }`}
      >
        <span
          className={`material-symbols-outlined text-[20px] ${
            isHome ? "icon-fill" : ""
          }`}
        >
          home
        </span>
        Home
      </Link>

      <Link
        href="/posts/create"
        className={`flex flex-col items-center justify-center w-full h-full font-label-bold text-[10px] transition-colors ${
          isPost
            ? "text-primary"
            : "text-primary hover:opacity-90"
        }`}
      >
        <span
          className={`material-symbols-outlined text-[26px] ${
            isPost ? "icon-fill" : ""
          }`}
        >
          add_circle
        </span>
        Post
      </Link>

      <Link
        href="/notifications"
        className={`flex flex-col items-center justify-center w-full h-full font-label-bold text-[10px] transition-colors ${
          isNotifications
            ? "text-primary"
            : "text-on-surface-variant hover:text-primary opacity-80 hover:opacity-100"
        }`}
      >
        <span
          className={`material-symbols-outlined text-[20px] ${
            isNotifications ? "icon-fill" : ""
          }`}
        >
          notifications
        </span>
        Notifications
      </Link>

      <Link
        href="/events"
        className={`flex flex-col items-center justify-center w-full h-full font-label-bold text-[10px] transition-colors ${
          isEvents
            ? "text-primary"
            : "text-on-surface-variant hover:text-primary opacity-80 hover:opacity-100"
        }`}
      >
        <span
          className={`material-symbols-outlined text-[20px] ${
            isEvents ? "icon-fill" : ""
          }`}
        >
          calendar_month
        </span>
        Events
      </Link>
    </nav>
  );
}
