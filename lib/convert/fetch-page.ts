import { lookup as dnsLookup } from "node:dns";
import http, { type IncomingMessage } from "node:http";
import https from "node:https";
import { isIP } from "node:net";
import { createBrotliDecompress, createGunzip, createInflate } from "node:zlib";

import { ConvertError } from "./errors";
import { isBlockedAddress } from "./ssrf";

export type FetchPageOptions = {
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
  /** 테스트에서만 바꾼다. 기본값은 내부 주소를 모두 막는다. */
  isAddressAllowed?: (ip: string) => boolean;
};

export type FetchedPage = { html: string; finalUrl: string };

const DEFAULTS = { timeoutMs: 10_000, maxBytes: 5 * 1024 * 1024, maxRedirects: 5 };

function decodeBody(buf: Buffer, contentType: string): string {
  const header = contentType.match(/charset=["']?([\w-]+)/i)?.[1];
  const sniffed = buf
    .subarray(0, 2048)
    .toString("latin1")
    .match(/<meta[^>]+charset=["']?([\w-]+)/i)?.[1];
  for (const label of [header, sniffed, "utf-8"]) {
    if (!label) continue;
    try {
      return new TextDecoder(label).decode(buf);
    } catch {
      // 알 수 없는 인코딩 이름이면 다음 후보를 쓴다.
    }
  }
  return buf.toString("utf8");
}

function requestOnce(
  url: URL,
  o: Required<FetchPageOptions>,
  deadline: number
): Promise<{ res: IncomingMessage; body: Buffer }> {
  return new Promise((resolve, reject) => {
    const client = url.protocol === "https:" ? https : http;
    const host = url.hostname.replace(/^\[|\]$/g, "");

    if (isIP(host) && !o.isAddressAllowed(host)) {
      reject(new ConvertError("blocked"));
      return;
    }

    // 실제로 연결할 주소를 이 시점에 검사한다. DNS를 두 번 조회해서 생기는 틈이 없다.
    const lookup: typeof dnsLookup = ((name: string, options: unknown, cb: unknown) => {
      const callback = (typeof options === "function" ? options : cb) as (
        err: Error | null,
        address?: unknown,
        family?: number
      ) => void;
      const wantsAll = typeof options === "object" && options !== null && (options as { all?: boolean }).all;
      dnsLookup(name, { all: true }, (err, addresses) => {
        if (err) return callback(err);
        if (addresses.some((a) => !o.isAddressAllowed(a.address))) {
          return callback(new ConvertError("blocked"));
        }
        if (wantsAll) return callback(null, addresses);
        callback(null, addresses[0].address, addresses[0].family);
      });
    }) as typeof dnsLookup;

    const req = client.request(
      url,
      {
        method: "GET",
        lookup,
        headers: {
          "user-agent": "Mozilla/5.0 (compatible; feedme-clone/1.0)",
          accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
          "accept-encoding": "gzip, deflate, br",
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        // 본문을 읽을 필요가 없는 응답(리디렉션, 오류, HTML 아님)은 바로 끝낸다.
        const type = String(res.headers["content-type"] ?? "");
        if (status >= 300 || (type && !/html/i.test(type))) {
          res.destroy();
          resolve({ res, body: Buffer.alloc(0) });
          return;
        }
        const encoding = String(res.headers["content-encoding"] ?? "").toLowerCase();
        const decoder =
          encoding === "gzip" ? createGunzip()
          : encoding === "deflate" ? createInflate()
          : encoding === "br" ? createBrotliDecompress()
          : null;
        const stream = decoder ? res.pipe(decoder) : res;
        const chunks: Buffer[] = [];
        let size = 0;
        stream.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > o.maxBytes) {
            reject(new ConvertError("network"));
            req.destroy();
            return;
          }
          chunks.push(chunk);
        });
        stream.on("end", () => resolve({ res, body: Buffer.concat(chunks) }));
        stream.on("error", () => reject(new ConvertError("network")));
        res.on("error", () => reject(new ConvertError("network")));
      }
    );

    const timer = setTimeout(() => {
      reject(new ConvertError("network"));
      req.destroy();
    }, Math.max(1, deadline - Date.now()));
    req.on("close", () => clearTimeout(timer));
    req.on("error", (err) => {
      reject(err instanceof ConvertError ? err : new ConvertError("network"));
    });
    req.end();
  });
}

export async function fetchPage(
  startUrl: string,
  options: FetchPageOptions = {}
): Promise<FetchedPage> {
  const o = {
    ...DEFAULTS,
    isAddressAllowed: (ip: string) => !isBlockedAddress(ip),
    ...options,
  };
  const deadline = Date.now() + o.timeoutMs;
  let url = new URL(startUrl);

  for (let hop = 0; hop <= o.maxRedirects; hop++) {
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      throw new ConvertError("blocked");
    }
    if (url.hostname === "localhost" || url.hostname.endsWith(".localhost")) {
      if (!options.isAddressAllowed) throw new ConvertError("blocked");
    }
    const { res, body } = await requestOnce(url, o, deadline);
    const status = res.statusCode ?? 0;

    if (status >= 300 && status < 400 && res.headers.location) {
      try {
        url = new URL(res.headers.location, url);
      } catch {
        throw new ConvertError("network");
      }
      continue;
    }
    if (status < 200 || status >= 300) throw new ConvertError("http", status);

    const type = String(res.headers["content-type"] ?? "");
    if (type && !/html/i.test(type)) throw new ConvertError("notHtml");
    return { html: decodeBody(body, type), finalUrl: url.href };
  }
  throw new ConvertError("network");
}
