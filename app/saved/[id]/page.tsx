import { notFound, redirect } from "next/navigation";

import { SavedArticleView } from "@/components/saved/saved-article-view";
import type { Article } from "@/lib/convert/types";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function SavedArticlePage({ params }: PageProps<"/saved/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect(`/auth/login?next=/saved/${encodeURIComponent(id)}`);
  if (!UUID.test(id)) notFound();

  // RLS가 소유자 행만 돌려주므로, 남의 글 주소는 없는 글과 똑같이 404가 된다.
  const { data } = await supabase
    .from("saved_articles")
    .select("id, url, title, author, site, domain, published, markdown")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();

  const { id: savedId, ...article } = data;
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16 pt-6">
      <SavedArticleView id={savedId} article={article as Article} />
    </main>
  );
}
