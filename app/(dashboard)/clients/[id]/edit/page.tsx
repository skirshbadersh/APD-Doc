import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAuthUser } from "@/lib/supabase/auth";
import { getClient, getClientConsiderations } from "@/lib/queries/clients";
import { ClientForm } from "@/components/clients/client-form";

export default async function EditClientPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const userPromise = getAuthUser(); // runs alongside the data loads below

  const [{ data: client, error }, { data: considerations }] = await Promise.all([
    getClient(supabase, id),
    getClientConsiderations(supabase, id),
  ]);
  const user = await userPromise;
  if (!user) redirect("/login");
  if (error || !client) notFound();

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">
        Edit: {client.first_name} {client.last_name}
      </h1>
      <ClientForm
        mode="edit"
        client={client}
        existingConsiderations={considerations}
        userId={user.id}
      />
    </div>
  );
}
