import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";

import type { Article } from "@/lib/convert/types";

import { SaveButton } from "./save-button";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh: vi.fn() }) }));

const saveArticle = vi.fn();
const isArticleSaved = vi.fn();
vi.mock("@/app/saved/actions", () => ({
  saveArticle: (...a: unknown[]) => saveArticle(...a),
  isArticleSaved: (...a: unknown[]) => isArticleSaved(...a),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const article: Article = {
  url: "https://example.com/a",
  title: "테스트 글",
  author: "홍길동",
  domain: "example.com",
  site: "Example",
  published: "",
  markdown: "본문",
};

beforeEach(() => {
  vi.clearAllMocks();
  isArticleSaved.mockResolvedValue(false);
  saveArticle.mockResolvedValue({ ok: true });
});

test("로그아웃 상태에서도 저장 버튼이 보이고, 누르면 로그인 화면으로 보낸다 (기준 5)", async () => {
  render(<SaveButton article={article} signedIn={false} />);
  await userEvent.click(screen.getByRole("button", { name: "저장" }));
  expect(push).toHaveBeenCalledWith("/auth/login?next=%2F");
  expect(saveArticle).not.toHaveBeenCalled();
});

test("로그인 상태에서 저장을 누르면 결과를 저장하고 저장됨으로 바뀐다 (기준 1)", async () => {
  render(<SaveButton article={article} signedIn />);
  await userEvent.click(await screen.findByRole("button", { name: "저장" }));
  expect(saveArticle).toHaveBeenCalledWith(article);
  expect(await screen.findByRole("button", { name: "저장됨" })).toBeInTheDocument();
});

test("이미 저장한 글이면 처음부터 저장됨으로 보인다", async () => {
  isArticleSaved.mockResolvedValue(true);
  render(<SaveButton article={article} signedIn />);
  expect(await screen.findByRole("button", { name: "저장됨" })).toBeInTheDocument();
});

test("저장됨 상태에서 다시 누르면 같은 글을 최신 내용으로 다시 저장한다 (기준 4 갱신)", async () => {
  isArticleSaved.mockResolvedValue(true);
  render(<SaveButton article={article} signedIn />);
  await userEvent.click(await screen.findByRole("button", { name: "저장됨" }));
  await waitFor(() => expect(saveArticle).toHaveBeenCalledTimes(1));
});

test("저장에 실패하면 이유를 알리고 저장 버튼을 유지한다 (오류 상태)", async () => {
  const { toast } = await import("sonner");
  saveArticle.mockResolvedValue({ ok: false, reason: "too_large" });
  render(<SaveButton article={article} signedIn />);
  await userEvent.click(await screen.findByRole("button", { name: "저장" }));
  await waitFor(() => expect(toast.error).toHaveBeenCalledWith("저장하지 못했습니다", expect.objectContaining({ description: expect.stringContaining("5MB") })));
  expect(screen.getByRole("button", { name: "저장" })).toBeInTheDocument();
});
