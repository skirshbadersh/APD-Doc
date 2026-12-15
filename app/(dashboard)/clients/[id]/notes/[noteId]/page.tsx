import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAuthUser } from "@/lib/supabase/auth";
import { getClient } from "@/lib/queries/clients";
import { getNote } from "@/lib/queries/notes";
import { NoteViewClient } from "@/components/notes/note-view-client";

export default async function NoteDetailPage({
  params,
}: {
  params: Promise<{ id: string; noteId: string }>;
}) {
  const { id, noteId } = await params;
  const supabase = await createClient();
  const userPromise = getAuthUser(); // runs alongside the data loads below

  const [{ data: client, error: clientErr }, { data: note, error: noteErr }] = await Promise.all([
    getClient(supabase, id),
    getNote(supabase, noteId),
  ]);
  const user = await userPromise;
  if (!user) redirect("/login");
  if (clientErr || !client) notFound();
  if (noteErr || !note) notFound();

  return (
    <NoteViewClient client={client} note={note} />
  );
}
