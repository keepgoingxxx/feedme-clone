// @vitest-environment node
import { afterEach, expect, test, vi } from "vitest";

import { ConvertError } from "@/lib/convert/errors";

vi.mock("@/lib/convert/fetch-page", () => ({ fetchPage: vi.fn() }));
vi.mock("@/lib/convert/convert", () => ({ htmlToMarkdown: vi.fn() }));

import { htmlToMarkdown } from "@/lib/convert/convert";
import { fetchPage } from "@/lib/convert/fetch-page";
import { POST } from "./route";

afterEach(() => vi.resetAllMocks());

const call = (body: unknown) =>
  POST(
    new Request("http://app/api/convert", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    })
  );

test("성공하면 변환 결과를 돌려준다", async () => {
  vi.mocked(fetchPage).mockResolvedValue({ html: "<html/>", finalUrl: "https://example.com/a" });
  vi.mocked(htmlToMarkdown).mockResolvedValue({
    title: "T", author: "", domain: "example.com", site: "Ex", published: "", markdown: "# T",
  });
  const res = await call({ url: "example.com/a" });
  expect(res.status).toBe(200);
  expect(await res.json()).toMatchObject({ title: "T", markdown: "# T", url: "https://example.com/a" });
  expect(fetchPage).toHaveBeenCalledWith("https://example.com/a");
});

test("잘못된 본문이나 주소는 invalid 오류다", async () => {
  for (const body of ["{bad", { url: 3 }, { url: "ftp://x.com" }]) {
    const res = await call(body);
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("invalid");
  }
  expect(fetchPage).not.toHaveBeenCalled();
});

test("변환 오류는 코드와 HTTP 상태를 담아 돌려준다", async () => {
  vi.mocked(fetchPage).mockRejectedValue(new ConvertError("http", 404));
  const res = await call({ url: "https://example.com/x" });
  expect(res.status).toBe(502);
  expect(await res.json()).toEqual({ error: { code: "http", status: 404 } });
});

test("차단된 주소는 blocked 오류다", async () => {
  vi.mocked(fetchPage).mockRejectedValue(new ConvertError("blocked"));
  const res = await call({ url: "https://10.0.0.1/" });
  expect(res.status).toBe(400);
  expect((await res.json()).error.code).toBe("blocked");
});

test("예상하지 못한 예외는 network 오류로 숨긴다", async () => {
  vi.mocked(fetchPage).mockRejectedValue(new Error("boom"));
  const res = await call({ url: "https://example.com/x" });
  expect((await res.json()).error.code).toBe("network");
});
