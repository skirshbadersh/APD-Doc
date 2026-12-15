import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAuthUser } from "@/lib/supabase/auth";
import { getClient } from "@/lib/queries/clients";
import { getClientNotes } from "@/lib/queries/notes";
import { NotesListClient } from "@/components/notes/notes-list-client";

export default async function ClientNotesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const userPromise = getAuthUser(); // runs alongside the data loads below

  const [{ data: client, error }, { data: notes }] = await Promise.all([
    getClient(supabase, id),
    getClientNotes(supabase, id),
  ]);
  const user = await userPromise;
  if (!user) redirect("/login");
  if (error || !client) notFound();

  return (
    <NotesListClient
      clientId={id}
      clientName={`${client.first_name} ${client.last_name}`}
      initialNotes={notes ?? []}
    />
  );
}
