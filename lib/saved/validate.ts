export const MAX_MARKDOWN_BYTES = 5 * 1024 * 1024;

export type SaveInput = {
  url: string;
  title: string;
  author: string;
  site: string;
  domain: string;
  published: string;
  markdown: string;
};

export type SaveInputError = "invalid" | "too_large";

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

// 클라이언트가 보낸 값을 그대로 믿지 않고, 저장 가능한 모양인지만 확인한다.
export function parseSaveInput(raw: unknown): { ok: true; value: SaveInput } | { ok: false; reason: SaveInputError } {
  if (!raw || typeof raw !== "object") return { ok: false, reason: "invalid" };
  const r = raw as Record<string, unknown>;

  let hostname: string;
  try {
    const u = new URL(text(r.url));
    if (u.protocol !== "http:" && u.protocol !== "https:") return { ok: false, reason: "invalid" };
    hostname = u.hostname;
  } catch {
    return { ok: false, reason: "invalid" };
  }

  if (typeof r.markdown !== "string" || !r.markdown.trim()) return { ok: false, reason: "invalid" };
  if (new TextEncoder().encode(r.markdown).length > MAX_MARKDOWN_BYTES) return { ok: false, reason: "too_large" };

  return {
    ok: true,
    value: {
      url: text(r.url),
      title: text(r.title),
      author: text(r.author),
      site: text(r.site),
      domain: text(r.domain) || hostname,
      published: text(r.published),
      markdown: r.markdown,
    },
  };
}
