import { AppShell } from "@/components/layout/app-shell"
import { WorkspaceEditor } from "@/components/workspace/workspace-editor"


interface PageProps {
    params: Promise<{
        roomId: string
    }>
}


export default async function WorkspacePage({ params }: PageProps) {
    const { roomId } = await params; // هنا الحل

    return (
        <AppShell noPadding>
            <WorkspaceEditor roomId={roomId} />
        </AppShell>
    )
}