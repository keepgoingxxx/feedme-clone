export const LLM_URL_LIMIT = 8000;

export const PROMPT_PRESETS = [
  { id: "summary", label: "요약해줘", text: "다음 글을 핵심만 요약해줘." },
  { id: "translate", label: "한국어로 번역해줘", text: "다음 글을 자연스러운 한국어로 번역해줘." },
  { id: "explain", label: "쉽게 설명해줘", text: "다음 글을 배경지식이 없는 사람도 이해하도록 쉽게 설명해줘." },
] as const;

export type LlmService = "chatgpt" | "claude";

const LLM_ENDPOINTS: Record<LlmService, { home: string; query: string }> = {
  chatgpt: { home: "https://chatgpt.com/", query: "https://chatgpt.com/?q=" },
  claude: { home: "https://claude.ai/new", query: "https://claude.ai/new?q=" },
};

export type LlmHandoff =
  | { mode: "url"; url: string }
  | { mode: "clipboard"; url: string };

/** 프롬프트와 Markdown을 "프롬프트, 빈 줄, Markdown" 순서로 합친다. */
export function buildPayload(prompt: string, markdown: string): string {
  const p = prompt.trim();
  return p ? `${p}\n\n${markdown}` : markdown;
}

export function buildLlmUrl(service: LlmService, text: string): LlmHandoff {
  const { home, query } = LLM_ENDPOINTS[service];
  const encoded = encodeURIComponent(text);
  return encoded.length > LLM_URL_LIMIT
    ? { mode: "clipboard", url: home }
    : { mode: "url", url: query + encoded };
}

export function buildFilename(title: string, domain: string): string {
  const base = title
    .replace(/[\\/:*?"<>|]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 80);
  return `${base || domain}.md`;
}

export function estimateReadingMinutes(markdown: string): number {
  const perMinute = /[가-힣]/.test(markdown) ? 500 : 1100;
  return Math.max(1, Math.round(markdown.length / perMinute));
}
