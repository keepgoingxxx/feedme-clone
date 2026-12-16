import type { ConvertErrorCode } from "./errors";
import type { NormalizeResult } from "./url";

export const INVALID_MESSAGES = {
  empty: "URL을 입력해 주세요.",
  scheme: "http:// 또는 https://로 시작하는 주소만 변환할 수 있습니다.",
  format: "올바른 URL 형식이 아닙니다.",
} as const;

export function invalidMessage(reason: Extract<NormalizeResult, { ok: false }>["reason"]) {
  return INVALID_MESSAGES[reason];
}

export function errorMessage(code: ConvertErrorCode, status?: number) {
  switch (code) {
    case "http":
      return {
        title: `페이지가 오류를 돌려줬습니다${status ? ` (${status})` : ""}`,
        description: "페이지가 삭제됐거나 주소가 바뀌었을 수 있습니다.",
      };
    case "notHtml":
      return {
        title: "웹 페이지가 아닙니다",
        description: "PDF, 이미지, JSON처럼 HTML이 아닌 응답은 변환하지 않습니다.",
      };
    case "empty":
      return {
        title: "본문을 찾지 못했습니다",
        description: "자바스크립트로 내용을 그리는 페이지는 아직 변환할 수 없습니다.",
      };
    case "blocked":
      return {
        title: "이 주소는 변환할 수 없습니다",
        description: "localhost나 사설망 같은 내부 주소는 가져오지 않습니다.",
      };
    case "invalid":
      return {
        title: "올바른 URL이 아닙니다",
        description: "http:// 또는 https://로 시작하는 웹 페이지 주소를 입력해 주세요.",
      };
    case "network":
    default:
      return {
        title: "페이지에 접속하지 못했습니다",
        description:
          "주소가 맞는지 확인하거나 잠시 뒤 다시 시도해 주세요. 응답이 10초 안에 오지 않거나 본문이 5MB를 넘으면 중단합니다.",
      };
  }
}
