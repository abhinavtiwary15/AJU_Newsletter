"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import AppHeader from "@/components/AppHeader";
import BottomNav from "@/components/BottomNav";

interface UserItem {
  id: string;
  name: string | null;
  email: string;
  role: "STUDENT" | "TEACHER" | "ADMIN";
  designation: string | null;
  department: {
    id: number;
    name: string;
  } | null;
}

interface PaginationData {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export default function AdminUsersClient({
  currentUserId,
}: {
  currentUserId: string;
}) {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [pagination, setPagination] = useState<PaginationData>({
    page: 1,
    pageSize: 25,
    totalCount: 0,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setActiveSearch(searchInput);
      setPage(1); // Reset to page 1 on new search
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const params = new URLSearchParams({
        page: page.toString(),
        search: activeSearch,
      });

      const res = await fetch(`/api/admin/users?${params.toString()}`);
      if (!res.ok) {
        throw new Error("Failed to load users list.");
      }

      const data = await res.json();
      setUsers(data.users || []);
      setPagination(
        data.pagination || {
          page: 1,
          pageSize: 25,
          totalCount: 0,
          totalPages: 1,
        }
      );
    } catch (err: unknown) {
      console.error("Fetch users error:", err);
      setErrorMessage(
        (err as Error).message || "Could not retrieve user directory."
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, activeSearch]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleRoleChange = async (
    userId: string,
    newRole: "STUDENT" | "TEACHER" | "ADMIN"
  ) => {
    const previousUsers = [...users];
    const targetUser = users.find((u) => u.id === userId);
    if (!targetUser || targetUser.role === newRole) return;

    // Optimistically update UI
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
    );
    setUpdatingUserId(userId);
    setErrorMessage(null);
    setActionMessage(null);

    try {
      const res = await fetch(`/api/admin/users/${userId}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: newRole }),
      });

      const data = await res.json();

      if (!res.ok) {
        // Revert on failure
        setUsers(previousUsers);
        setErrorMessage(data.error || "Failed to update user role.");
        return;
      }

      setActionMessage(
        `Updated ${targetUser.name || targetUser.email}'s role to ${newRole}.`
      );
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err) {
      console.error("Role update error:", err);
      setUsers(previousUsers);
      setErrorMessage("Network error while updating role. Please try again.");
    } finally {
      setUpdatingUserId(null);
    }
  };

  const getRoleBadgeClasses = (role: string) => {
    switch (role) {
      case "ADMIN":
        return "bg-[#ba1a1a]/10 text-[#ba1a1a] border-[#ba1a1a]/30";
      case "TEACHER":
        return "bg-[#1b365d]/10 text-[#1b365d] border-[#1b365d]/30";
      default:
        return "bg-surface-container-high text-on-surface-variant border-outline-variant";
    }
  };

  return (
    <div className="bg-surface-container-low text-on-background min-h-screen flex flex-col font-sans">
      <AppHeader />

      <main className="flex-grow pt-[84px] pb-24 md:pb-12 px-container-padding max-w-6xl mx-auto w-full">
        {/* Banner Header */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 mb-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="material-symbols-outlined text-[24px] text-primary">
                manage_accounts
              </span>
              <h1 className="font-headline-md text-xl md:text-2xl font-bold text-on-surface">
                User Management Directory
              </h1>
            </div>
            <p className="text-xs text-on-surface-variant">
              Manage institutional user accounts, access roles, and academic departments.
            </p>
          </div>
        </div>

        {/* Tab Controls: Approval Queue vs User Management */}
        <div className="flex items-center gap-2 mb-6 border-b border-outline-variant pb-2">
          <Link
            href="/admin"
            className="px-4 py-2 rounded-lg text-xs font-label-bold flex items-center gap-2 bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:text-primary hover:bg-surface-container-low transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">
              pending_actions
            </span>
            Approval Queue
          </Link>

          <div className="px-4 py-2 rounded-lg text-xs font-label-bold flex items-center gap-2 bg-primary text-on-primary shadow-sm">
            <span className="material-symbols-outlined text-[18px]">
              manage_accounts
            </span>
            User Management ({pagination.totalCount})
          </div>
        </div>

        {/* Success Action Notification Toast */}
        {actionMessage && (
          <div className="mb-6 p-4 bg-primary-container/30 text-on-primary-container border border-primary/30 rounded-lg text-xs font-semibold flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-primary">
                check_circle
              </span>
              <span>{actionMessage}</span>
            </div>
            <button
              onClick={() => setActionMessage(null)}
              className="hover:opacity-80 p-1"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          </div>
        )}

        {/* Error Banner */}
        {errorMessage && (
          <div className="mb-6 p-4 bg-error-container text-on-error-container border border-error/30 rounded-lg text-xs font-semibold flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">error</span>
              <span>{errorMessage}</span>
            </div>
            <button
              onClick={() => setErrorMessage(null)}
              className="hover:opacity-80 p-1"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          </div>
        )}

        {/* Search Bar */}
        <div className="mb-6 bg-surface-container-lowest border border-outline-variant rounded-xl p-4 shadow-sm flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-grow w-full">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">
              search
            </span>
            <input
              type="text"
              placeholder="Search users by name, university email, or designation..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg pl-9 pr-8 py-2 text-xs text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors"
            />
            {searchInput && (
              <button
                onClick={() => setSearchInput("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface flex items-center"
              >
                <span className="material-symbols-outlined text-[16px]">
                  close
                </span>
              </button>
            )}
          </div>
          <span className="text-xs text-on-surface-variant shrink-0 font-medium">
            {pagination.totalCount} {pagination.totalCount === 1 ? "user" : "users"} found
          </span>
        </div>

        {/* Users Table */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-2 text-primary">
              <span className="material-symbols-outlined text-[32px] animate-spin">
                progress_activity
              </span>
              <span className="text-xs font-semibold">Loading directory...</span>
            </div>
          ) : users.length === 0 ? (
            <div className="py-16 px-4 text-center">
              <span className="material-symbols-outlined text-[48px] text-on-surface-variant opacity-40 mb-2">
                person_search
              </span>
              <h3 className="font-bold text-sm text-on-surface">No users found</h3>
              <p className="text-xs text-on-surface-variant mt-1">
                {activeSearch
                  ? `No user matches "${activeSearch}". Try another search term.`
                  : "No users currently registered."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-surface-container-low border-b border-outline-variant text-on-surface-variant font-label-bold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Institutional Email</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Designation</th>
                    <th className="py-3 px-4">Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {users.map((user) => {
                    const initials = (user.name || user.email)
                      .split(/[\s._-]+/)
                      .filter(Boolean)
                      .map((w) => w[0])
                      .join("")
                      .substring(0, 2)
                      .toUpperCase();

                    const isSelf = user.id === currentUserId;
                    const isUpdating = updatingUserId === user.id;

                    return (
                      <tr
                        key={user.id}
                        className="hover:bg-surface-container-low/60 transition-colors"
                      >
                        {/* Name + Initials */}
                        <td className="py-3.5 px-4 font-semibold text-on-surface">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-full bg-primary-container text-on-primary-container font-bold text-[10px] flex items-center justify-center shrink-0 border border-outline-variant">
                              {initials}
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span>{user.name || "Unnamed User"}</span>
                                {isSelf && (
                                  <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.2 rounded font-bold">
                                    You
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Email Column (Admin Only) */}
                        <td className="py-3.5 px-4 font-mono text-[11px] text-on-surface-variant">
                          {user.email}
                        </td>

                        {/* Department */}
                        <td className="py-3.5 px-4 text-on-surface-variant">
                          {user.department ? (
                            <span className="bg-surface-container-high px-2 py-0.5 rounded text-[11px]">
                              {user.department.name}
                            </span>
                          ) : (
                            <span className="text-on-surface-variant opacity-60">
                              None
                            </span>
                          )}
                        </td>

                        {/* Designation */}
                        <td className="py-3.5 px-4 text-on-surface-variant">
                          {user.designation || (
                            <span className="opacity-50">—</span>
                          )}
                        </td>

                        {/* Role Dropdown */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <select
                              value={user.role}
                              onChange={(e) =>
                                handleRoleChange(
                                  user.id,
                                  e.target.value as "STUDENT" | "TEACHER" | "ADMIN"
                                )
                              }
                              disabled={isUpdating}
                              aria-label={`Change role for ${user.name || user.email}`}
                              className={`text-[11px] font-bold py-1 px-2.5 rounded border transition-all cursor-pointer outline-none focus:ring-1 focus:ring-primary ${getRoleBadgeClasses(
                                user.role
                              )} ${
                                isUpdating
                                  ? "opacity-50 cursor-not-allowed"
                                  : "hover:opacity-90"
                              }`}
                            >
                              <option value="STUDENT">STUDENT</option>
                              <option value="TEACHER">TEACHER</option>
                              <option value="ADMIN">ADMIN</option>
                            </select>
                            {isUpdating && (
                              <span className="material-symbols-outlined text-[14px] animate-spin text-primary">
                                progress_activity
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Controls (25 per page) */}
          {pagination.totalPages > 1 && (
            <div className="border-t border-outline-variant p-4 bg-surface-container-low flex flex-col sm:flex-row items-center justify-between gap-3">
              <span className="text-xs text-on-surface-variant">
                Showing{" "}
                <span className="font-semibold text-on-surface">
                  {(pagination.page - 1) * pagination.pageSize + 1}
                </span>{" "}
                to{" "}
                <span className="font-semibold text-on-surface">
                  {Math.min(
                    pagination.page * pagination.pageSize,
                    pagination.totalCount
                  )}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-on-surface">
                  {pagination.totalCount}
                </span>{" "}
                users
              </span>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={pagination.page <= 1 || isLoading}
                  className="px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-xs font-semibold text-on-surface hover:bg-surface-container-high transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    chevron_left
                  </span>
                  Previous
                </button>

                <span className="text-xs font-semibold px-2 text-on-surface">
                  Page {pagination.page} of {pagination.totalPages}
                </span>

                <button
                  onClick={() =>
                    setPage((p) => Math.min(pagination.totalPages, p + 1))
                  }
                  disabled={
                    pagination.page >= pagination.totalPages || isLoading
                  }
                  className="px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-xs font-semibold text-on-surface hover:bg-surface-container-high transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
                >
                  Next
                  <span className="material-symbols-outlined text-[16px]">
                    chevron_right
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
