import { isIP } from "node:net";

function parseIPv4(ip: string): number[] {
  return ip.split(".").map(Number);
}

function isBlockedIPv4([a, b, c]: number[]): boolean {
  return (
    a === 0 ||
    a === 10 ||
    (a === 100 && b >= 64 && b <= 127) ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0 && c === 0) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

/** "::"를 풀어서 16비트 8개로 만든다. 끝의 점 표기 IPv4도 처리한다. */
function expandIPv6(ip: string): number[] {
  let addr = ip.split("%")[0];
  const tail = addr.match(/(\d+\.\d+\.\d+\.\d+)$/);
  if (tail) {
    const [a, b, c, d] = parseIPv4(tail[1]);
    addr =
      addr.slice(0, -tail[1].length) +
      `${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }
  const [head, rest] = addr.split("::");
  const h = head ? head.split(":") : [];
  const t = rest === undefined ? [] : rest ? rest.split(":") : [];
  const fill = rest === undefined ? 0 : 8 - h.length - t.length;
  return [...h, ...Array<string>(fill).fill("0"), ...t].map((g) => parseInt(g, 16));
}

function embeddedIPv4(g: number[], i: number): number[] {
  return [g[i] >> 8, g[i] & 255, g[i + 1] >> 8, g[i + 1] & 255];
}

function isBlockedIPv6(ip: string): boolean {
  const g = expandIPv6(ip);
  if (g.every((x) => x === 0)) return true; // ::
  if (g.slice(0, 7).every((x) => x === 0) && g[7] === 1) return true; // ::1
  if ((g[0] & 0xfe00) === 0xfc00) return true; // fc00::/7
  if ((g[0] & 0xffc0) === 0xfe80) return true; // fe80::/10
  if ((g[0] & 0xff00) === 0xff00) return true; // ff00::/8
  // IPv4 매핑(::ffff:a.b.c.d)과 NAT64(64:ff9b::/96)는 안에 든 IPv4로 판단한다.
  if (g.slice(0, 5).every((x) => x === 0) && g[5] === 0xffff) {
    return isBlockedIPv4(embeddedIPv4(g, 6));
  }
  if (g[0] === 0x64 && g[1] === 0xff9b && g.slice(2, 6).every((x) => x === 0)) {
    return isBlockedIPv4(embeddedIPv4(g, 6));
  }
  if (g[0] === 0x2002) return isBlockedIPv4(embeddedIPv4(g, 1)); // 6to4
  return false;
}

/** localhost, 사설망, 링크 로컬 등 서버가 가져가면 안 되는 주소면 true. */
export function isBlockedAddress(ip: string): boolean {
  const version = isIP(ip);
  if (version === 4) return isBlockedIPv4(parseIPv4(ip));
  if (version === 6) return isBlockedIPv6(ip);
  return true;
}
