import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAuthUser } from "@/lib/supabase/auth";
import { getClient } from "@/lib/queries/clients";
import { EventsClient } from "@/components/events/events-client";

export default async function ClientEventsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const userPromise = getAuthUser(); // runs alongside the data loads below

  const [{ data: client, error }, { data: events }] = await Promise.all([
    getClient(supabase, id),
    supabase
      .from("client_events")
      .select("*")
      .eq("client_id", id)
      .order("event_date", { ascending: false }),
  ]);
  const user = await userPromise;
  if (!user) redirect("/login");
  if (error || !client) notFound();

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">
        Events: {client.first_name} {client.last_name}
      </h1>
      <p className="text-muted-foreground mb-6">
        Track real-life changes that affect progress notes
      </p>
      <EventsClient clientId={id} initial={events ?? []} />
    </div>
  );
}
