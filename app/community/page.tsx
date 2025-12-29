import { AppShell } from "@/components/layout/app-shell"
import { CommunityTabs } from "@/components/community/community-tabs"
import { getFeedPosts } from "@/actions/community"
import { createClient } from "@/utils/supabase/server"

export default async function CommunityPage() {
    // 1. تجهيز البيانات في السيرفر
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    const posts = await getFeedPosts()

    return (
        <AppShell>
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-bold text-foreground">Community</h1>
                    <p className="text-muted-foreground">Connect with fellow developers and join local meetups</p>
                </div>


                <CommunityTabs posts={posts} user={user} />
            </div>
        </AppShell>
    )
}