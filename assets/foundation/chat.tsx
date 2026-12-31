import { ArrowUp, Square } from "lucide-react";
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";

import { Button } from "./button";
import { supabase } from "./supabase";
import { useTexts } from "./texts";

type Turn = { id: number; role: "user" | "assistant"; text: string };
/** The server refuses more than this. */
export const CHAT_LIMITS = { turns: 12, question: 1_000, answer: 4_000 };

/**
 * A chat about what the app already knows. The server checks who is asking, and the answer is explained from the app's
 * own facts (`getContext`), never made up: see "Ask the app" in recipes.md. The talk lives only while the page is open.
 */
export function AskPanel({
  endpoint,
  getContext,
  notice,
  suggestions = [],
}: {
  /** The server route that answers with streamed plain text. */
  endpoint: string;
  /** What the app knows right now, as short text. Nothing the question does not need, and never names. */
  getContext: () => string;
  /** Must say that an AI answers, that it can be wrong, and that the question leaves the app. */
  notice: ReactNode;
  suggestions?: readonly string[];
}) {
  const t = useTexts();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [state, setState] = useState<"ready" | "waiting" | "failed">("ready");
  const abort = useRef<AbortController | null>(null);
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => () => abort.current?.abort(), []);
  // Only the talk scrolls to its end, never the page around it.
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [turns, state]);

  async function ask(question: string) {
    const asked = question.trim().slice(0, CHAT_LIMITS.question);
    if (!asked || abort.current) return;
    const id = Date.now();
    const history: Turn[] = [...turns, { id, role: "user", text: asked }];
    setTurns(history);
    setText("");
    setState("waiting");
    const controller = new AbortController();
    abort.current = controller;
    try {
      const { data } = await supabase.auth.getSession();
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${data.session?.access_token ?? ""}`,
        },
        body: JSON.stringify({
          messages: history
            .slice(-CHAT_LIMITS.turns)
            .map((m) => ({ role: m.role, text: m.text.slice(0, CHAT_LIMITS.answer) })),
          context: getContext(),
        }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) throw new Error(String(res.status));
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let answer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        answer += decoder.decode(value, { stream: true });
        if (answer) setTurns([...history, { id: id + 1, role: "assistant", text: answer }]);
      }
      if (!answer) throw new Error("empty");
      setState("ready");
    } catch {
      setState(controller.signal.aborted ? "ready" : "failed");
    } finally {
      abort.current = null;
    }
  }

  const last = turns[turns.length - 1];
  return (
    <div className="fd-chat">
      <div className="fd-notice fd-tone-info">{notice}</div>
      <div ref={log} role="log" className="fd-chat-log">
        {turns.map((m) => (
          <p key={m.id} data-role={m.role}>
            {m.text}
          </p>
        ))}
        {state === "waiting" && last?.role === "user" && <p className="fd-muted">{t.chatThinking}</p>}
        {state === "failed" && (
          <p role="alert" className="fd-notice fd-tone-danger">
            {t.chatFailed}
          </p>
        )}
      </div>
      {turns.length === 0 && suggestions.length > 0 && (
        <div className="fd-actions">
          {suggestions.map((s) => (
            <Button key={s} variant="outline" onClick={() => void ask(s)}>
              {s}
            </Button>
          ))}
        </div>
      )}
      <form
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          void ask(text);
        }}
      >
        <input
          className="fd-input"
          aria-label={t.chatAsk}
          placeholder={t.chatAsk}
          maxLength={CHAT_LIMITS.question}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {state === "waiting" ? (
          <Button size="icon" aria-label={t.chatStop} onClick={() => abort.current?.abort()}>
            <Square />
          </Button>
        ) : (
          <Button size="icon" type="submit" aria-label={t.chatSend} disabled={!text.trim()}>
            <ArrowUp />
          </Button>
        )}
      </form>
    </div>
  );
}
