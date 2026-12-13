import Icon from "@/components/Icon";
import { Suspense } from "react";
import { ProfileView } from "@/components/ProfileView";

export default async function UserPublicProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-surface-container-low flex items-center justify-center p-8">
          <div className="flex items-center gap-2 text-xs font-semibold text-primary">
            <Icon name="progress_activity" className="animate-spin text-[20px]" />
            Loading Academic Profile...
          </div>
        </div>
      }
    >
      <ProfileView forcedUserId={id} allowEmail={false} />
    </Suspense>
  );
}
