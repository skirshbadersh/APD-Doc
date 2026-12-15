import { createClient } from "@/lib/supabase/server";
import { loadDashboardData } from "@/lib/queries/dashboard";
import { DashboardClient } from "@/components/dashboard/dashboard-client";

// Load the current month's work queue on the server so the dashboard arrives
// with its data, instead of the browser fetching it after the page loads.
// Sign-in is enforced by the proxy and the dashboard layout; row-level
// security limits every query to this user's clients.
export default async function DashboardPage() {
  const supabase = await createClient();
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const initialData = await loadDashboardData(supabase, month, year);

  return <DashboardClient initialMonth={month} initialYear={year} initialData={initialData} />;
}
