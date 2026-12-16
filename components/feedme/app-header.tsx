import { FileTextIcon } from "lucide-react";
import Link from "next/link";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

import { ThemeToggle } from "./theme-toggle";

export async function AppHeader() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);

  return (
    <header className="sticky top-0 z-20 border-b bg-background/85 backdrop-blur">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-2.5">
        <Link href="/" className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
          <span className="grid size-7 place-items-center rounded-md bg-primary text-primary-foreground">
            <FileTextIcon className="size-4" />
          </span>
          feedme
          <small className="text-[13px] font-normal text-muted-foreground">URL → Markdown</small>
        </Link>
        <nav className="flex items-center gap-1">
          {signedIn ? (
            <>
              <Link href="/saved" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                저장한 글
              </Link>
              <Link href="/settings" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                설정
              </Link>
              <SignOutButton />
            </>
          ) : (
            <Link href="/auth/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>
              로그인
            </Link>
          )}
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
