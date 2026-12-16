// @vitest-environment node
import { expect, test } from "vitest";

import { ConvertError } from "./errors";
import { htmlToMarkdown } from "./convert";

const article = (extra = "") => `<html><head><title>글 제목 | 사이트</title>${extra}</head>
<body><nav>메뉴 메뉴</nav><article><h1>글 제목</h1>
<p>${"본문 문장입니다. ".repeat(40)}</p>
<h2>소제목</h2><p>${"둘째 문단 내용입니다. ".repeat(40)}</p><ul><li>하나</li><li>둘</li></ul><p>${"마지막 문단입니다. ".repeat(40)}</p></article></body></html>`;

test("제목, 저자, Markdown을 돌려준다", async () => {
  const r = await htmlToMarkdown(
    article('<meta name="author" content="홍길동">'),
    "https://example.com/a"
  );
  expect(r.title).toContain("글 제목");
  expect(r.author).toBe("홍길동");
  expect(r.markdown).toContain("## 소제목");
  expect(r.markdown).toContain("본문 문장입니다.");
  expect(r.domain).toBe("example.com");
});

test("저자를 찾지 못하면 빈 문자열이다", async () => {
  const r = await htmlToMarkdown(article(), "https://example.com/a");
  expect(r.author).toBe("");
});

test("본문이 없는 페이지는 empty 오류다", async () => {
  await expect(
    htmlToMarkdown("<html><body><div id=root></div></body></html>", "https://example.com/")
  ).rejects.toMatchObject({ code: "empty" });
  await expect(htmlToMarkdown("", "https://example.com/")).rejects.toBeInstanceOf(ConvertError);
});
