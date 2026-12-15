import { getAuthUser, getProfile } from "@/lib/supabase/auth";
import { redirect } from "next/navigation";
import { ProfileForm } from "@/components/layout/profile-form";

export default async function SettingsPage() {
  const [user, profile] = await Promise.all([getAuthUser(), getProfile()]);

  if (!user) redirect("/login");

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold mb-1">Settings</h1>
      <p className="text-muted-foreground mb-6">
        Update your profile and Qualified Organization details.
      </p>
      <ProfileForm profile={profile} />
    </div>
  );
}
