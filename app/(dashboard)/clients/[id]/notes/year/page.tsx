import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAuthUser, getProfile } from "@/lib/supabase/auth";
import {
  getClient, getClientConsiderations, getClientContacts,
  getClientServices, getClientGoals, getClientMedications,
} from "@/lib/queries/clients";
import { YearPreviewClient } from "@/components/notes/year-preview-client";

export default async function YearPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const userPromise = getAuthUser(); // runs alongside the data loads below

  const [
    { data: client, error },
    { data: considerations },
    { data: contacts },
    { data: services },
    { data: goals },
    { data: medications },
    { data: profile },
    { data: calendar },
  ] = await Promise.all([
    getClient(supabase, id),
    getClientConsiderations(supabase, id),
    getClientContacts(supabase, id),
    getClientServices(supabase, id),
    getClientGoals(supabase, id),
    getClientMedications(supabase, id),
    getProfile().then((data) => ({ data })),
    supabase.from("annual_calendar").select("*").eq("client_id", id).order("year").order("month"),
  ]);
  const user = await userPromise;
  if (!user) redirect("/login");

  if (error || !client) notFound();

  return (
    <YearPreviewClient
      client={client}
      contacts={contacts ?? []}
      services={services ?? []}
      goals={goals ?? []}
      medications={medications ?? []}
      considerations={considerations ?? []}
      profile={profile}
      calendar={calendar ?? []}
    />
  );
}
