import type { SupabaseClient } from "@supabase/supabase-js";

export async function getClientNotes(supabase: SupabaseClient, clientId: string) {
  return supabase
    .from("progress_notes")
    .select("*")
    .eq("client_id", clientId)
    .order("note_date", { ascending: false });
}

export async function getNote(supabase: SupabaseClient, noteId: string) {
  return supabase
    .from("progress_notes")
    .select("*")
    .eq("id", noteId)
    .single();
}

/**
 * After saving a note, link it to the calendar entry and update status.
 */
export async function linkNoteToCalendar(
  supabase: SupabaseClient,
  clientId: string,
  noteId: string,
  month: number,
  year: number,
  contactSlot: 1 | 2
) {
  // Find the calendar entry for this client/month/year
  const { data: calEntry } = await supabase
    .from("annual_calendar")
    .select("*")
    .eq("client_id", clientId)
    .eq("month", month)
    .eq("year", year)
    .single();

  if (!calEntry) return;

  const updateField = contactSlot === 1
    ? { required_contact_1_note_id: noteId }
    : { required_contact_2_note_id: noteId };

  // Link the note and set the status in a single update.
  const updated = { ...calEntry, ...updateField };
  const contact1Done = !!updated.required_contact_1_note_id || !updated.required_contact_1_type;
  const contact2Done = !!updated.required_contact_2_note_id || !updated.required_contact_2_type;

  await supabase
    .from("annual_calendar")
    .update({ ...updateField, status: contact1Done && contact2Done ? "complete" : "in_progress" })
    .eq("id", calEntry.id);
}

/**
 * Determine which contact slot (1 or 2) a note matches in the calendar.
 */
export function matchContactSlot(
  calEntry: { required_contact_1_category: string | null; required_contact_2_category: string | null; required_contact_1_note_id: string | null; required_contact_2_note_id: string | null },
  noteCategory: string
): 1 | 2 {
  if (calEntry.required_contact_1_category === noteCategory && !calEntry.required_contact_1_note_id) return 1;
  if (calEntry.required_contact_2_category === noteCategory && !calEntry.required_contact_2_note_id) return 2;
  // Default: fill whichever slot is empty
  if (!calEntry.required_contact_1_note_id) return 1;
  return 2;
}

export interface NoteToSave {
  /** progress_notes insert payload (must include client_id, note_date, note_category) */
  row: Record<string, unknown> & { note_date: string; note_category: string };
  month: number;
  year: number;
  slot: 1 | 2;
}

type CalRow = {
  id: string;
  month: number;
  year: number;
  required_contact_1_type: string | null;
  required_contact_2_type: string | null;
  required_contact_1_note_id: string | null;
  required_contact_2_note_id: string | null;
};

/**
 * Save several notes and link them to the client's calendar in as few
 * round-trips as possible: one insert for all notes, one read of the
 * calendar, then one update per calendar month, all sent at once.
 * (Saving notes one by one with linkNoteToCalendar took ~4 trips per note.)
 *
 * Returns the saved note IDs in the same order as `items`.
 */
export async function saveNotesAndLinkCalendar(
  supabase: SupabaseClient,
  clientId: string,
  items: NoteToSave[]
): Promise<{ data: string[] | null; error: { message: string } | null }> {
  if (items.length === 0) return { data: [], error: null };

  const [{ data: saved, error }, { data: calRows }] = await Promise.all([
    supabase
      .from("progress_notes")
      .insert(items.map((i) => i.row))
      .select("id, note_date, note_category"),
    supabase
      .from("annual_calendar")
      .select("id, month, year, required_contact_1_type, required_contact_2_type, required_contact_1_note_id, required_contact_2_note_id")
      .eq("client_id", clientId),
  ]);
  if (error || !saved) return { data: null, error: error ?? { message: "Notes were not saved" } };

  // Match each saved row back to its item (by date + category, falling back to position).
  const ids = items.map((item, idx) => {
    const match = saved.find(
      (s) => s.note_date === item.row.note_date && s.note_category === item.row.note_category
    );
    return (match ?? saved[idx]).id as string;
  });

  // Group the note links by calendar month, then send one update per month.
  const updates = new Map<string, Record<string, string>>();
  items.forEach((item, idx) => {
    const cal = (calRows as CalRow[] | null)?.find((c) => c.month === item.month && c.year === item.year);
    if (!cal) return;
    const u = updates.get(cal.id) ?? {};
    u[item.slot === 1 ? "required_contact_1_note_id" : "required_contact_2_note_id"] = ids[idx];
    updates.set(cal.id, u);
  });

  await Promise.all(
    [...updates].map(([calId, u]) => {
      const merged = { ...(calRows as CalRow[]).find((c) => c.id === calId)!, ...u };
      const done1 = !!merged.required_contact_1_note_id || !merged.required_contact_1_type;
      const done2 = !!merged.required_contact_2_note_id || !merged.required_contact_2_type;
      return supabase
        .from("annual_calendar")
        .update({ ...u, status: done1 && done2 ? "complete" : "in_progress" })
        .eq("id", calId);
    })
  );

  return { data: ids, error: null };
}
