import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const AttachmentSchema = z.object({
  path: z.string().min(1).max(500),
  name: z.string().min(1).max(200),
  mime: z.string().min(1).max(120),
  size: z.number().int().nonnegative().max(50 * 1024 * 1024),
});
export type TicketAttachment = z.infer<typeof AttachmentSchema>;

async function isAdmin(supabase: any, userId: string) {
  const { data } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  return !!data;
}

/** User: create a new ticket + first message (min 10 chars). */
export const createTicket = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) =>
    z
      .object({
        subject: z.string().trim().min(3).max(120),
        body: z.string().trim().min(10, "Escreva pelo menos 10 caracteres").max(5000),
        attachments: z.array(AttachmentSchema).max(10).default([]),
      })
      .parse(i),
  )
  .handler(async ({ data, context }) => {
    const { data: ticket, error } = await context.supabase
      .from("tickets")
      .insert({ user_id: context.userId, subject: data.subject })
      .select("id")
      .single();
    if (error) throw new Error(error.message);

    const { error: mErr } = await context.supabase.from("ticket_messages").insert({
      ticket_id: ticket.id,
      sender_id: context.userId,
      is_admin: false,
      body: data.body,
      attachments: data.attachments,
    });
    if (mErr) throw new Error(mErr.message);

    return { id: ticket.id };
  });

/** List tickets: if user is admin -> all tickets; else own tickets. */
export const listTickets = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const admin = await isAdmin(context.supabase, context.userId);

    const q = context.supabase
      .from("tickets")
      .select("id, user_id, subject, status, created_at, last_message_at, closed_at");

    // Admin panel: oldest active on top (older = higher priority),
    // then closed tickets at the bottom.
    // Regular users: newest first.
    const { data, error } = admin
      ? await q.order("status", { ascending: true }).order("last_message_at", { ascending: true })
      : await q.eq("user_id", context.userId).order("last_message_at", { ascending: false });
    if (error) throw new Error(error.message);

    // Attach emails for admin view.
    let emails = new Map<string, string>();
    if (admin && data && data.length) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const ids = Array.from(new Set(data.map((t) => t.user_id)));
      const { data: users } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
      users?.users.forEach((u) => {
        if (ids.includes(u.id) && u.email) emails.set(u.id, u.email);
      });
    }

    return {
      isAdmin: admin,
      tickets: (data ?? []).map((t) => ({ ...t, email: emails.get(t.user_id) ?? null })),
    };
  });

/** Read one ticket with all messages. */
export const getTicket = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ id: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    const { data: ticket, error } = await context.supabase
      .from("tickets")
      .select("id, user_id, subject, status, created_at, last_message_at, closed_at")
      .eq("id", data.id)
      .single();
    if (error) throw new Error(error.message);

    const { data: messages, error: mErr } = await context.supabase
      .from("ticket_messages")
      .select("id, sender_id, is_admin, body, attachments, created_at")
      .eq("ticket_id", data.id)
      .order("created_at", { ascending: true });
    if (mErr) throw new Error(mErr.message);

    return { ticket, messages: messages ?? [] };
  });

/** Send a message in a ticket. */
export const sendTicketMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) =>
    z
      .object({
        ticket_id: z.string().uuid(),
        body: z.string().trim().min(1).max(5000),
        attachments: z.array(AttachmentSchema).max(10).default([]),
      })
      .parse(i),
  )
  .handler(async ({ data, context }) => {
    const admin = await isAdmin(context.supabase, context.userId);

    const { data: ticket, error: tErr } = await context.supabase
      .from("tickets")
      .select("id, user_id, subject, status")
      .eq("id", data.ticket_id)
      .single();
    if (tErr) throw new Error(tErr.message);
    if (ticket.status !== "open") throw new Error("Ticket fechado");

    const { error } = await context.supabase.from("ticket_messages").insert({
      ticket_id: ticket.id,
      sender_id: context.userId,
      is_admin: admin,
      body: data.body,
      attachments: data.attachments,
    });
    if (error) throw new Error(error.message);

    // Notify the user by email when admin replies. Best-effort — do not fail
    // the message if email is not yet configured on the project.
    if (admin && ticket.user_id !== context.userId) {
      try {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: u } = await supabaseAdmin.auth.admin.getUserById(ticket.user_id);
        const to = u.user?.email;
        const apiKey = process.env.LOVABLE_API_KEY;
        // Derive site origin from the current request so the email link is
        // always absolute even without a configured SITE_URL env var.
        let origin = process.env.SITE_URL ?? "";
        if (!origin) {
          try {
            const req = getRequest();
            const h = req.headers;
            const host = h.get("x-forwarded-host") ?? h.get("host");
            const proto = h.get("x-forwarded-proto") ?? "https";
            if (host) origin = `${proto}://${host}`;
          } catch {
            /* ignore */
          }
        }
        if (to && apiKey) {
          const preview = data.body.length > 240 ? data.body.slice(0, 240) + "…" : data.body;
          await fetch("https://ai.gateway.lovable.dev/v1/email/transactional", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
              to,
              subject: `Nova resposta no seu ticket · ${ticket.subject}`,
              html: `
                <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:560px;margin:auto;padding:24px">
                  <h2 style="margin:0 0 12px">Nova resposta do suporte</h2>
                  <p style="color:#555;margin:0 0 16px">Assunto: <strong>${ticket.subject}</strong></p>
                  <div style="background:#f6f6f8;border-radius:12px;padding:16px;white-space:pre-wrap">${preview.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c] as string))}</div>
                  <p style="margin-top:20px"><a href="${origin}/tickets" style="background:#7c3aed;color:white;padding:10px 16px;border-radius:10px;text-decoration:none">Abrir ticket</a></p>
                </div>`,
            }),
          }).catch(() => {});
        }
      } catch {
        /* ignore email failures */
      }
    }

    return { ok: true };
  });

/** Admin: close a ticket. */
export const closeTicket = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ id: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    if (!(await isAdmin(context.supabase, context.userId))) throw new Error("Forbidden");
    const { error } = await context.supabase
      .from("tickets")
      .update({
        status: "closed",
        closed_at: new Date().toISOString(),
        closed_by: context.userId,
      })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Sign a storage path to render an attachment (works for both parties). */
export const signAttachmentUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ path: z.string().min(1) }).parse(i))
  .handler(async ({ data, context }) => {
    const admin = await isAdmin(context.supabase, context.userId);
    // Only allow if the file belongs to a ticket the user can see.
    const ownerId = data.path.split("/")[0];
    if (!admin && ownerId !== context.userId) throw new Error("Forbidden");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: signed, error } = await supabaseAdmin.storage
      .from("ticket-attachments")
      .createSignedUrl(data.path, 60 * 60);
    if (error) throw new Error(error.message);
    return { url: signed.signedUrl };
  });
