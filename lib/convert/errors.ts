export type ConvertErrorCode =
  | "invalid"
  | "blocked"
  | "network"
  | "http"
  | "notHtml"
  | "empty";

export class ConvertError extends Error {
  constructor(
    readonly code: ConvertErrorCode,
    readonly status?: number
  ) {
    super(code);
    this.name = "ConvertError";
  }
}
