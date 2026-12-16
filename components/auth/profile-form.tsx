"use client";

import { useActionState } from "react";

import { updateProfile, type UpdateProfileState } from "@/app/settings/actions";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const initialState: UpdateProfileState = { status: "idle" };

export function ProfileForm({ email, displayName }: { email: string; displayName: string }) {
  const [state, action, pending] = useActionState(updateProfile, initialState);

  return (
    <form action={action}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="email">이메일</FieldLabel>
          <Input id="email" value={email} readOnly disabled />
        </Field>
        <Field>
          <FieldLabel htmlFor="display_name">표시 이름</FieldLabel>
          <Input id="display_name" name="display_name" defaultValue={displayName} maxLength={50} />
          {state.status === "success" && <FieldDescription role="status">{state.message}</FieldDescription>}
          {state.status === "error" && <FieldError>{state.message}</FieldError>}
        </Field>
        <Button type="submit" disabled={pending}>
          {pending ? "저장 중..." : "저장"}
        </Button>
      </FieldGroup>
    </form>
  );
}
