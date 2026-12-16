import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";

import { DeleteButton } from "./delete-button";

const refresh = vi.fn();
const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));
const deleteSavedArticle = vi.fn();
vi.mock("@/app/saved/actions", () => ({ deleteSavedArticle: (...a: unknown[]) => deleteSavedArticle(...a) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

beforeEach(() => {
  vi.clearAllMocks();
  deleteSavedArticle.mockResolvedValue({ ok: true });
});

test("삭제를 누르면 확인을 거치기 전에는 지우지 않는다 (기준 4)", async () => {
  render(<DeleteButton id="x" />);
  await userEvent.click(screen.getByRole("button", { name: "삭제" }));
  expect(deleteSavedArticle).not.toHaveBeenCalled();
  expect(await screen.findByRole("alertdialog")).toBeInTheDocument();
});

test("확인하면 삭제하고 화면을 새로 고친다", async () => {
  render(<DeleteButton id="x" />);
  await userEvent.click(screen.getByRole("button", { name: "삭제" }));
  await userEvent.click(await screen.findByRole("button", { name: "삭제하기" }));
  await waitFor(() => expect(deleteSavedArticle).toHaveBeenCalledWith("x"));
  await waitFor(() => expect(refresh).toHaveBeenCalled());
});

test("취소하면 지우지 않는다", async () => {
  render(<DeleteButton id="x" />);
  await userEvent.click(screen.getByRole("button", { name: "삭제" }));
  await userEvent.click(await screen.findByRole("button", { name: "취소" }));
  expect(deleteSavedArticle).not.toHaveBeenCalled();
});

test("열람 화면에서 삭제하면 목록으로 돌아간다 (redirectTo)", async () => {
  render(<DeleteButton id="x" redirectTo="/saved" />);
  await userEvent.click(screen.getByRole("button", { name: "삭제" }));
  await userEvent.click(await screen.findByRole("button", { name: "삭제하기" }));
  await waitFor(() => expect(push).toHaveBeenCalledWith("/saved"));
});
