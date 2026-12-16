"use client";

import { BookmarkCheckIcon, BookmarkIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";

import { isArticleSaved, saveArticle } from "@/app/saved/actions";
import { Button } from "@/components/ui/button";
import type { Article } from "@/lib/convert/types";

const REASONS: Record<string, string> = {
  unauthenticated: "로그인이 끝났습니다. 다시 로그인해 주세요.",
  invalid: "저장할 수 없는 결과입니다. 다시 변환해 주세요.",
  too_large: "본문이 5MB를 넘어 저장할 수 없습니다.",
  failed: "서버에 저장하지 못했습니다. 잠시 뒤 다시 시도해 주세요.",
};

export function SaveButton({ article, signedIn }: { article: Article; signedIn: boolean }) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    isArticleSaved(article.url).then((v) => {
      if (!cancelled) setSaved(v);
    });
    return () => {
      cancelled = true;
    };
  }, [signedIn, article.url]);

  function save() {
    if (!signedIn) {
      router.push(`/auth/login?next=${encodeURIComponent("/")}`);
      return;
    }
    startTransition(async () => {
      const result = await saveArticle(article);
      if (result.ok) {
        toast.success(saved ? "최신 내용으로 다시 저장했습니다" : "저장했습니다", {
          description: "헤더의 저장한 글에서 다시 볼 수 있습니다.",
        });
        setSaved(true);
      } else {
        toast.error("저장하지 못했습니다", { description: REASONS[result.reason] });
      }
    });
  }

  return (
    <Button variant={saved ? "secondary" : "outline"} size="sm" onClick={save} disabled={pending}>
      {saved ? <BookmarkCheckIcon /> : <BookmarkIcon />}
      {saved ? "저장됨" : "저장"}
    </Button>
  );
}
