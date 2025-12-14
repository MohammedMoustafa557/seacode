import {AppShell} from "@/components/layout/app-shell"; // ✅ Server Component
import  {AdminUsersView} from "@/components/admin/users-view"; // ✅ Client Component

export default function AdminUsersPage() {
  return (
    <AppShell>
      <AdminUsersView />
    </AppShell>
  );
}