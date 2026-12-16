import type { ReactNode } from "react";

import type { Article } from "@/lib/convert/types";

import { ExportPanel, type PromptChoice } from "./export-panel";
import { MarkdownView } from "./markdown-view";

type Props = {
  article: Article;
  prompt: PromptChoice;
  custom: string;
  onPromptChange: (p: PromptChoice) => void;
  onCustomChange: (t: string) => void;
  actions?: ReactNode;
};

export function ResultView({ article, actions, ...panel }: Props) {
  const initial = (article.site || article.domain).trim().charAt(0).toUpperCase();
  return (
    <article className="flex flex-col gap-5 pt-2">
      <header className="flex flex-col gap-2.5 border-b pb-5">
        <div className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted-foreground">
          <span
            aria-hidden="true"
            className="grid size-4 place-items-center rounded bg-secondary text-[10px] font-bold text-secondary-foreground"
          >
            {initial}
          </span>
          <span>{article.site || article.domain}</span>
          {article.author && article.author !== article.site && article.author !== article.domain && (
            <>
              <span className="size-[3px] rounded-full bg-current opacity-60" />
              <span data-testid="author">{article.author}</span>
            </>
          )}
          {article.published && (
            <>
              <span className="size-[3px] rounded-full bg-current opacity-60" />
              <span>{article.published.slice(0, 10)}</span>
            </>
          )}
        </div>
        <h2 className="text-[clamp(22px,3vw,30px)] leading-tight font-semibold tracking-tight text-pretty wrap-anywhere">
          {article.title || article.domain}
        </h2>
        <a
          href={article.url}
          target="_blank"
          rel="noreferrer"
          className="text-[13px] text-muted-foreground wrap-anywhere hover:text-foreground hover:underline"
        >
          {article.url}
        </a>
        {actions && <div className="flex flex-wrap items-center gap-2 pt-1">{actions}</div>}
      </header>
      <div className="grid items-start gap-8 min-[861px]:grid-cols-[minmax(0,1fr)_288px]">
        <MarkdownView markdown={article.markdown} className="max-w-[68ch] min-w-0" />
        <ExportPanel article={article} {...panel} />
      </div>
    </article>
  );
}
