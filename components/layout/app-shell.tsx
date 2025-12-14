import { createClient } from "@/utils/supabase/server"
import { ShellUI } from "./shell-ui" // دلوقتي هيلاقي ShellUI صح

export async function AppShell({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  let profile = null

  if (user) {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()
    profile = data
  }

  return (
    <ShellUI userProfile={profile}>
      {children}
    </ShellUI>
  )
}