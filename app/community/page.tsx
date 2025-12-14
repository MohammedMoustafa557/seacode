import { AppShell } from "@/components/layout/app-shell"
import { CommunityTabs } from "@/components/community/community-tabs"

export default function CommunityPage() {
  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Community</h1>
          <p className="text-muted-foreground">Connect with fellow developers and join local meetups</p>
        </div>
        <CommunityTabs />
      </div>
    </AppShell>
  )
}
