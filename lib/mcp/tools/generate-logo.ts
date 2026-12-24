import { createClient } from "@supabase/supabase-js";
import { defineTool, type ToolContext } from "@lovable.dev/mcp-js";
import { z } from "zod";

function supabaseAsUser(ctx: ToolContext) {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    global: { headers: { Authorization: `Bearer ${ctx.getToken()}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const StyleEnum = z.enum([
  "minimalist","modern","playful","elegant","bold","vintage","futuristic","handcrafted","luxury","geometric","organic","grunge",
]);
const PaletteEnum = z.enum([
  "mono","blue","warm","nature","pastel","vibrant","earth","dark","gold","neon","ocean","sunset",
]);
const TypeEnum = z.enum([
  "wordmark","icon","emblem","abstract","lettermark","mascot",
]);

export default defineTool({
  name: "generate_logo",
  title: "Generate a logo",
  description:
    "Generate a logo image with Lovable AI and save it to the signed-in user's account. Returns the saved logo id and a data URL preview.",
  inputSchema: {
    brand_name: z.string().trim().min(1).max(80),
    industry: z.string().trim().max(80).optional(),
    style: StyleEnum,
    palette: PaletteEnum,
    logo_type: TypeEnum,
    slogan: z.string().trim().max(120).optional(),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
  handler: async (input, ctx) => {
    if (!ctx.isAuthenticated())
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    const { createClient: makeClient } = await import("@supabase/supabase-js");
    const { assertGenerationAccess } = await import("@/lib/access.server");
    const client = makeClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
      global: { headers: { Authorization: `Bearer ${ctx.getToken()}` } }, auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: verified, error: verifyError } = await client.auth.getUser(ctx.getToken());
    if (verifyError || !verified.user || verified.user.id !== ctx.getUserId()) return { content: [{ type: "text", text: "Sessão inválida." }], isError: true };
    try { await assertGenerationAccess(client); }
    catch { return { content: [{ type: "text", text: "É necessário ter uma assinatura ativa." }], isError: true }; }
    const key = process.env.LOVABLE_API_KEY;
    if (!key)
      return { content: [{ type: "text", text: "Server misconfigured" }], isError: true };

    const prompt = [
      `Design a professional ${input.logo_type} logo for "${input.brand_name}".`,
      input.industry ? `Industry: ${input.industry}.` : "",
      `Visual style: ${input.style}.`,
      `Color palette: ${input.palette}.`,
      input.slogan ? `Slogan: "${input.slogan}".` : "",
      "Vector-style, clean, centered on a plain background, high contrast, no photorealism, no watermark.",
    ]
      .filter(Boolean)
      .join(" ");

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-image",
        messages: [{ role: "user", content: prompt }],
        modalities: ["image", "text"],
      }),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return {
        content: [{ type: "text", text: `AI request failed (${res.status}): ${text.slice(0, 200)}` }],
        isError: true,
      };
    }
    const body = (await res.json()) as {
      choices?: { message?: { images?: { image_url?: { url?: string } }[] } }[];
    };
    const imageUrl = body.choices?.[0]?.message?.images?.[0]?.image_url?.url;
    if (!imageUrl)
      return { content: [{ type: "text", text: "No image returned" }], isError: true };

    const supabase = supabaseAsUser(ctx);
    const { data: saved, error } = await supabase
      .from("logos")
      .insert({
        user_id: ctx.getUserId(),
        brand_name: input.brand_name,
        industry: input.industry ?? null,
        style: input.style,
        palette: input.palette,
        logo_type: input.logo_type,
        image_data: imageUrl,
      })
      .select("id, brand_name, created_at")
      .single();
    if (error)
      return { content: [{ type: "text", text: `Save failed: ${error.message}` }], isError: true };

    return {
      content: [
        { type: "text", text: `Saved logo ${saved.id} for "${saved.brand_name}".` },
      ],
      structuredContent: { id: saved.id, brand_name: saved.brand_name, image_url: imageUrl },
    };
  },
});
