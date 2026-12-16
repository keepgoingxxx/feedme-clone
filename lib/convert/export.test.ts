import { expect, test } from "vitest";

import {
  buildFilename,
  buildLlmUrl,
  buildPayload,
  estimateReadingMinutes,
  LLM_URL_LIMIT,
  PROMPT_PRESETS,
} from "./export";

const md = "# 제목\n\n본문";

test("프롬프트가 있으면 지시문, 빈 줄, Markdown 순서로 합친다", () => {
  const preset = PROMPT_PRESETS[0];
  expect(buildPayload(preset.text, md)).toBe(`${preset.text}\n\n${md}`);
});

test("프롬프트가 없거나 공백뿐이면 Markdown만 넘긴다", () => {
  expect(buildPayload("", md)).toBe(md);
  expect(buildPayload("   \n", md)).toBe(md);
});

test("직접 입력한 프롬프트는 앞뒤 공백을 지우고 붙인다", () => {
  expect(buildPayload("  핵심만 알려줘  ", md)).toBe(`핵심만 알려줘\n\n${md}`);
});

test("프리셋은 요약, 번역, 쉽게 설명 세 가지다", () => {
  expect(PROMPT_PRESETS.map((p) => p.label)).toEqual([
    "요약해줘",
    "한국어로 번역해줘",
    "쉽게 설명해줘",
  ]);
});

test("짧은 글은 ChatGPT와 Claude의 ?q= 주소로 넘긴다", () => {
  const text = "a b\n한글&=?";
  expect(buildLlmUrl("chatgpt", text)).toEqual({
    mode: "url",
    url: `https://chatgpt.com/?q=${encodeURIComponent(text)}`,
  });
  expect(buildLlmUrl("claude", text)).toEqual({
    mode: "url",
    url: `https://claude.ai/new?q=${encodeURIComponent(text)}`,
  });
});

test("인코딩한 길이가 한도를 넘으면 클립보드 방식으로 새 대화만 연다", () => {
  const long = "가".repeat(LLM_URL_LIMIT);
  expect(buildLlmUrl("chatgpt", long)).toEqual({
    mode: "clipboard",
    url: "https://chatgpt.com/",
  });
  expect(buildLlmUrl("claude", long)).toEqual({
    mode: "clipboard",
    url: "https://claude.ai/new",
  });
});

test("한도 경계: 인코딩 길이가 정확히 한도면 URL 방식이다", () => {
  expect(buildLlmUrl("claude", "a".repeat(LLM_URL_LIMIT)).mode).toBe("url");
  expect(buildLlmUrl("claude", "a".repeat(LLM_URL_LIMIT + 1)).mode).toBe("clipboard");
});

test("파일명은 제목에서 만들고 금지 문자를 지운다", () => {
  expect(buildFilename('Why: I "still" write/HTML?', "x.com")).toBe(
    "Why-I-still-writeHTML.md"
  );
});

test("제목이 없으면 도메인 이름을 쓴다", () => {
  expect(buildFilename("", "lindenpress.net")).toBe("lindenpress.net.md");
  expect(buildFilename("  ", "lindenpress.net")).toBe("lindenpress.net.md");
});

test("읽는 시간은 한국어 분당 500자, 영어 분당 1,100자 기준이고 최소 1분이다", () => {
  expect(estimateReadingMinutes("가".repeat(2500))).toBe(5);
  expect(estimateReadingMinutes("a".repeat(5500))).toBe(5);
  expect(estimateReadingMinutes("짧음")).toBe(1);
});
