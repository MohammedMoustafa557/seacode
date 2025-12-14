import { AppShell } from "@/components/layout/app-shell"
import { WorkspaceEditor } from "@/components/workspace/workspace-editor"

export default function WorkspacePage() {
  return (
    <AppShell noPadding>
      <WorkspaceEditor />
    </AppShell>
  )
}
