import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, ShieldCheck, KeyRound } from "lucide-react";
import { toast } from "sonner";
import logoDark from "@/assets/logo.webp";
import logoLight from "@/assets/logo-light.webp";
import { useTheme } from "@/hooks/use-theme";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>) => ({
    ...(typeof s["next"] === "string" ? { next: s["next"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Entrar · LuAI" },
      { name: "description", content: "Entre ou crie sua conta para escolher um plano LuAI." },
    ],
  }),
  component: AuthPage,
});

function safeNext(v: string): string {
  return v.startsWith("/") && !v.startsWith("//") ? v : "/";
}

function AuthPage() {
  const navigate = useNavigate();
  const { next } = Route.useSearch();
  const target = safeNext(next ?? "");
  const { theme } = useTheme();
  const logoUrl = theme === "light" ? logoLight : logoDark;
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      if (data.session) {
        window.location.assign(target);
        return;
      }

    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name }, emailRedirectTo: `${window.location.origin}/auth?next=${encodeURIComponent(target)}` } });
        if (error) throw error;
        if (data.session) { toast.success("Conta criada com sucesso!"); window.location.assign(target); }
        else { toast.success("Confira seu e-mail para confirmar o cadastro. Depois, entre para continuar a compra."); setMode("signin"); }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (target === "/") {
          navigate({ to: "/", replace: true });
        } else {
          window.location.assign(target);
        }
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro na autenticação");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative min-h-dvh flex items-center justify-center px-4 py-8 sm:py-10 overflow-hidden pt-safe pb-safe">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage:
            "radial-gradient(600px 400px at 20% 20%, color-mix(in oklab, var(--primary) 25%, transparent), transparent 60%), radial-gradient(600px 400px at 80% 80%, color-mix(in oklab, var(--primary-glow) 22%, transparent), transparent 60%)",
        }}
      />
      <div className="w-full max-w-md space-y-5 sm:space-y-6 animate-fade-in">
        <Link
          to="/"
          className="flex items-center gap-2 justify-center group focus-visible:outline-none"
        >
          <span
            aria-hidden
            className="grid h-10 w-10 place-items-center rounded-xl bg-background/40 shadow-glow overflow-hidden transition-transform group-hover:scale-105"
          >
            <img src={logoUrl} alt="" width={40} height={40} decoding="async" fetchPriority="high" className="h-full w-full object-contain" />
          </span>
          <span className="font-semibold text-base sm:text-lg">
            <span className="text-gradient">LuAI</span>
          </span>
        </Link>

        <div className="rounded-2xl border bg-card/80 backdrop-blur-xl p-5 sm:p-7 space-y-5 shadow-soft">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              {mode === "signin" ? "Bem-vindo de volta" : "Crie sua conta"}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {mode === "signin"
                ? "Acesse seu histórico e continue de onde parou."
                : "Crie sua conta para escolher um plano. O cadastro não libera geração gratuita."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="name">Nome</Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    autoComplete="name"
                  />
                </div>
              </>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
              />
            </div>
            <Button
              type="submit"
              className="w-full h-11 bg-brand-gradient text-primary-foreground shadow-glow hover:brightness-110"
              disabled={busy}
            >
              {busy && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {mode === "signin" ? "Entrar" : "Criar conta"}
            </Button>
          </form>

          <Button asChild variant="link" className="w-full"><Link to="/recuperar-senha">Esqueci minha senha</Link></Button>
          <button
            type="button"
            className="text-sm text-primary hover:underline w-full text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
            onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
          >
            {mode === "signin"
              ? "Não tem conta? Crie sua conta"
              : "Já tem conta? Entre"}
          </button>

        </div>
      </div>
    </div>
  );
}
