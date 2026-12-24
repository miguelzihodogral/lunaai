import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { useServerFn } from "@tanstack/react-start";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Moon, Sun } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { updateDisplayName } from "@/lib/account.functions";
import { useTheme } from "@/hooks/use-theme";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User;
};

export function AccountSettingsDialog({ open, onOpenChange, user }: Props) {
  const { theme, setTheme } = useTheme();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Configurações da conta</DialogTitle>
          <DialogDescription className="truncate">{user.email}</DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="appearance" className="w-full">
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="appearance">Tema</TabsTrigger>
            <TabsTrigger value="name">Nome</TabsTrigger>
            <TabsTrigger value="email">Email</TabsTrigger>
            <TabsTrigger value="password">Senha</TabsTrigger>
          </TabsList>

          <TabsContent value="appearance" className="space-y-3 pt-4">
            <p className="text-sm text-muted-foreground">
              Escolha o visual do site. A troca aplica na paleta e no logotipo.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTheme("light")}
                aria-pressed={theme === "light"}
                className={[
                  "flex flex-col items-center gap-2 rounded-xl border p-4 transition-all",
                  theme === "light"
                    ? "border-primary bg-primary/10 shadow-glow"
                    : "border-border hover:border-primary/50",
                ].join(" ")}
              >
                <Sun className="w-5 h-5" />
                <span className="text-sm font-medium">Claro</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme("dark")}
                aria-pressed={theme === "dark"}
                className={[
                  "flex flex-col items-center gap-2 rounded-xl border p-4 transition-all",
                  theme === "dark"
                    ? "border-primary bg-primary/10 shadow-glow"
                    : "border-border hover:border-primary/50",
                ].join(" ")}
              >
                <Moon className="w-5 h-5" />
                <span className="text-sm font-medium">Escuro</span>
              </button>
            </div>
          </TabsContent>

          <TabsContent value="name" className="pt-4">
            <NameForm />
          </TabsContent>

          <TabsContent value="email" className="pt-4">
            <EmailForm currentEmail={user.email ?? ""} />
          </TabsContent>

          <TabsContent value="password" className="pt-4">
            <PasswordForm />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function NameForm() {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const update = useServerFn(updateDisplayName);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user || !active) return;
      const { data } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", u.user.id)
        .maybeSingle();
      if (active) {
        setName(data?.display_name ?? "");
        setInitialLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length === 0) {
      toast.error("Informe um nome");
      return;
    }
    setLoading(true);
    try {
      await update({ data: { display_name: name.trim() } });
      toast.success("Nome atualizado");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao atualizar");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="display_name">Nome de exibição</Label>
        <Input
          id="display_name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Seu nome"
          maxLength={80}
          disabled={initialLoading}
        />
      </div>
      <Button type="submit" disabled={loading || initialLoading} className="w-full bg-brand-gradient text-primary-foreground">
        {loading && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
        Salvar nome
      </Button>
    </form>
  );
}

function EmailForm({ currentEmail }: { currentEmail: string }) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      toast.error("Email inválido");
      return;
    }
    if (trimmed === currentEmail.toLowerCase()) {
      toast.error("Este já é o seu email atual");
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ email: trimmed });
      if (error) throw error;
      toast.success("Enviamos um link de confirmação para o novo email.");
      setEmail("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao atualizar");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="space-y-2">
        <Label>Email atual</Label>
        <Input value={currentEmail} disabled />
      </div>
      <div className="space-y-2">
        <Label htmlFor="new_email">Novo email</Label>
        <Input
          id="new_email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="novo@email.com"
          maxLength={255}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Enviaremos um link de confirmação para o novo endereço.
      </p>
      <Button type="submit" disabled={loading} className="w-full bg-brand-gradient text-primary-foreground">
        {loading && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
        Atualizar email
      </Button>
    </form>
  );
}

function PasswordForm() {
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pw.length < 6) {
      toast.error("A senha deve ter pelo menos 6 caracteres");
      return;
    }
    if (pw !== pw2) {
      toast.error("As senhas não coincidem");
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: pw });
      if (error) throw error;
      toast.success("Senha atualizada");
      setPw(""); setPw2("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao atualizar");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="new_pw">Nova senha</Label>
        <Input
          id="new_pw"
          type="password"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          minLength={6}
          maxLength={72}
          autoComplete="new-password"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="new_pw2">Confirmar senha</Label>
        <Input
          id="new_pw2"
          type="password"
          value={pw2}
          onChange={(e) => setPw2(e.target.value)}
          minLength={6}
          maxLength={72}
          autoComplete="new-password"
        />
      </div>
      <Button type="submit" disabled={loading} className="w-full bg-brand-gradient text-primary-foreground">
        {loading && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
        Alterar senha
      </Button>
    </form>
  );
}
