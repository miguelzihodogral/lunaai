import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const SuggestInput = z.object({ idea: z.string().trim().min(1).max(300) });

export const suggestBrand = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => SuggestInput.parse(i))
  .handler(async ({ data, context }) => {
    const { assertGenerationAccess } = await import("@/lib/access.server");
    await assertGenerationAccess(context.supabase);
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content:
              "Você sugere identidade de marca em pt-BR. Responda APENAS um JSON válido com as chaves: name (string curta), industry (string curta), style (um de: minimalist, modern, playful, elegant, bold, vintage, futuristic, handcrafted), palette (um de: mono, blue, warm, nature, pastel, vibrant, earth, dark), type (um de: wordmark, icon, emblem, abstract, lettermark, mascot).",
          },
          { role: "user", content: `Ideia: ${data.idea}` },
        ],
        response_format: { type: "json_object" },
      }),
    });
    if (!res.ok) throw new Error(`AI request failed: ${res.status}`);
    const body = (await res.json()) as { choices: { message: { content: string } }[] };
    const content = body.choices?.[0]?.message?.content ?? "{}";
    return JSON.parse(content) as {
      name: string;
      industry: string;
      style: string;
      palette: string;
      type: string;
    };
  });

const SaveInput = z.object({
  brand_name: z.string().min(1),
  industry: z.string().optional(),
  style: z.string().optional(),
  palette: z.string().optional(),
  logo_type: z.string().optional(),
  image_data: z.string().min(1).max(20_000_000),
  prompt: z.string().max(2000).optional(),
});

export const saveLogo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => SaveInput.parse(i))
  .handler(async ({ data, context }) => {
    const { error, data: row } = await context.supabase
      .from("logos")
      .insert({ ...data, user_id: context.userId })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

export const listMyLogos = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("logos")
      .select("*")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  });

export const deleteLogo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ id: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("logos").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
