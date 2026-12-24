import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { createTicket, type TicketAttachment } from "@/lib/tickets.functions";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2, Paperclip, X, Mail, AlertCircle } from "lucide-react";
import { toast } from "sonner";

const MAX_ATTACH = 10;
const MAX_SIZE = 25 * 1024 * 1024;

export function NewTicketForm({
  currentUserId,
  onCreated,
}: {
  currentUserId: string;
  onCreated: (ticketId: string) => void;
}) {
  const create = useServerFn(createTicket);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);

  const bodyLen = body.trim().length;
  const canSubmit = subject.trim().length >= 3 && bodyLen >= 10;

  const mut = useMutation({
    mutationFn: async () => {
      let attachments: TicketAttachment[] = [];
      if (files.length) {
        setUploading(true);
        try {
          for (const f of files) {
            if (f.size > MAX_SIZE) throw new Error(`${f.name} excede 25MB`);
            const ext = f.name.split(".").pop() ?? "bin";
            const path = `${currentUserId}/new/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
            const { error } = await supabase.storage
              .from("ticket-attachments")
              .upload(path, f, { contentType: f.type || "application/octet-stream" });
            if (error) throw new Error(error.message);
            attachments.push({
              path,
              name: f.name,
              mime: f.type || "application/octet-stream",
              size: f.size,
            });
          }
        } finally {
          setUploading(false);
        }
      }
      const res = await create({
        data: { subject: subject.trim(), body: body.trim(), attachments },
      });
      return res;
    },
    onSuccess: (r) => {
      toast.success("Ticket criado");
      onCreated(r.id);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!canSubmit) {
          toast.error("Escreva pelo menos 10 caracteres na mensagem");
          return;
        }
        mut.mutate();
      }}
    >
      <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 flex gap-2 text-sm">
        <Mail className="w-4 h-4 text-primary shrink-0 mt-0.5" />
        <p className="text-muted-foreground">
          Toda vez que o suporte responder, você receberá um <strong className="text-foreground">email</strong>{" "}
          no endereço da sua conta. Verifique também a caixa de spam.
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="t-subject">Assunto</Label>
        <Input
          id="t-subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          maxLength={120}
          placeholder="Ex.: Minha key expirou incorretamente"
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="t-body">
          Mensagem <span className="text-muted-foreground text-xs">(mín. 10 caracteres)</span>
        </Label>
        <Textarea
          id="t-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={5}
          maxLength={5000}
          placeholder="Descreva com detalhes o que aconteceu…"
          required
        />
        <div className="flex justify-between text-xs">
          <span
            className={bodyLen < 10 ? "text-destructive flex items-center gap-1" : "text-muted-foreground"}
          >
            {bodyLen < 10 ? (
              <>
                <AlertCircle className="w-3 h-3" /> Faltam {10 - bodyLen} caracteres
              </>
            ) : (
              "✓ Comprimento ok"
            )}
          </span>
          <span className="text-muted-foreground">{bodyLen}/5000</span>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Anexos (opcional) — imagens, vídeos, PDFs</Label>
        <label className="flex items-center gap-2 rounded-lg border border-dashed border-border/60 px-3 py-3 cursor-pointer hover:bg-accent">
          <Paperclip className="w-4 h-4" />
          <span className="text-sm text-muted-foreground">
            Clique para adicionar arquivos (até 10 · 25MB cada)
          </span>
          <input
            type="file"
            multiple
            className="sr-only"
            accept="image/*,video/*,.pdf,.txt,.log,.zip"
            onChange={(e) => {
              const list = Array.from(e.target.files ?? []).slice(0, MAX_ATTACH);
              setFiles((prev) => [...prev, ...list].slice(0, MAX_ATTACH));
              e.target.value = "";
            }}
          />
        </label>
        {files.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {files.map((f, i) => (
              <span key={i} className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs">
                <Paperclip className="w-3 h-3" />
                <span className="truncate max-w-[160px]">{f.name}</span>
                <button
                  type="button"
                  onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                  className="hover:text-destructive"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <Button
        type="submit"
        disabled={!canSubmit || mut.isPending || uploading}
        className="w-full bg-brand-gradient text-primary-foreground shadow-glow"
      >
        {mut.isPending || uploading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
        Abrir ticket
      </Button>
    </form>
  );
}
