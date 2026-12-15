import { redirect } from "next/navigation";
import { getAuthUser, getProfile } from "@/lib/supabase/auth";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { ProfileSetupModal } from "@/components/layout/profile-setup-modal";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Run the auth check and profile load together.
  const [user, profile] = await Promise.all([getAuthUser(), getProfile()]);

  if (!user) {
    redirect("/login");
  }

  const needsSetup = !profile?.qo_name;

  return (
    <DashboardShell user={user} profile={profile}>
      {needsSetup && <ProfileSetupModal profile={profile} />}
      {children}
    </DashboardShell>
  );
}
