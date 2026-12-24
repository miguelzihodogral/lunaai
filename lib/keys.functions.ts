import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";

const KeyType = z.enum(["test", "weekly", "monthly", "quarterly", "lifetime", "admin"]);
const ADMIN_EMAIL = "admin@admin.com";

async function assertAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden");
}

function makeCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return `LUAI-${Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

function getClientIp(): string | null {
  try {
    const req = getRequest();
    const h = req.headers;
    const xf = h.get("x-forwarded-for");
    if (xf) return xf.split(",")[0]!.trim();
    return h.get("cf-connecting-ip") || h.get("x-real-ip") || null;
  } catch {
    return null;
  }
}

/** Admin: generate N new keys of a given type */
export const generateKeys = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) =>
    z
      .object({
        key_type: KeyType,
        count: z.number().int().min(1).max(100),
        note: z.string().max(200).optional(),
      })
      .parse(i),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const rows = Array.from({ length: data.count }, () => ({
      code: makeCode(),
      key_type: data.key_type,
      created_by: context.userId,
      note: data.note ?? null,
    }));

    const { data: inserted, error } = await supabaseAdmin
      .from("access_keys")
      .insert(rows)
      .select("id, code, key_type, created_at, note");
    if (error) throw new Error(error.message);
    return { keys: inserted ?? [] };
  });

/** Admin: list all keys */
export const listKeys = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data, error } = await supabaseAdmin
      .from("access_keys")
      .select("id, code, key_type, created_at, redeemed_by, redeemed_at, access_expires_at, redeemed_ip, note, revoked_at")
      .is("revoked_at", null)
      .order("created_at", { ascending: false })
      .limit(2000);
    if (error) throw new Error(error.message);

    const ids = Array.from(new Set((data ?? []).map((k) => k.redeemed_by).filter(Boolean))) as string[];
    const emails = new Map<string, string>();
    if (ids.length) {
      const { data: users } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
      users?.users.forEach((u) => {
        if (ids.includes(u.id) && u.email) emails.set(u.id, u.email);
      });
    }

    return {
      keys: (data ?? []).map((k) => ({
        ...k,
        redeemed_email: k.redeemed_by ? emails.get(k.redeemed_by) ?? null : null,
      })),
    };
  });

/** Admin: revoke (delete) a key */
export const revokeKey = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ id: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Never delete the sole admin key redeemed by the master admin account? Just always allow — admin keys are keys.
    const { error } = await supabaseAdmin.rpc("luai_revoke_key", { _id: data.id });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Admin: delete all expired keys (only keys with a past access_expires_at). */
export const deleteExpiredKeys = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("access_keys")
      .delete()
      .not("access_expires_at", "is", null)
      .lte("access_expires_at", new Date().toISOString())
      .select("id");
    if (error) throw new Error(error.message);
    return { count: data?.length ?? 0 };
  });

/** Admin: delete a user account (blocks deleting master admin). */
export const deleteUserAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ user_id: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    if (data.user_id === context.userId) throw new Error("Não pode excluir a própria conta");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: u, error: uErr } = await supabaseAdmin.auth.admin.getUserById(data.user_id);
    if (uErr) throw new Error(uErr.message);
    if (u.user?.email?.toLowerCase() === ADMIN_EMAIL) {
      throw new Error("Conta admin principal é vitalícia e não pode ser excluída");
    }
    const { data: roles, error: roleError } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", data.user_id).eq("role", "admin");
    if (roleError) throw new Error("Não foi possível verificar os cargos.");
    if (roles?.length) throw new Error("Contas administrativas não podem ser excluídas por esta ação.");
    const { writeAudit } = await import("./admin-management.server");
    await writeAudit(context.userId, data.user_id, "account.delete", "started");
    const { error } = await supabaseAdmin.auth.admin.deleteUser(data.user_id);
    if (error) { await writeAudit(context.userId, data.user_id, "account.delete", "failed"); throw new Error("Não foi possível excluir a conta."); }
    await writeAudit(context.userId, data.user_id, "account.delete", "success");
    return { ok: true };
  });

/** Public: create an account using an access key. */
export const signupWithKey = createServerFn({ method: "POST" })
  .inputValidator((i: unknown) =>
    z
      .object({
        email: z.string().email().max(200),
        password: z.string().min(6).max(200),
        name: z.string().min(1).max(120),
        key: z.string().min(4).max(100),
      })
      .parse(i),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const ip = getClientIp();

    const { data: keyRow, error: keyErr } = await supabaseAdmin
      .from("access_keys")
      .select("id, key_type, created_at, redeemed_by, revoked_at")
      .eq("code", data.key.trim())
      .maybeSingle();
    if (keyErr) throw new Error(keyErr.message);
    if (!keyRow) throw new Error("Key inválida");
    if (keyRow.revoked_at) throw new Error("Chave revogada");
    if (keyRow.redeemed_by) throw new Error("Key já utilizada");
    if (
      keyRow.key_type === "test" &&
      new Date(keyRow.created_at).getTime() < Date.now() - 5 * 60 * 1000
    ) {
      throw new Error("Key de teste expirada");
    }

    const { data: created, error: cErr } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      user_metadata: { full_name: data.name },
    });
    if (cErr || !created.user) throw new Error(cErr?.message ?? "Falha ao criar usuário");

    const { data: redeemed, error: rErr } = await supabaseAdmin.rpc("redeem_access_key", {
      _code: data.key.trim(),
      _user_id: created.user.id,
      _ip: ip,
    });
    if (rErr) {
      await supabaseAdmin.auth.admin.deleteUser(created.user.id);
      throw new Error(rErr.message);
    }
    const r = redeemed as { ok: boolean; error?: string };
    if (!r?.ok) {
      await supabaseAdmin.auth.admin.deleteUser(created.user.id);
      throw new Error(r?.error ?? "Falha ao aplicar a key");
    }

    return { ok: true };
  });

/** Get current user access status */
export const myAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("luai_access");
    if (error) throw new Error("Não foi possível verificar seu acesso.");
    return z.object({ isAdmin: z.boolean(), active: z.boolean(), blocked: z.boolean(), lifetime: z.boolean(), key_type: z.string().nullable(), expires_at: z.string().nullable() }).parse(data);
  });
