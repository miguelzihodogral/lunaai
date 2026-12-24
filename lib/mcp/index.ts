import { auth, defineMcp } from "@lovable.dev/mcp-js";
import listMyLogos from "./tools/list-my-logos";
import suggestBrand from "./tools/suggest-brand";
import generateLogo from "./tools/generate-logo";

// The OAuth issuer must be the direct Supabase host, not the .lovable.cloud
// proxy. VITE_SUPABASE_PROJECT_ID is inlined at build time by Vite.
const projectRef = import.meta.env.VITE_SUPABASE_PROJECT_ID ?? "project-ref-unset";

export default defineMcp({
  name: "luai-mcp",
  title: "LuAI",
  version: "0.1.0",
  instructions:
    "Ferramentas para gerar e listar logotipos do usuário autenticado. Use `suggest_brand` para transformar uma ideia em parâmetros, `generate_logo` para gerar e salvar um logotipo e `list_my_logos` para consultar o histórico.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [listMyLogos, suggestBrand, generateLogo],
});
