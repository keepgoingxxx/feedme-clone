import { redirect } from "next/navigation";

import { SavedList } from "@/components/saved/saved-list";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "저장한 글 · feedme" };

export default async function SavedPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/auth/login?next=/saved");

  const { data, error } = await supabase
    .from("saved_articles")
    .select("id, title, site, domain, author, saved_at")
    .order("saved_at", { ascending: false });

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">저장한 글</h1>
      {error ? (
        <p role="alert" className="rounded-xl border border-destructive/40 p-4 text-sm text-destructive">
          저장한 글을 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.
        </p>
      ) : (
        <SavedList items={data ?? []} />
      )}
    </main>
  );
}
