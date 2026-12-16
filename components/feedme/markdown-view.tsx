import type { ComponentProps } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { cn } from "@/lib/utils";

type P<T extends keyof React.JSX.IntrinsicElements> = ComponentProps<T> & { node?: unknown };

const components = {
  h1: ({ node, className, ...p }: P<"h1">) => { void node; return <h2 className={cn("mt-7 mb-2.5 text-xl font-semibold tracking-tight", className)} {...p} />; },
  h2: ({ node, className, ...p }: P<"h2">) => { void node; return <h2 className={cn("mt-7 mb-2.5 text-lg font-semibold tracking-tight", className)} {...p} />; },
  h3: ({ node, className, ...p }: P<"h3">) => { void node; return <h3 className={cn("mt-5 mb-2 text-base font-semibold", className)} {...p} />; },
  h4: ({ node, className, ...p }: P<"h4">) => { void node; return <h4 className={cn("mt-4 mb-2 text-[15px] font-semibold", className)} {...p} />; },
  p: ({ node, className, ...p }: P<"p">) => { void node; return <p className={cn("mb-3.5", className)} {...p} />; },
  ul: ({ node, className, ...p }: P<"ul">) => { void node; return <ul className={cn("mb-3.5 list-disc pl-5", className)} {...p} />; },
  ol: ({ node, className, ...p }: P<"ol">) => { void node; return <ol className={cn("mb-3.5 list-decimal pl-5", className)} {...p} />; },
  li: ({ node, className, ...p }: P<"li">) => { void node; return <li className={cn("my-1", className)} {...p} />; },
  a: ({ node, className, ...p }: P<"a">) => { void node; return <a target="_blank" rel="noreferrer" className={cn("underline decoration-ring underline-offset-4", className)} {...p} />; },
  blockquote: ({ node, className, ...p }: P<"blockquote">) => { void node; return <blockquote className={cn("mb-3.5 border-l-[3px] py-0.5 pl-3.5 text-muted-foreground", className)} {...p} />; },
  hr: ({ node, ...p }: P<"hr">) => { void node; return <hr className="my-6 border-border" {...p} />; },
  img: ({ node, alt, ...p }: P<"img">) => {
    void node;
    // 원본 주소를 그대로 가리키는 외부 이미지라 next/image를 쓰지 않는다.
    // eslint-disable-next-line @next/next/no-img-element
    return <img alt={alt ?? ""} loading="lazy" referrerPolicy="no-referrer" className="my-3 h-auto max-w-full rounded-lg" {...p} />;
  },
  pre: ({ node, className, ...p }: P<"pre">) => { void node; return <pre className={cn("mb-4 overflow-x-auto rounded-lg border bg-muted px-3.5 py-3 text-[13px] leading-relaxed", className)} {...p} />; },
  code: ({ node, className, ...p }: P<"code">) => { void node; return <code className={cn("font-mono [:not(pre)>&]:rounded [:not(pre)>&]:bg-muted [:not(pre)>&]:px-1.5 [:not(pre)>&]:py-0.5 [:not(pre)>&]:text-[0.86em]", className)} {...p} />; },
  table: ({ node, className, ...p }: P<"table">) => { void node; return <div className="mb-4 overflow-x-auto"><table className={cn("w-full border-collapse text-sm", className)} {...p} /></div>; },
  th: ({ node, className, ...p }: P<"th">) => { void node; return <th className={cn("border bg-muted px-2.5 py-1.5 text-left font-medium whitespace-nowrap", className)} {...p} />; },
  td: ({ node, className, ...p }: P<"td">) => { void node; return <td className={cn("border px-2.5 py-1.5 text-left whitespace-nowrap", className)} {...p} />; },
};

export function MarkdownView({ markdown, className }: { markdown: string; className?: string }) {
  return (
    <div
      className={cn(
        "text-[15px] leading-7 wrap-anywhere",
        "[&>:first-child]:mt-0",
        "[&_section[data-footnotes]]:mt-6 [&_section[data-footnotes]]:border-t [&_section[data-footnotes]]:pt-3 [&_section[data-footnotes]]:text-[13px] [&_section[data-footnotes]]:text-muted-foreground",
        "[&_sup_a]:text-[0.75em] [&_sup_a]:no-underline",
        className
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        remarkRehypeOptions={{ footnoteLabel: "각주", footnoteBackLabel: "본문으로 돌아가기" }}
        components={components}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
