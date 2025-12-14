import {AppShell} from "@/components/layout/app-shell"; 
import { AdminDashboardView } from "@/components/admin/dashboard-view"; 

export default function AdminDashboardPage() {
  return (
    <AppShell>
      <AdminDashboardView />
    </AppShell>
  );
}