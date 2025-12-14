import { createClient } from "@/utils/supabase/server"
import { redirect } from "next/navigation"
import { SettingsTabs } from "@/components/settings/settings-tabs" // تأكد من المسار
import { AppShell } from "@/components/layout/app-shell"

export default async function SettingsPage() {
  const supabase = await createClient()

  // 1. التحقق من المستخدم
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  // 2. جلب البروفايل بالكامل
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  return (
    <AppShell>
      <div className="container max-w-6xl py-6 space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground">
            Manage your account settings and set e-mail preferences.
          </p>
        </div>

        {/* تمرير البروفايل للتابات عشان توزعه على المكونات */}
        <SettingsTabs profile={profile} email={user.email} />
      </div>
    </AppShell>
  )
}