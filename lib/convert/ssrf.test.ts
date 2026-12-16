// @vitest-environment node
import { expect, test } from "vitest";

import { isBlockedAddress } from "./ssrf";

test.each([
  "127.0.0.1",
  "127.8.8.8",
  "10.0.0.1",
  "172.16.0.1",
  "172.31.255.255",
  "192.168.1.1",
  "169.254.169.254",
  "0.0.0.0",
  "100.64.0.1",
  "224.0.0.1",
  "::1",
  "::",
  "fe80::1",
  "fc00::1",
  "fd12:3456::1",
  "::ffff:127.0.0.1",
  "::ffff:10.0.0.1",
  "::ffff:7f00:1",
  "::7f00:1",
  "::127.0.0.1",
])("%s 는 내부 주소로 차단한다", (ip) => {
  expect(isBlockedAddress(ip)).toBe(true);
});

test.each(["93.184.216.34", "8.8.8.8", "172.32.0.1", "2606:4700::1111", "::ffff:8.8.8.8"])(
  "%s 는 공개 주소로 허용한다",
  (ip) => {
    expect(isBlockedAddress(ip)).toBe(false);
  }
);

test("IP 형식이 아닌 문자열은 안전하게 차단한다", () => {
  expect(isBlockedAddress("not-an-ip")).toBe(true);
});
