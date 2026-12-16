// @vitest-environment node
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { gzipSync } from "node:zlib";
import { afterAll, beforeAll, expect, test } from "vitest";

import { ConvertError } from "./errors";
import { fetchPage } from "./fetch-page";

let server: Server;
let base: string;

// 테스트 서버는 127.0.0.1에 뜨므로, 그 주소만 허용하는 정책을 주입한다.
const allowLoopbackOnly = (ip: string) => ip === "127.0.0.1";

beforeAll(async () => {
  server = createServer((req, res) => {
    const path = req.url ?? "/";
    if (path === "/ok") {
      res.setHeader("content-type", "text/html; charset=utf-8");
      res.end("<html><body>안녕</body></html>");
    } else if (path === "/gzip") {
      res.setHeader("content-type", "text/html");
      res.setHeader("content-encoding", "gzip");
      res.end(gzipSync("<html>zipped</html>"));
    } else if (path === "/404") {
      res.statusCode = 404;
      res.setHeader("content-type", "text/html");
      res.end("<html>not found page</html>");
    } else if (path === "/json") {
      res.setHeader("content-type", "application/json");
      res.end("{}");
    } else if (path === "/redirect") {
      res.statusCode = 302;
      res.setHeader("location", "/ok");
      res.end();
    } else if (path === "/loop") {
      res.statusCode = 302;
      res.setHeader("location", "/loop");
      res.end();
    } else if (path === "/to-private") {
      res.statusCode = 302;
      res.setHeader("location", "http://10.0.0.1/secret");
      res.end();
    } else if (path === "/to-file") {
      res.statusCode = 302;
      res.setHeader("location", "file:///etc/passwd");
      res.end();
    } else if (path === "/big") {
      res.setHeader("content-type", "text/html");
      res.write("x".repeat(2000));
      res.end("y".repeat(2000));
    } else if (path === "/slow") {
      res.setHeader("content-type", "text/html");
      res.write("<html>");
      // 응답을 끝내지 않는다.
    } else {
      res.statusCode = 500;
      res.end();
    }
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  server.closeAllConnections();
  await new Promise((r) => server.close(r));
});

async function codeOf(p: Promise<unknown>) {
  try {
    await p;
  } catch (e) {
    if (e instanceof ConvertError) return { code: e.code, status: e.status };
    throw e;
  }
  return null;
}

const opts = { isAddressAllowed: allowLoopbackOnly };

test("HTML 응답 본문과 최종 주소를 돌려준다", async () => {
  const page = await fetchPage(`${base}/ok`, opts);
  expect(page.html).toContain("안녕");
  expect(page.finalUrl).toBe(`${base}/ok`);
});

test("gzip 응답은 풀어서 돌려준다", async () => {
  expect((await fetchPage(`${base}/gzip`, opts)).html).toBe("<html>zipped</html>");
});

test("리디렉션을 따라가 최종 주소를 돌려준다", async () => {
  const page = await fetchPage(`${base}/redirect`, opts);
  expect(page.finalUrl).toBe(`${base}/ok`);
});

test("404 응답은 본문이 있어도 http 오류로 처리한다", async () => {
  expect(await codeOf(fetchPage(`${base}/404`, opts))).toEqual({ code: "http", status: 404 });
});

test("HTML이 아닌 응답은 notHtml 오류다", async () => {
  expect(await codeOf(fetchPage(`${base}/json`, opts))).toEqual({
    code: "notHtml",
    status: undefined,
  });
});

test("리디렉션이 사설망 주소로 가면 blocked 오류다", async () => {
  expect((await codeOf(fetchPage(`${base}/to-private`, opts)))?.code).toBe("blocked");
});

test("리디렉션이 http/https가 아닌 스킴으로 가면 blocked 오류다", async () => {
  expect((await codeOf(fetchPage(`${base}/to-file`, opts)))?.code).toBe("blocked");
});

test("리디렉션이 끝없이 반복되면 network 오류다", async () => {
  expect((await codeOf(fetchPage(`${base}/loop`, opts)))?.code).toBe("network");
});

test("기본 정책은 localhost 서버를 가져오지 않는다", async () => {
  expect((await codeOf(fetchPage(`${base}/ok`)))?.code).toBe("blocked");
  expect((await codeOf(fetchPage("http://localhost:1/"))) ?.code).toBe("blocked");
});

test.each(["http://127.0.0.1/", "http://10.1.2.3/", "http://192.168.0.1/", "http://169.254.169.254/", "http://[::1]/"])(
  "IP 리터럴 %s 는 연결 전에 blocked 오류다",
  async (url) => {
    expect((await codeOf(fetchPage(url)))?.code).toBe("blocked");
  }
);

test("본문이 한도를 넘으면 network 오류다", async () => {
  expect((await codeOf(fetchPage(`${base}/big`, { ...opts, maxBytes: 3000 })))?.code).toBe("network");
});

test("응답이 끝나지 않으면 시간 초과로 network 오류다", async () => {
  expect((await codeOf(fetchPage(`${base}/slow`, { ...opts, timeoutMs: 300 })))?.code).toBe("network");
});

test("접속할 수 없으면 network 오류다", async () => {
  expect((await codeOf(fetchPage("http://127.0.0.1:1/", opts)))?.code).toBe("network");
});
