import { expect, test } from "vitest";

import { MAX_MARKDOWN_BYTES, parseSaveInput } from "./validate";

const valid = {
  url: "https://example.com/a",
  title: "제목",
  author: "홍길동",
  site: "Example",
  domain: "example.com",
  published: "2026-01-02",
  markdown: "본문",
};

test("올바른 결과는 그대로 저장 값이 된다", () => {
  expect(parseSaveInput(valid)).toEqual({ ok: true, value: valid });
});

test("선택 필드가 없으면 빈 문자열로 채운다", () => {
  const r = parseSaveInput({ url: valid.url, markdown: "본문" });
  expect(r).toEqual({
    ok: true,
    value: { url: valid.url, markdown: "본문", title: "", author: "", site: "", domain: "example.com", published: "" },
  });
});

test.each([
  ["객체가 아님", null],
  ["URL 없음", { ...valid, url: "" }],
  ["http(s)가 아닌 URL", { ...valid, url: "javascript:alert(1)" }],
  ["본문 없음", { ...valid, markdown: "  " }],
  ["문자열이 아닌 본문", { ...valid, markdown: 3 }],
])("거부한다: %s", (_name, input) => {
  expect(parseSaveInput(input)).toMatchObject({ ok: false });
});

test("본문이 5MB를 넘으면 too_large로 거부한다", () => {
  const big = "가".repeat(Math.ceil(MAX_MARKDOWN_BYTES / 3) + 1);
  expect(parseSaveInput({ ...valid, markdown: big })).toEqual({ ok: false, reason: "too_large" });
});
