import { Button } from "@/components/ui/button";

export const EXAMPLES = [
  { url: "https://ko.wikipedia.org/wiki/마크다운", label: "ko.wikipedia.org · 한국어 문서" },
  { url: "https://paulgraham.com/greatwork.html", label: "paulgraham.com · 영어 에세이" },
];

const STEPS = [
  { title: "URL 붙여 넣기", body: "블로그 글, 문서, 뉴스 기사처럼 본문이 있는 페이지" },
  { title: "본문만 Markdown으로", body: "광고, 메뉴, 댓글을 걷어 내고 제목과 저자를 정리" },
  { title: "복사하거나 LLM으로", body: "원하는 프롬프트를 붙여 ChatGPT·Claude로 바로" },
];

export function EmptyState({ onExample }: { onExample: (url: string) => void }) {
  return (
    <div className="flex flex-col items-center">
      <div className="flex flex-wrap items-center justify-center gap-2 text-[13px] text-muted-foreground">
        <span>예시로 해 보기</span>
        {EXAMPLES.map((e) => (
          <Button key={e.url} variant="outline" size="sm" className="rounded-full" onClick={() => onExample(e.url)}>
            {e.label}
          </Button>
        ))}
      </div>
      <ol className="mt-10 grid w-full max-w-3xl gap-3 sm:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex flex-col gap-1.5 rounded-xl border p-4 text-sm">
            <span className="font-mono text-xs text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
            <b className="font-medium">{s.title}</b>
            <span className="text-[13px] text-muted-foreground">{s.body}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
