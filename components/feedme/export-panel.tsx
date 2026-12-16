"use client";

import { CheckIcon, CopyIcon, DownloadIcon, PencilIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { copyText } from "@/lib/clipboard";
import {
  buildFilename,
  buildLlmUrl,
  buildPayload,
  estimateReadingMinutes,
  PROMPT_PRESETS,
  type LlmService,
} from "@/lib/convert/export";
import type { Article } from "@/lib/convert/types";

export type PromptChoice = string | "custom" | null;

const PRESSED =
  "aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary/90 dark:aria-pressed:bg-primary dark:aria-pressed:hover:bg-primary/90";

const SERVICES: { id: LlmService; name: string; glyph: string }[] = [
  { id: "chatgpt", name: "ChatGPT", glyph: "G" },
  { id: "claude", name: "Claude", glyph: "C" },
];

type Props = {
  article: Article;
  prompt: PromptChoice;
  custom: string;
  onPromptChange: (prompt: PromptChoice) => void;
  onCustomChange: (text: string) => void;
};

export function ExportPanel({ article, prompt, custom, onPromptChange, onCustomChange }: Props) {
  const [copied, setCopied] = useState(false);
  const customRef = useRef<HTMLTextAreaElement>(null);
  const { markdown } = article;

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);

  const promptText =
    prompt === "custom" ? custom.trim() : (PROMPT_PRESETS.find((p) => p.id === prompt)?.text ?? "");
  const payload = buildPayload(promptText, markdown);
  const viaClipboard = buildLlmUrl("chatgpt", payload).mode === "clipboard";
  const how = viaClipboard
    ? "글이 길어 클립보드에 복사한 뒤 새 대화를 엽니다."
    : "새 대화에 질문을 채워서 엽니다.";

  async function copyMarkdown() {
    if (await copyText(markdown)) {
      setCopied(true);
      toast.success("Markdown을 복사했습니다", { description: `${markdown.length.toLocaleString()}자` });
    } else {
      toast.error("복사하지 못했습니다", { description: "브라우저의 클립보드 권한을 확인해 주세요." });
    }
  }

  function download() {
    const name = buildFilename(article.title, article.domain);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([markdown], { type: "text/markdown;charset=utf-8" }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast.success("파일을 내려받았습니다", { description: name });
  }

  async function openInLlm(service: LlmService, name: string) {
    const handoff = buildLlmUrl(service, payload);
    // 팝업 차단을 피하려고 사용자 클릭 직후 동기적으로 먼저 연다.
    const copying = handoff.mode === "clipboard" ? copyText(payload) : null;
    window.open(handoff.url, "_blank", "noopener,noreferrer");
    if (handoff.mode === "url") {
      toast.success(`${name}를 새 탭에서 열었습니다`, { description: "질문이 입력창에 채워져 있습니다." });
    } else if (await copying) {
      toast.success("글이 길어 클립보드에 복사했습니다", {
        description: `새 ${name} 대화를 열었습니다. 입력창에 붙여 넣으세요 (⌘V / Ctrl+V).`,
      });
    } else {
      toast.error("클립보드에 복사하지 못했습니다", {
        description: "복사하기 버튼으로 Markdown을 복사한 뒤 새 대화에 붙여 넣으세요.",
      });
    }
  }

  return (
    <aside
      aria-label="내보내기"
      className="flex flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground min-[861px]:sticky min-[861px]:top-20 max-[860px]:order-first"
    >
      <section className="flex flex-col gap-2">
        <span className="text-xs font-medium text-muted-foreground">Markdown</span>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" size="sm" onClick={copyMarkdown}>
            {copied ? <CheckIcon /> : <CopyIcon />}
            {copied ? "복사됨" : "복사하기"}
          </Button>
          <Button variant="outline" size="sm" onClick={download}>
            <DownloadIcon />
            .md 받기
          </Button>
        </div>
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{markdown.length.toLocaleString()}자</span>
          <span>약 {estimateReadingMinutes(markdown)}분 분량</span>
        </div>
      </section>
      <Separator />
      <section className="flex flex-col gap-2">
        <span id="prompt-label" className="text-xs font-medium text-muted-foreground">
          LLM에 함께 보낼 프롬프트 · 선택
        </span>
        <ToggleGroup
          aria-labelledby="prompt-label"
          variant="outline"
          size="sm"
          spacing={1.5}
          className="flex-wrap"
          value={prompt ? [prompt] : []}
          onValueChange={(v) => {
            const next = v[0] ?? null;
            onPromptChange(next);
            if (next === "custom") setTimeout(() => customRef.current?.focus());
          }}
        >
          {PROMPT_PRESETS.map((p) => (
            <ToggleGroupItem key={p.id} value={p.id} className={PRESSED}>
              {p.label}
            </ToggleGroupItem>
          ))}
          <ToggleGroupItem value="custom" className={PRESSED}>
            <PencilIcon />
            직접 입력
          </ToggleGroupItem>
        </ToggleGroup>
        {prompt === "custom" && (
          <div>
            <Textarea
              ref={customRef}
              rows={2}
              aria-label="직접 입력 프롬프트"
              placeholder="예: 이 글의 핵심 주장 세 가지와 반론을 정리해줘"
              value={custom}
              onChange={(e) => onCustomChange(e.target.value)}
            />
            <p className="mt-1.5 text-[13px] text-muted-foreground">이번 한 번만 쓰고 저장하지 않습니다.</p>
          </div>
        )}
      </section>
      <section className="flex flex-col gap-2">
        {SERVICES.map((s) => (
          <Button key={s.id} onClick={() => openInLlm(s.id, s.name)}>
            <span className="grid size-[18px] place-items-center rounded-[5px] bg-primary-foreground text-[10px] font-bold text-primary">
              {s.glyph}
            </span>
            {s.name}로 열기
          </Button>
        ))}
        <p className="text-[13px] text-muted-foreground" data-testid="prompt-preview">
          {promptText ? (
            <>
              <b className="font-medium text-foreground">“{promptText}”</b> 뒤에 본문을 붙여 보냅니다. {how}
            </>
          ) : (
            <>
              {prompt === "custom" ? "프롬프트를 입력하지 않으면 본문만 보냅니다." : "프롬프트 없이 본문만 보냅니다."} {how}
            </>
          )}
        </p>
      </section>
    </aside>
  );
}
