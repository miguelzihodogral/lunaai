import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { z } from "zod";

type AppSupabaseClient = SupabaseClient<Database>;

type AuthContext = { supabase: AppSupabaseClient; userId: string };

async function assertAdmin(context: AuthContext): Promise<void> {
  const { data, error } = await context.supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", context.userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden");
}

export const adminStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [users, logos, downloads, profiles, roles] = await Promise.all([
      supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
      supabaseAdmin.from("logos").select("id, user_id, brand_name, style, palette, logo_type, created_at").order("created_at", { ascending: false }),
      supabaseAdmin.from("downloads").select("id, user_id, logo_id, brand_name, created_at").order("created_at", { ascending: false }),
      supabaseAdmin.from("profiles").select("id, access_expires_at, access_key_type"),
      supabaseAdmin.from("user_roles").select("user_id, role"),
    ]);

    if (users.error) throw new Error(users.error.message);
    if (logos.error) throw new Error(logos.error.message);
    if (downloads.error) throw new Error(downloads.error.message);

    const profileMap = new Map((profiles.data ?? []).map((p) => [p.id, p]));
    const adminSet = new Set(
      (roles.data ?? []).filter((r) => r.role === "admin").map((r) => r.user_id),
    );
    const now = Date.now();

    const allUsersLite = users.data.users.map((u) => {
      const p = profileMap.get(u.id);
      const isAdmin = adminSet.has(u.id);
      const lifetime =
        isAdmin || p?.access_key_type === "lifetime" || p?.access_key_type === "admin";
      const expiresAt = p?.access_expires_at ?? null;
      const active =
        lifetime || (!!expiresAt && new Date(expiresAt).getTime() > now);
      return {
        id: u.id,
        email: u.email,
        created_at: u.created_at,
        last_sign_in_at: u.last_sign_in_at,
        full_name: (u.user_metadata as any)?.full_name ?? null,
        key_type: p?.access_key_type ?? null,
        access_expires_at: expiresAt,
        is_admin: isAdmin,
        lifetime,
        active,
      };
    });

    // Active users only for the users list; keep full directory available
    // so logos/downloads from now-inactive users still resolve to an email.
    const usersLite = allUsersLite;
    const directory = allUsersLite.map(({ id, email, full_name }) => ({ id, email, full_name }));

    return {
      totals: {
        users: usersLite.filter(u => u.active).length,
        logos: logos.data?.length ?? 0,
        downloads: downloads.data?.length ?? 0,
      },
      users: usersLite,
      directory,
      logos: logos.data ?? [],
      downloads: downloads.data ?? [],
    };
  });


export const adminGetLogoImage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ id: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("logos")
      .select("image_data")
      .eq("id", data.id)
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

const TrackInput = z.object({
  logo_id: z.string().uuid().optional(),
  brand_name: z.string().optional(),
  slot_index: z.number().int().optional(),
});

export const trackDownload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => TrackInput.parse(i))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("downloads")
      .insert({ ...data, user_id: context.userId });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const isCurrentUserAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .maybeSingle();
    return { isAdmin: !!data };
  });
