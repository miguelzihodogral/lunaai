import { createParser } from "eventsource-parser";
import { supabase } from "@/integrations/supabase/client";


type ImageEventPayload =
  | { type: "image_generation.partial_image"; b64_json: string; partial_image_index: number }
  | { type: "image_generation.completed"; b64_json: string }
  | { type: "error"; error: { message: string } };

export async function streamImage(
  endpoint: string,
  prompt: string,
  onFrame: (dataUrl: string, isFinal: boolean) => void,
): Promise<void> {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) throw new Error("Você precisa estar autenticado.");

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ prompt }),
  });
  if (!res.ok || !res.body) {
    throw new Error(`Image generation failed: ${res.status}`);
  }

  let sawCompleted = false;
  let sawAnyFrame = false;
  let lastDataUrl: string | null = null;
  let streamError: string | undefined;
  const parser = createParser({
    onEvent(event) {
      let payload: ImageEventPayload | undefined;
      try {
        payload = JSON.parse(event.data) as ImageEventPayload;
      } catch {
        /* noop */
      }
      if (event.event === "error" || payload?.type === "error") {
        streamError =
          (payload as { error?: { message?: string } })?.error?.message ??
          "Image generation failed";
        return;
      }
      if (
        event.event !== "image_generation.partial_image" &&
        event.event !== "image_generation.completed"
      )
        return;
      if (!payload) return;
      const isFinal = event.event === "image_generation.completed";
      const dataUrl = `data:image/png;base64,${(payload as { b64_json: string }).b64_json}`;
      lastDataUrl = dataUrl;
      sawAnyFrame = true;
      onFrame(dataUrl, isFinal);
      if (isFinal) sawCompleted = true;
    },
  });

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      parser.feed(value);
    }
  } finally {
    reader.cancel().catch(() => {});
  }
  if (streamError) throw new Error(streamError);
  // Some models (e.g. gemini-2.5-flash-image) may end the stream on the
  // final partial without emitting an explicit `completed` event. Treat
  // the last frame we saw as final so the UI clears its loading state.
  if (!sawCompleted) {
    if (sawAnyFrame && lastDataUrl) {
      onFrame(lastDataUrl, true);
    } else {
      throw new Error("Nenhum frame recebido do gerador");
    }
  }
}
