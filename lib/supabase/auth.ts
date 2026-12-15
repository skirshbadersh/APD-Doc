import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types/database";

export interface AuthUser {
  id: string;
  email: string | null;
}

/**
 * Returns the signed-in user, or null.
 *
 * Uses getClaims(), which verifies the session JWT locally when the Supabase
 * project uses asymmetric signing keys (no round-trip to the Auth server),
 * unlike getUser() which always makes a network request.
 *
 * Wrapped in React cache() so the layout and page share one check per request.
 */
export const getAuthUser = cache(async (): Promise<AuthUser | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  return {
    id: data.claims.sub,
    email: (data.claims.email as string | undefined) ?? null,
  };
});

/**
 * Returns the signed-in user's profile row, or null. Doesn't wait on the auth
 * check: row-level security limits profiles to the user's own row. Cached per
 * request so the layout and pages share one query.
 */
export const getProfile = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("*").maybeSingle();
  return (data as Profile | null) ?? null;
});
