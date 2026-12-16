import { render, screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { SavedList, type SavedListItem } from "./saved-list";

vi.mock("@/app/saved/actions", () => ({ deleteSavedArticle: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

const items: SavedListItem[] = [
  { id: "b", title: "두 번째 글", site: "Example", domain: "example.com", author: "홍길동", saved_at: "2026-12-16T03:00:00Z" },
  { id: "a", title: "", site: "", domain: "foo.dev", author: "", saved_at: "2026-12-15T03:00:00Z" },
];

test("각 항목에 제목, 사이트, 저자, 저장한 날짜가 보이고 열람 링크로 이어진다 (기준 2)", () => {
  render(<SavedList items={items} />);
  const first = screen.getAllByRole("listitem")[0];
  expect(within(first).getByRole("link", { name: /두 번째 글/ })).toHaveAttribute("href", "/saved/b");
  expect(within(first).getByText("Example")).toBeInTheDocument();
  expect(within(first).getByText("홍길동")).toBeInTheDocument();
  expect(within(first).getByText("2026-12-16")).toBeInTheDocument();
});

test("제목과 사이트가 없으면 도메인으로 대신한다", () => {
  render(<SavedList items={items} />);
  const second = screen.getAllByRole("listitem")[1];
  expect(within(second).getByRole("link", { name: /foo\.dev/ })).toBeInTheDocument();
});

test("항목 순서는 받은 순서(최근 저장순)를 유지한다", () => {
  render(<SavedList items={items} />);
  expect(screen.getAllByRole("listitem").map((li) => li.textContent)[0]).toContain("두 번째 글");
});

test("저장한 글이 없으면 빈 상태 안내를 보여 준다 (기준 8)", () => {
  render(<SavedList items={[]} />);
  expect(screen.getByText("저장한 글이 없습니다")).toBeInTheDocument();
  expect(screen.queryByRole("list")).not.toBeInTheDocument();
});
