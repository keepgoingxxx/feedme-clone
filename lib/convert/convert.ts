import { Defuddle } from "defuddle/node";
import { parseHTML } from "linkedom";

import { ConvertError } from "./errors";

export type Converted = {
  title: string;
  author: string;
  domain: string;
  site: string;
  published: string;
  markdown: string;
};

export async function htmlToMarkdown(html: string, url: string): Promise<Converted> {
  const { document } = parseHTML(html);
  let result;
  try {
    result = await Defuddle(document as unknown as Document, url, { markdown: true });
  } catch {
    throw new ConvertError("empty");
  }
  const markdown = (result.content ?? "").trim();
  if (!markdown) throw new ConvertError("empty");
  return {
    title: (result.title ?? "").trim(),
    author: (result.author ?? "").trim(),
    domain: result.domain || new URL(url).hostname,
    site: (result.site ?? "").trim(),
    published: (result.published ?? "").trim(),
    markdown,
  };
}
