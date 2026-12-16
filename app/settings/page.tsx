import { redirect } from "next/navigation";

import { ProfileForm } from "@/components/auth/profile-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/auth/login?next=/settings");

  const { data: profile } = await supabase
    .from("profiles")
    .select("email, display_name")
    .eq("id", data.claims.sub)
    .maybeSingle();

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 items-start justify-center px-4 py-12">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>설정</CardTitle>
          <CardDescription>계정 정보를 확인하고 표시 이름을 바꿉니다.</CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm email={profile?.email ?? String(data.claims.email ?? "")} displayName={profile?.display_name ?? ""} />
        </CardContent>
      </Card>
    </main>
  );
}
