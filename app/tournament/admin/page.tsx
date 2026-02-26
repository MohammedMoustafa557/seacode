import { AdminDashboard } from "@/components/tournament/admin/AdminDashboard";
import { getTournaments } from "@/app/tournament/actions";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const tournaments = await getTournaments();

  return (
    <div className="container mx-auto py-8 px-4">
      <AdminDashboard initialTournaments={tournaments} />
    </div>
  );
}
