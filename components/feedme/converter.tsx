"use client";

import { useRef, useState } from "react";

import { SaveButton } from "@/components/saved/save-button";
import { Badge } from "@/components/ui/badge";
import type { ConvertErrorCode } from "@/lib/convert/errors";
import { invalidMessage } from "@/lib/convert/messages";
import type { Article } from "@/lib/convert/types";
import { normalizeUrl } from "@/lib/convert/url";
import { cn } from "@/lib/utils";

import { EmptyState } from "./empty-state";
import { ErrorAlert } from "./error-alert";
import type { PromptChoice } from "./export-panel";
import { LoadingSkeleton } from "./loading-skeleton";
import { ResultView } from "./result-view";
import { UrlComposer } from "./url-composer";

type Phase =
  | { name: "idle" }
  | { name: "loading" }
  | { name: "error"; code: ConvertErrorCode; status?: number }
  | { name: "result"; article: Article };

export function Converter({ signedIn = false }: { signedIn?: boolean }) {
  const [url, setUrl] = useState("");
  const [invalid, setInvalid] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>({ name: "idle" });
  const [prompt, setPrompt] = useState<PromptChoice>(null);
  const [custom, setCustom] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const requestId = useRef(0);
  const busyRef = useRef(false);

  const busy = phase.name === "loading";
  const compact = phase.name !== "idle";

  function resetOutput() {
    setPrompt(null);
    setCustom("");
  }

  async function convert(raw: string) {
    if (busyRef.current) return;
    const normalized = normalizeUrl(raw);
    if (!normalized.ok) {
      requestId.current++;
      setInvalid(invalidMessage(normalized.reason));
      setPhase({ name: "idle" });
      resetOutput();
      inputRef.current?.focus();
      return;
    }
    const id = ++requestId.current;
    busyRef.current = true;
    setInvalid(null);
    setUrl(/^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`);
    resetOutput();
    setPhase({ name: "loading" });

    let next: Phase;
    try {
      const res = await fetch("/api/convert", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: normalized.url }),
      });
      const data = await res.json();
      next = res.ok
        ? { name: "result", article: data as Article }
        : { name: "error", code: data?.error?.code ?? "network", status: data?.error?.status };
    } catch {
      next = { name: "error", code: "network" };
    }
    if (id !== requestId.current) return; // 지우기로 취소된 요청
    busyRef.current = false;
    setPhase(next);
  }

  function clear() {
    requestId.current++;
    busyRef.current = false;
    setUrl("");
    setInvalid(null);
    setPhase({ name: "idle" });
    resetOutput();
    inputRef.current?.focus();
  }

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16">
      <section
        className={cn(
          "flex flex-col items-center gap-3.5 text-center transition-[padding] duration-300",
          compact ? "py-5" : "pt-14 pb-7 max-sm:pt-7 max-sm:pb-5"
        )}
      >
        {!compact && (
          <div className="flex flex-col items-center gap-3.5">
            <Badge variant="secondary" className="h-6.5 gap-1.5 px-2.5">
              <span className="size-1.5 rounded-full bg-foreground opacity-70" />
              광고·메뉴 없이 본문만
            </Badge>
            <h1 className="max-w-[680px] text-[clamp(27px,4.4vw,44px)] leading-[1.12] font-semibold tracking-tighter text-balance">
              웹 페이지를 Markdown으로,
              <br />
              LLM에 바로
            </h1>
            <p className="max-w-[520px] text-base text-muted-foreground break-keep">
              URL을 붙여 넣으면 읽을 만한 본문만 Markdown으로 정리해서 ChatGPT나 Claude로 넘겨 드립니다.
            </p>
          </div>
        )}
        <UrlComposer
          value={url}
          onChange={(v) => {
            setUrl(v);
            if (invalid) setInvalid(null);
          }}
          onSubmit={() => convert(url)}
          onClear={clear}
          busy={busy}
          error={invalid}
          showClear={!!url || phase.name !== "idle"}
          inputRef={inputRef}
        />
      </section>

      <div aria-live="polite">
        {phase.name === "idle" && (
          <EmptyState
            onExample={(u) => {
              setUrl(u);
              convert(u);
            }}
          />
        )}
        {phase.name === "loading" && <LoadingSkeleton />}
        {phase.name === "error" && (
          <ErrorAlert code={phase.code} status={phase.status} onRetry={() => convert(url)} />
        )}
        {phase.name === "result" && (
          <ResultView
            article={phase.article}
            actions={<SaveButton article={phase.article} signedIn={signedIn} />}
            prompt={prompt}
            custom={custom}
            onPromptChange={(p) => {
              setPrompt(p);
              if (p !== "custom") setCustom("");
            }}
            onCustomChange={setCustom}
          />
        )}
      </div>
    </main>
  );
}
