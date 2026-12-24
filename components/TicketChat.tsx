import { useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import {
  getTicket,
  sendTicketMessage,
  closeTicket,
  signAttachmentUrl,
  type TicketAttachment,
} from "@/lib/tickets.functions";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Paperclip, Send, ShieldCheck, X, Lock, ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { formatBrasiliaPrecise } from "@/lib/brasilia";

const MAX_ATTACH = 10;
const MAX_SIZE = 25 * 1024 * 1024; // 25MB

export function TicketChat({
  ticketId,
  isAdmin,
  currentUserId,
}: {
  ticketId: string;
  isAdmin: boolean;
  currentUserId: string;
}) {
  const qc = useQueryClient();
  const get = useServerFn(getTicket);
  const send = useServerFn(sendTicketMessage);
  const close = useServerFn(closeTicket);

  const q = useQuery({
    queryKey: ["ticket", ticketId],
    queryFn: () => get({ data: { id: ticketId } }),
    refetchOnWindowFocus: false,
  });

  // Realtime updates.
  useEffect(() => {
    const ch = supabase
      .channel(`ticket-${ticketId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "ticket_messages", filter: `ticket_id=eq.${ticketId}` },
        () => qc.invalidateQueries({ queryKey: ["ticket", ticketId] }),
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "tickets", filter: `id=eq.${ticketId}` },
        () => qc.invalidateQueries({ queryKey: ["ticket", ticketId] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [ticketId, qc]);

  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [q.data?.messages.length]);

  const [body, setBody] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);

  const sendMut = useMutation({
    mutationFn: async () => {
      const trimmed = body.trim();
      if (!trimmed) return;
      let attachments: TicketAttachment[] = [];
      if (files.length) {
        setUploading(true);
        try {
          for (const f of files) {
            if (f.size > MAX_SIZE) throw new Error(`${f.name} excede 25MB`);
            const ext = f.name.split(".").pop() ?? "bin";
            const path = `${currentUserId}/${ticketId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
            const { error } = await supabase.storage
              .from("ticket-attachments")
              .upload(path, f, { contentType: f.type || "application/octet-stream" });
            if (error) throw new Error(error.message);
            attachments.push({ path, name: f.name, mime: f.type || "application/octet-stream", size: f.size });
          }
        } finally {
          setUploading(false);
        }
      }
      await send({ data: { ticket_id: ticketId, body: trimmed, attachments } });
    },
    onSuccess: () => {
      setBody("");
      setFiles([]);
      qc.invalidateQueries({ queryKey: ["ticket", ticketId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const closeMut = useMutation({
    mutationFn: async () => close({ data: { id: ticketId } }),
    onSuccess: () => {
      toast.success("Ticket fechado");
      qc.invalidateQueries({ queryKey: ["ticket", ticketId] });
      qc.invalidateQueries({ queryKey: ["tickets"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (q.isLoading) {
    return (
      <div className="flex items-center justify-center p-10">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }
  if (q.error) return <p className="text-destructive text-sm">{(q.error as Error).message}</p>;
  if (!q.data) return null;

  const { ticket, messages } = q.data;
  const closed = ticket.status === "closed";

  return (
    <div className="flex flex-col h-full min-h-[520px]">
      <div className="flex items-start justify-between gap-3 border-b border-border/60 px-4 py-3">
        <div className="min-w-0">
          <h3 className="font-semibold truncate">{ticket.subject}</h3>
          <p className="text-xs text-muted-foreground">
            Aberto em {formatBrasiliaPrecise(ticket.created_at)}
            {closed && ticket.closed_at ? ` · Fechado em ${formatBrasiliaPrecise(ticket.closed_at)}` : ""}
          </p>
        </div>
        {isAdmin && !closed && (
          <Button size="sm" variant="outline" onClick={() => closeMut.mutate()} disabled={closeMut.isPending}>
            {closeMut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4 mr-1.5" />}
            Fechar ticket
          </Button>
        )}
        {closed && (
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
            <Lock className="w-3 h-3" /> Fechado
          </span>
        )}
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((m) => (
          <MessageBubble
            key={m.id}
            body={m.body}
            attachments={(m.attachments ?? []) as TicketAttachment[]}
            isAdmin={m.is_admin}
            self={m.sender_id === currentUserId}
            createdAt={m.created_at}
          />
        ))}
        {!messages.length && (
          <p className="text-center text-sm text-muted-foreground py-10">Sem mensagens ainda.</p>
        )}
      </div>

      {closed ? (
        <div className="border-t border-border/60 p-4 text-center text-sm text-muted-foreground">
          Este ticket foi fechado. Abra um novo se precisar de mais ajuda.
        </div>
      ) : (
        <div className="border-t border-border/60 p-3 space-y-2">
          {files.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {files.map((f, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs"
                >
                  <Paperclip className="w-3 h-3" />
                  <span className="truncate max-w-[160px]">{f.name}</span>
                  <button
                    onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                    aria-label="Remover"
                    className="hover:text-destructive"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
          <div className="flex items-end gap-2">
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Escreva uma mensagem…"
              className="min-h-[44px] max-h-40 resize-none"
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) sendMut.mutate();
              }}
            />
            <label
              className="grid place-items-center h-11 w-11 rounded-md border border-border/60 cursor-pointer hover:bg-accent shrink-0"
              aria-label="Anexar arquivos"
            >
              <Paperclip className="w-4 h-4" />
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
            <Button
              className="h-11 shrink-0 bg-brand-gradient text-primary-foreground"
              onClick={() => sendMut.mutate()}
              disabled={sendMut.isPending || uploading || !body.trim()}
            >
              {sendMut.isPending || uploading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function MessageBubble({
  body,
  attachments,
  isAdmin,
  self,
  createdAt,
}: {
  body: string;
  attachments: TicketAttachment[];
  isAdmin: boolean;
  self: boolean;
  createdAt: string;
}) {
  const align = self ? "items-end" : "items-start";
  const bubble = self
    ? "bg-brand-gradient text-primary-foreground"
    : isAdmin
      ? "bg-primary/10 border border-primary/20"
      : "bg-muted";

  return (
    <div className={`flex flex-col ${align}`}>
      <div className={`rounded-2xl px-3.5 py-2 max-w-[85%] sm:max-w-[70%] ${bubble}`}>
        {isAdmin && !self && (
          <div className="mb-1 inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
            <ShieldCheck className="w-3 h-3" /> Suporte
          </div>
        )}
        <p className="whitespace-pre-wrap break-words text-sm">{body}</p>
        {attachments.length > 0 && (
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {attachments.map((a) => (
              <Attachment key={a.path} att={a} />
            ))}
          </div>
        )}
      </div>
      <span className="mt-1 text-[10px] text-muted-foreground">{formatBrasiliaPrecise(createdAt)}</span>
    </div>
  );
}

function Attachment({ att }: { att: TicketAttachment }) {
  const sign = useServerFn(signAttachmentUrl);
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    sign({ data: { path: att.path } }).then((r) => setUrl(r.url)).catch(() => {});
  }, [att.path]);
  const isImage = att.mime.startsWith("image/");
  const isVideo = att.mime.startsWith("video/");
  if (!url) {
    return (
      <div className="grid place-items-center h-24 rounded-md bg-background/40">
        <Loader2 className="w-4 h-4 animate-spin opacity-60" />
      </div>
    );
  }
  if (isImage) {
    return (
      <a href={url} target="_blank" rel="noreferrer" className="block">
        <img src={url} alt={att.name} loading="lazy" decoding="async" className="rounded-md h-24 w-full object-cover" />
      </a>
    );
  }
  if (isVideo) {
    return <video src={url} controls className="rounded-md h-24 w-full object-cover bg-black" />;
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="flex items-center gap-1.5 rounded-md bg-background/40 px-2 py-1 text-xs hover:underline"
    >
      <ImageIcon className="w-3 h-3" />
      <span className="truncate">{att.name}</span>
    </a>
  );
}
