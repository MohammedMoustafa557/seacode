import {AppShell} from "@/components/layout/app-shell"; // ✅ Server Component
import { MeetingView } from "@/components/meeting/meeting-view"; // ✅ Client Component

export default function MeetingPage() {
  return (
    <AppShell>
      <MeetingView />
    </AppShell>
  );
}