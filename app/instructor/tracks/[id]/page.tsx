import { AppShell } from "@/components/layout/app-shell";
import { TrackDetailManagement } from "@/components/instructor/track-detail-management";
import { Suspense } from "react";
import { Loader2 } from "lucide-react";

export default async function ManageTrackDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const { id } = await params; // Await params if it's a Promise
  return (
    <AppShell>
      <div className="space-y-6 p-6">
        {/* Using Suspense for better loading state handling */}
        <Suspense
          fallback={
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          }
        >
          <TrackDetailManagement trackId={id} />
        </Suspense>
      </div>
    </AppShell>
  );
}
