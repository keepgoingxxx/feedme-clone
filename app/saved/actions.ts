"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { parseSaveInput } from "@/lib/saved/validate";

export type SaveResult = { ok: true } | { ok: false; reason: "unauthenticated" | "invalid" | "too_large" | "failed" };
export type DeleteResult = { ok: true } | { ok: false; reason: "unauthenticated" | "failed" };

async function currentUserId() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return { supabase, userId: data?.claims?.sub ?? null };
}

// 사용자가 "저장"을 직접 눌렀을 때만 호출된다. 같은 URL은 새 항목 없이 최신 내용으로 덮어쓴다.
export async function saveArticle(input: unknown): Promise<SaveResult> {
  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false, reason: "unauthenticated" };

  const parsed = parseSaveInput(input);
  if (!parsed.ok) return { ok: false, reason: parsed.reason };

  // upsert는 url·user_id까지 UPDATE하려 해서 열 권한 밖이다. 갱신과 삽입을 나눠서 처리한다.
  const { url, ...fields } = parsed.value;
  const savedAt = new Date().toISOString();
  const overwrite = () =>
    supabase
      .from("saved_articles")
      .update({ ...fields, saved_at: savedAt })
      .eq("user_id", userId)
      .eq("url", url)
      .select("id");

  const first = await overwrite();
  let error = first.error;
  if (!error && !first.data?.length) {
    ({ error } = await supabase
      .from("saved_articles")
      .insert({ ...fields, url, user_id: userId, saved_at: savedAt }));
    // 동시에 같은 URL을 저장해 다른 요청이 먼저 넣었다면 그 행을 덮어쓴다.
    if (error?.code === "23505") ({ error } = await overwrite());
  }
  if (error) return { ok: false, reason: "failed" };

  revalidatePath("/saved");
  return { ok: true };
}

export async function isArticleSaved(url: string): Promise<boolean> {
  const { supabase, userId } = await currentUserId();
  if (!userId || typeof url !== "string") return false;
  const { data } = await supabase
    .from("saved_articles")
    .select("id")
    .eq("user_id", userId)
    .eq("url", url)
    .maybeSingle();
  return Boolean(data);
}

export async function deleteSavedArticle(id: string): Promise<DeleteResult> {
  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false, reason: "unauthenticated" };

  const { error } = await supabase.from("saved_articles").delete().eq("id", id).eq("user_id", userId);
  if (error) return { ok: false, reason: "failed" };

  revalidatePath("/saved");
  return { ok: true };
}
