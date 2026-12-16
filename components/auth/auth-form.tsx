"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { safeNextPath } from "@/lib/safe-next-path";
import { createClient } from "@/lib/supabase/client";

type Mode = "sign-in" | "sign-up";

const COPY = {
  "sign-in": {
    title: "로그인",
    description: "이메일과 비밀번호로 로그인합니다.",
    submit: "로그인",
    pending: "로그인 중...",
    switchText: "계정이 없으신가요?",
    switchLabel: "회원가입",
    switchHref: "/auth/sign-up",
  },
  "sign-up": {
    title: "회원가입",
    description: "이메일과 비밀번호로 계정을 만듭니다.",
    submit: "가입하기",
    pending: "가입 중...",
    switchText: "이미 계정이 있으신가요?",
    switchLabel: "로그인",
    switchHref: "/auth/login",
  },
} as const;

export function AuthForm({ mode }: { mode: Mode }) {
  const copy = COPY[mode];
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNextPath(searchParams.get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeatPassword, setRepeatPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (mode === "sign-up" && password !== repeatPassword) {
      setError("비밀번호가 서로 다릅니다.");
      return;
    }

    setPending(true);

    const supabase = createClient();
    const { data, error: authError } =
      mode === "sign-in"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });

    if (authError) {
      setError(authError.message);
      setPending(false);
      return;
    }
    if (!data.session) {
      setError("이메일 확인이 켜져 있어 바로 로그인되지 않았습니다. 확인 메일의 링크를 눌러 주세요.");
      setPending(false);
      return;
    }

    // Navigate first, then refresh so the server-rendered header reflects the new session.
    router.push(next);
    router.refresh();
  }

  const switchHref = next === "/" ? copy.switchHref : `${copy.switchHref}?next=${encodeURIComponent(next)}`;

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>{copy.title}</CardTitle>
        <CardDescription>{copy.description}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="email">이메일</FieldLabel>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="password">비밀번호</FieldLabel>
              <Input
                id="password"
                type="password"
                autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
                minLength={mode === "sign-up" ? 6 : undefined}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </Field>
            {mode === "sign-up" && (
              <Field>
                <FieldLabel htmlFor="repeat-password">비밀번호 확인</FieldLabel>
                <Input
                  id="repeat-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={repeatPassword}
                  onChange={(event) => setRepeatPassword(event.target.value)}
                />
              </Field>
            )}
            <FieldError>{error}</FieldError>
            <Button type="submit" disabled={pending}>
              {pending ? copy.pending : copy.submit}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              {copy.switchText}{" "}
              <Link href={switchHref} className="text-foreground underline underline-offset-4">
                {copy.switchLabel}
              </Link>
            </p>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
