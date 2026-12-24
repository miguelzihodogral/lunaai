import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Bug, Lightbulb, MessageSquarePlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { supabase } from "@/integrations/supabase/client";
import { submitFeedback } from "@/lib/feedback.functions";

export function FeedbackWidget() {
  const submit = useServerFn(submitFeedback);
  const [authed, setAuthed] = useState(false);
  const [kind, setKind] = useState<"bug" | "suggestion">("suggestion");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setAuthed(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setAuthed(!!s));
    return () => sub.subscription.unsubscribe();
  }, []);

  if (!authed) return null;

  async function send() {
    if (message.trim().length < 3) {
      toast.error("Escreva pelo menos 3 caracteres");
      return;
    }
    setBusy(true);
    try {
      await submit({
        data: {
          kind,
          message: message.trim(),
          page: typeof window !== "undefined" ? window.location.pathname : undefined,
        },
      });
      toast.success("Obrigado pelo feedback!");
      setMessage("");
      setOpen(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha ao enviar");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          size="sm"
          variant="ghost"
          className="gap-1.5 min-h-10"
          aria-label="Enviar feedback"
        >
          <MessageSquarePlus className="w-4 h-4" />
          <span className="hidden md:inline">Feedback</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[92vw] max-w-sm p-4 space-y-3">
        <div>
          <h3 className="font-semibold text-sm">Reporte um bug ou sugestão</h3>
          <p className="text-xs text-muted-foreground">
            Sua mensagem chega direto ao admin.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setKind("bug")}
            className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm transition ${
              kind === "bug"
                ? "border-primary bg-primary/10 text-primary"
                : "border-border hover:bg-accent"
            }`}
          >
            <Bug className="w-4 h-4" /> Bug
          </button>
          <button
            type="button"
            onClick={() => setKind("suggestion")}
            className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm transition ${
              kind === "suggestion"
                ? "border-primary bg-primary/10 text-primary"
                : "border-border hover:bg-accent"
            }`}
          >
            <Lightbulb className="w-4 h-4" /> Sugestão
          </button>
        </div>
        <Textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={
            kind === "bug"
              ? "Descreva o que aconteceu, o que você esperava e onde…"
              : "Conte sua ideia para melhorar o site…"
          }
          rows={5}
          maxLength={4000}
          className="text-sm"
        />
        <div className="flex justify-end">
          <Button size="sm" onClick={send} disabled={busy} className="min-h-10">
            {busy && <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />}
            Enviar
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
