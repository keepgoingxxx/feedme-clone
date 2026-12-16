import { BookmarkIcon } from "lucide-react";
import Link from "next/link";

import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

import { DeleteButton } from "./delete-button";

export type SavedListItem = {
  id: string;
  title: string;
  site: string;
  domain: string;
  author: string;
  saved_at: string;
};

export function SavedList({ items }: { items: SavedListItem[] }) {
  if (items.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <BookmarkIcon />
          </EmptyMedia>
          <EmptyTitle>저장한 글이 없습니다</EmptyTitle>
          <EmptyDescription>변환한 결과에서 &ldquo;저장&rdquo;을 누르면 여기에 모입니다.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <ul className="flex flex-col divide-y rounded-xl border">
      {items.map((item) => {
        const source = item.site || item.domain;
        return (
          <li key={item.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 flex-col gap-1">
              <Link
                href={`/saved/${item.id}`}
                className="font-medium wrap-anywhere hover:underline"
              >
                {item.title || item.domain}
              </Link>
              <div className="flex flex-wrap items-center gap-x-2 text-[13px] text-muted-foreground">
                <span>{source}</span>
                {item.author && item.author !== source && <span>{item.author}</span>}
                <time dateTime={item.saved_at}>{item.saved_at.slice(0, 10)}</time>
              </div>
            </div>
            <DeleteButton id={item.id} />
          </li>
        );
      })}
    </ul>
  );
}
