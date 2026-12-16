import { htmlToMarkdown } from "@/lib/convert/convert";
import { ConvertError } from "@/lib/convert/errors";
import { fetchPage } from "@/lib/convert/fetch-page";
import { normalizeUrl } from "@/lib/convert/url";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function errorResponse(code: ConvertError["code"], status?: number) {
  const httpStatus = code === "invalid" || code === "blocked" ? 400 : 502;
  return Response.json({ error: { code, ...(status ? { status } : {}) } }, { status: httpStatus });
}

export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = (await request.json())?.url;
  } catch {
    return errorResponse("invalid");
  }
  const normalized = typeof raw === "string" ? normalizeUrl(raw) : null;
  if (!normalized?.ok) return errorResponse("invalid");

  try {
    const page = await fetchPage(normalized.url);
    const converted = await htmlToMarkdown(page.html, page.finalUrl);
    return Response.json({ url: page.finalUrl, ...converted });
  } catch (e) {
    if (e instanceof ConvertError) return errorResponse(e.code, e.status);
    return errorResponse("network");
  }
}
