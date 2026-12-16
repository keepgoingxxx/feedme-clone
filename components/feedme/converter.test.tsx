import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { Converter } from "./converter";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/app/saved/actions", () => ({ saveArticle: vi.fn(), isArticleSaved: vi.fn().mockResolvedValue(false) }));
vi.mock("next-themes", () => ({ useTheme: () => ({ theme: "light", setTheme: vi.fn() }) }));

const article = {
  url: "https://example.com/a",
  title: "테스트 글",
  author: "홍길동",
  domain: "example.com",
  site: "Example",
  published: "",
  markdown: "## 소제목\n\n본문입니다.",
};

let fetchMock: ReturnType<typeof vi.fn>;
let openMock: ReturnType<typeof vi.fn>;
let writeText: ReturnType<typeof vi.fn>;

function respond(body: unknown, ok = true) {
  fetchMock.mockResolvedValueOnce({ ok, json: async () => body });
}

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  openMock = vi.fn();
  vi.stubGlobal("open", openMock);
  writeText = vi.fn().mockResolvedValue(undefined);
});
afterEach(() => vi.unstubAllGlobals());

// userEvent.setup()이 navigator.clipboard를 자체 구현으로 바꾸므로 그 뒤에 mock을 건다.
function setup() {
  const user = userEvent.setup();
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  return user;
}

async function convertWith(user: ReturnType<typeof userEvent.setup>, input = "example.com/a") {
  await user.type(screen.getByLabelText("웹 페이지 URL"), input);
  await user.click(screen.getByRole("button", { name: /^변환/ }));
}

test("변환하면 제목, 저자, 렌더링된 Markdown을 보여 준다 (기준 1)", async () => {
  const user = setup();
  respond(article);
  render(<Converter />);
  await convertWith(user);

  expect(await screen.findByRole("heading", { level: 2, name: "테스트 글" })).toBeInTheDocument();
  expect(screen.getByTestId("author")).toHaveTextContent("홍길동");
  expect(screen.getByRole("heading", { level: 2, name: "소제목" })).toBeInTheDocument();
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ url: "https://example.com/a" });
});

test("저자가 없으면 저자 자리를 비운다 (기준 2)", async () => {
  const user = setup();
  respond({ ...article, author: "" });
  render(<Converter />);
  await convertWith(user);

  await screen.findByText("테스트 글");
  expect(screen.queryByTestId("author")).not.toBeInTheDocument();
  expect(document.body).not.toHaveTextContent("undefined");
});

test("지우기는 입력, 결과, 오류, 프롬프트 선택을 모두 되돌린다 (기준 3)", async () => {
  const user = setup();
  respond(article);
  render(<Converter />);
  await convertWith(user);
  await user.click(await screen.findByRole("button", { name: "요약해줘" }));
  expect(screen.getByRole("button", { name: "요약해줘" })).toHaveAttribute("aria-pressed", "true");

  await user.click(screen.getByRole("button", { name: "지우기" }));

  expect(screen.getByLabelText("웹 페이지 URL")).toHaveValue("");
  expect(screen.queryByText("테스트 글")).not.toBeInTheDocument();
  expect(screen.getByText("예시로 해 보기")).toBeInTheDocument();

  respond(article);
  await convertWith(user);
  expect(await screen.findByRole("button", { name: "요약해줘" })).toHaveAttribute("aria-pressed", "false");
});

test("지우기는 오류 상태도 되돌린다 (기준 3, 8)", async () => {
  const user = setup();
  render(<Converter />);
  await user.type(screen.getByLabelText("웹 페이지 URL"), "ftp://x.com");
  await user.click(screen.getByRole("button", { name: /^변환/ }));
  expect(screen.getByRole("alert")).toHaveTextContent("http:// 또는 https://");
  await user.click(screen.getByRole("button", { name: "지우기" }));
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("잘못된 입력은 서버를 부르지 않고 입력란 근처에 이유를 보여 준다 (기준 8)", async () => {
  const user = setup();
  render(<Converter />);
  await user.click(screen.getByRole("button", { name: /^변환/ }));
  expect(screen.getByRole("alert")).toHaveTextContent("URL을 입력해 주세요.");
  await user.type(screen.getByLabelText("웹 페이지 URL"), "not a url");
  await user.click(screen.getByRole("button", { name: /^변환/ }));
  expect(screen.getByRole("alert")).toHaveTextContent("올바른 URL 형식이 아닙니다.");
  expect(fetchMock).not.toHaveBeenCalled();
});

test.each([
  ["network", undefined, "페이지에 접속하지 못했습니다"],
  ["http", 404, "페이지가 오류를 돌려줬습니다 (404)"],
  ["notHtml", undefined, "웹 페이지가 아닙니다"],
  ["empty", undefined, "본문을 찾지 못했습니다"],
  ["blocked", undefined, "이 주소는 변환할 수 없습니다"],
])("서버 오류 %s 는 구분되는 문구를 보여 주고 이전 결과를 지운다 (기준 8)", async (code, status, title) => {
  const user = setup();
  respond(article);
  render(<Converter />);
  await convertWith(user);
  await screen.findByText("테스트 글");

  respond({ error: { code, status } }, false);
  await user.click(screen.getByRole("button", { name: /^변환/ }));

  expect(await screen.findByText(title)).toBeInTheDocument();
  expect(screen.queryByText("테스트 글")).not.toBeInTheDocument();
});

test("fetch 자체가 실패하면 접속 실패 오류를 보여 준다 (기준 8)", async () => {
  const user = setup();
  fetchMock.mockRejectedValueOnce(new Error("offline"));
  render(<Converter />);
  await convertWith(user);
  expect(await screen.findByText("페이지에 접속하지 못했습니다")).toBeInTheDocument();
});

test("변환 중에는 중복 실행이 막힌다", async () => {
  const user = setup();
  let finish: (v: unknown) => void = () => {};
  fetchMock.mockReturnValueOnce(new Promise((r) => (finish = r)));
  render(<Converter />);
  await convertWith(user);

  const button = screen.getByRole("button", { name: /변환 중/ });
  expect(button).toBeDisabled();
  fireEvent.submit(screen.getByLabelText("웹 페이지 URL").closest("form")!);
  expect(fetchMock).toHaveBeenCalledTimes(1);

  await act(async () => finish({ ok: true, json: async () => article }));
  await screen.findByText("테스트 글");
});

test("변환 중 지우기를 누르면 늦게 온 응답을 무시한다", async () => {
  const user = setup();
  let finish: (v: unknown) => void = () => {};
  fetchMock.mockReturnValueOnce(new Promise((r) => (finish = r)));
  render(<Converter />);
  await convertWith(user);
  await user.click(screen.getByRole("button", { name: "지우기" }));
  await act(async () => finish({ ok: true, json: async () => article }));
  expect(screen.queryByText("테스트 글")).not.toBeInTheDocument();
  expect(screen.getByText("예시로 해 보기")).toBeInTheDocument();
});

test("프리셋을 고르고 ChatGPT로 열면 '프리셋 + 빈 줄 + Markdown'을 ?q=로 넘긴다 (기준 5)", async () => {
  const user = setup();
  respond(article);
  render(<Converter />);
  await convertWith(user);
  await user.click(await screen.findByRole("button", { name: "요약해줘" }));
  await user.click(screen.getByRole("button", { name: /ChatGPT로 열기/ }));

  const text = `다음 글을 핵심만 요약해줘.\n\n${article.markdown}`;
  expect(openMock).toHaveBeenCalledWith(
    `https://chatgpt.com/?q=${encodeURIComponent(text)}`,
    "_blank",
    "noopener,noreferrer"
  );
});

test("프리셋을 고르지 않으면 Markdown만, Claude도 같다 (기준 5)", async () => {
  const user = setup();
  respond(article);
  render(<Converter />);
  await convertWith(user);
  await user.click(await screen.findByRole("button", { name: /Claude로 열기/ }));
  expect(openMock.mock.calls[0][0]).toBe(`https://claude.ai/new?q=${encodeURIComponent(article.markdown)}`);
});

test("직접 입력을 고르면 입력란이 나타나고 입력한 문장이 앞에 붙는다 (기준 6)", async () => {
  const user = setup();
  respond(article);
  render(<Converter />);
  await convertWith(user);
  expect(screen.queryByLabelText("직접 입력 프롬프트")).not.toBeInTheDocument();
  await user.click(await screen.findByRole("button", { name: /직접 입력/ }));
  await user.type(screen.getByLabelText("직접 입력 프롬프트"), "핵심만");
  await user.click(screen.getByRole("button", { name: /Claude로 열기/ }));
  expect(openMock.mock.calls[0][0]).toBe(
    `https://claude.ai/new?q=${encodeURIComponent(`핵심만\n\n${article.markdown}`)}`
  );
  // 프리셋으로 바꾸면 직접 입력은 사라지고 동시에 선택되지 않는다.
  await user.click(screen.getByRole("button", { name: "요약해줘" }));
  expect(screen.queryByLabelText("직접 입력 프롬프트")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: /직접 입력/ })).toHaveAttribute("aria-pressed", "false");
});

test("긴 글은 전체 텍스트를 클립보드에 복사하고 새 대화만 연다 (기준 7)", async () => {
  const user = setup();
  const long = { ...article, markdown: "가".repeat(3000) };
  respond(long);
  render(<Converter />);
  await convertWith(user);
  await user.click(await screen.findByRole("button", { name: "요약해줘" }));
  await user.click(screen.getByRole("button", { name: /ChatGPT로 열기/ }));

  await waitFor(() => expect(writeText).toHaveBeenCalledWith(`다음 글을 핵심만 요약해줘.\n\n${long.markdown}`));
  expect(openMock).toHaveBeenCalledWith("https://chatgpt.com/", "_blank", "noopener,noreferrer");
});

test("복사하기는 프롬프트 없이 Markdown 원문만 복사한다 (기준 4)", async () => {
  const user = setup();
  respond(article);
  render(<Converter />);
  await convertWith(user);
  await user.click(await screen.findByRole("button", { name: "요약해줘" }));
  await user.click(screen.getByRole("button", { name: "복사하기" }));
  expect(writeText).toHaveBeenCalledWith(article.markdown);
});

test(".md 다운로드는 Markdown 원문을 제목 기반 파일명으로 내려받는다 (기준 4)", async () => {
  const user = setup();
  respond({ ...article, title: "Hello: World/글" });
  let blob: Blob | undefined;
  URL.createObjectURL = vi.fn((b: Blob) => ((blob = b), "blob:x"));
  URL.revokeObjectURL = vi.fn();
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
    expect(this.download).toBe("Hello-World글.md");
  });
  render(<Converter />);
  await convertWith(user);
  await user.click(await screen.findByRole("button", { name: /\.md 받기/ }));
  expect(click).toHaveBeenCalled();
  expect(await blob!.text()).toBe(article.markdown);
  click.mockRestore();
});

test("예시 URL을 누르면 바로 변환한다", async () => {
  const user = setup();
  respond(article);
  render(<Converter />);
  await user.click(screen.getByRole("button", { name: /한국어 문서/ }));
  await screen.findByText("테스트 글");
  expect(JSON.parse(fetchMock.mock.calls[0][1].body).url).toContain("ko.wikipedia.org");
});
