import { defineTool, type ToolContext } from "@lovable.dev/mcp-js";
import { z } from "zod";

export default defineTool({
  name: "suggest_brand",
  title: "Suggest brand identity",
  description:
    "Given a short business idea in pt-BR or English, suggest a brand name, industry, visual style, palette and logo type suitable for logo generation.",
  inputSchema: {
    idea: z.string().trim().min(3).max(300).describe("Short description of the business or product."),
  },
  annotations: { readOnlyHint: true, openWorldHint: true },
  handler: async ({ idea }, ctx: ToolContext) => {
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

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content:
              "Você sugere identidade de marca. Responda APENAS um JSON válido com as chaves: name (string curta), industry (string curta), style (um de: minimalist, modern, playful, elegant, bold, vintage, futuristic, handcrafted), palette (um de: mono, blue, warm, nature, pastel, vibrant, earth, dark), type (um de: wordmark, icon, emblem, abstract, lettermark, mascot).",
          },
          { role: "user", content: `Ideia: ${idea}` },
        ],
        response_format: { type: "json_object" },
      }),
    });
    if (!res.ok)
      return {
        content: [{ type: "text", text: `AI request failed: ${res.status}` }],
        isError: true,
      };
    const body = (await res.json()) as { choices: { message: { content: string } }[] };
    const content = body.choices?.[0]?.message?.content ?? "{}";
    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch {
      return { content: [{ type: "text", text: "Invalid AI response" }], isError: true };
    }
    return {
      content: [{ type: "text", text: JSON.stringify(parsed) }],
      structuredContent: { suggestion: parsed },
    };
  },
});
