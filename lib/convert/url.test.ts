import { expect, test } from "vitest";

import { normalizeUrl } from "./url";

test("스킴 없는 주소에는 https://를 붙인다", () => {
  expect(normalizeUrl("example.com/a")).toEqual({
    ok: true,
    url: "https://example.com/a",
  });
});

test("http와 https 주소는 그대로 통과하고 앞뒤 공백은 지운다", () => {
  expect(normalizeUrl("  http://example.com/a?b=1 ")).toEqual({
    ok: true,
    url: "http://example.com/a?b=1",
  });
});

test.each(["", "   "])("빈 입력(%j)은 입력을 요청한다", (raw) => {
  expect(normalizeUrl(raw)).toEqual({ ok: false, reason: "empty" });
});

test.each(["ftp://example.com/a", "file:///etc/passwd", "javascript:alert(1)"])(
  "http/https가 아닌 스킴(%s)은 거부한다",
  (raw) => {
    expect(normalizeUrl(raw)).toEqual({ ok: false, reason: "scheme" });
  }
);

test.each(["http://", "https://exa mple.com", "not a url", "https://nodot"])(
  "형식이 잘못된 주소(%s)는 거부한다",
  (raw) => {
    expect(normalizeUrl(raw)).toEqual({ ok: false, reason: "format" });
  }
);

test("localhost는 형식 검사를 통과시켜 서버가 차단 사유를 알려 주게 한다", () => {
  expect(normalizeUrl("localhost:3000")).toEqual({
    ok: true,
    url: "https://localhost:3000/",
  });
});
