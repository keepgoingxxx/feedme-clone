export type NormalizeResult =
  | { ok: true; url: string }
  | { ok: false; reason: "empty" | "scheme" | "format" };

/** 입력란의 문자열을 변환할 수 있는 http(s) 주소로 정리한다. 브라우저와 서버가 함께 쓴다. */
export function normalizeUrl(raw: string): NormalizeResult {
  let value = raw.trim();
  if (!value) return { ok: false, reason: "empty" };

  // "localhost:3000"은 스킴처럼 보이므로 호스트:포트 형태는 스킴으로 보지 않는다.
  const hasScheme = /^[a-z][a-z0-9+.-]*:(?!\d+(\/|$))/i.test(value);
  if (hasScheme && !/^https?:\/\//i.test(value)) {
    return { ok: false, reason: "scheme" };
  }
  if (!/^https?:\/\//i.test(value)) value = `https://${value}`;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { ok: false, reason: "format" };
  }
  const host = url.hostname;
  const isIpLiteral = host.startsWith("[") || /^\d+(\.\d+){3}$/.test(host);
  if (host !== "localhost" && !isIpLiteral && !host.includes(".")) {
    return { ok: false, reason: "format" };
  }
  return { ok: true, url: url.href };
}
