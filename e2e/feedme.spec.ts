import { expect, test, type Page } from "@playwright/test";

const longSection = (n: number) =>
  `## 섹션 ${n}\n\n${"긴 본문 문장입니다. ".repeat(60)}\n`;
const markdown = [
  "## 시작",
  "",
  "본문 [링크](https://example.com)와 각주[^1].",
  "",
  "```\n" + "const veryLongLine = '" + "x".repeat(300) + "';\n```",
  "",
  "| 열 A | 열 B | 열 C |\n|---|---|---|\n| " + "가".repeat(120) + " | b | c |",
  "",
  ...Array.from({ length: 12 }, (_, i) => longSection(i + 1)),
  "[^1]: 각주 내용",
].join("\n");

const article = {
  url: "https://example.com/post",
  title: "테스트 글 제목",
  author: "홍길동",
  domain: "example.com",
  site: "Example",
  published: "",
  markdown,
};

async function mockConvert(page: Page, body: unknown = article, status = 200) {
  await page.route("**/api/convert", (route) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) })
  );
}

async function convert(page: Page, url = "example.com/post") {
  await page.goto("/");
  await page.getByLabel("웹 페이지 URL").fill(url);
  await page.getByRole("button", { name: "변환", exact: true }).click();
}

test("변환하면 소개가 접히고 결과 헤더와 렌더링된 Markdown이 보인다", async ({ page }) => {
  await mockConvert(page);
  await convert(page);

  await expect(page.getByRole("heading", { level: 2, name: "테스트 글 제목" })).toBeVisible();
  await expect(page.getByTestId("author")).toHaveText("홍길동");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "링크", exact: true })).toBeVisible();
  await expect(page.getByRole("table")).toBeVisible();
});

test("서버 오류 코드마다 구분되는 문구를 보여 주고 지우기로 처음 화면에 돌아간다", async ({ page }) => {
  await mockConvert(page, { error: { code: "http", status: 404 } }, 502);
  await convert(page);
  await expect(page.locator("[data-slot=alert]")).toContainText("페이지가 오류를 돌려줬습니다 (404)");

  await page.getByRole("button", { name: "지우기" }).click();
  await expect(page.getByLabel("웹 페이지 URL")).toHaveValue("");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("다크모드 선택은 새로 고침 뒤에도 유지된다", async ({ page }) => {
  await page.goto("/");
  const html = page.locator("html");
  await expect(html).not.toHaveClass(/dark/);
  await page.getByRole("button", { name: "다크 모드로 전환" }).click();
  await expect(html).toHaveClass(/dark/);
  await page.reload();
  await expect(html).toHaveClass(/dark/);
  await expect(page.getByRole("button", { name: "라이트 모드로 전환" })).toBeVisible();
});

test("OS 다크 설정을 처음 방문 때 따른다", async ({ browser }) => {
  const context = await browser.newContext({ colorScheme: "dark" });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/dark/);
  await context.close();
});

test("넓은 화면에서 끝까지 스크롤해도 내보내기 버튼이 화면 안에 남는다", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await mockConvert(page);
  await convert(page);
  await page.getByRole("heading", { level: 2, name: "테스트 글 제목" }).waitFor();

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  for (const name of ["복사하기", /ChatGPT로 열기/, /Claude로 열기/]) {
    await expect(page.getByRole("button", { name })).toBeInViewport({ ratio: 1 });
  }
});

test("390px 폭에서 페이지 가로 스크롤이 없고 코드 블록과 표만 자기 영역에서 스크롤된다", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockConvert(page);
  await convert(page);
  await page.getByRole("heading", { level: 2, name: "테스트 글 제목" }).waitFor();

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);

  const pre = page.locator("pre").first();
  expect(await pre.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  const tableBox = page.locator("table").first().locator("xpath=..");
  expect(await tableBox.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);

  // 좁은 화면 순서: 헤더, 내보내기 패널, 본문
  const y = async (loc: ReturnType<Page["locator"]>) => (await loc.boundingBox())!.y;
  const title = await y(page.getByRole("heading", { level: 2, name: "테스트 글 제목" }));
  const panel = await y(page.getByRole("complementary", { name: "내보내기" }));
  const body = await y(page.getByRole("heading", { level: 2, name: "시작" }));
  expect(title).toBeLessThan(panel);
  expect(panel).toBeLessThan(body);
  await expect(page.getByRole("button", { name: /Claude로 열기/ })).toBeVisible();
});

test("긴 글을 ChatGPT로 넘기면 클립보드에 복사하고 안내한다", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await mockConvert(page);
  await page.addInitScript(() => {
    window.open = () => null;
  });
  await convert(page);
  await page.getByRole("button", { name: "요약해줘" }).click();
  await page.getByRole("button", { name: /ChatGPT로 열기/ }).click();

  await expect(page.getByText("글이 길어 클립보드에 복사했습니다")).toBeVisible();
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  expect(clip).toBe(`다음 글을 핵심만 요약해줘.\n\n${markdown}`);
});
