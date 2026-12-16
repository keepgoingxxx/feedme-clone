import { Suspense } from "react";

import { AuthForm } from "@/components/auth/auth-form";

export default function Page() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 items-start justify-center px-4 py-12">
      <Suspense>
        <AuthForm mode="sign-in" />
      </Suspense>
    </main>
  );
}
