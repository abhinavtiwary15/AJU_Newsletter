"use client";

import { Suspense } from "react";
import { ProfileView } from "@/components/ProfileView";

export default function UserPublicProfilePage({
  params,
}: {
  params: { id: string };
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-surface-container-low flex items-center justify-center p-8">
          <div className="flex items-center gap-2 text-xs font-semibold text-primary">
            <span className="material-symbols-outlined animate-spin text-[20px]">
              progress_activity
            </span>
            Loading Academic Profile...
          </div>
        </div>
      }
    >
      <ProfileView forcedUserId={params.id} allowEmail={false} />
    </Suspense>
  );
}
