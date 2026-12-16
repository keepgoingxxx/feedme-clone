"use client";

import { ArrowRightIcon, Link2Icon, Loader2Icon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { cn } from "@/lib/utils";

type Props = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onClear: () => void;
  busy: boolean;
  error: string | null;
  showClear: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
};

export function UrlComposer({ value, onChange, onSubmit, onClear, busy, error, showClear, inputRef }: Props) {
  return (
    <form
      noValidate
      className="mx-auto w-full max-w-2xl"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <label htmlFor="url" className="sr-only">
        웹 페이지 URL
      </label>
      <InputGroup
        className={cn(
          "h-auto rounded-3xl bg-card p-1.5 shadow-sm max-sm:flex-wrap",
          error && "border-destructive ring-3 ring-destructive/20"
        )}
        data-invalid={error ? "true" : undefined}
      >
        <InputGroupAddon>
          <Link2Icon />
        </InputGroupAddon>
        <InputGroupInput
          id="url"
          ref={inputRef}
          type="url"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          placeholder="https://example.com/article"
          className="h-10 text-[15px] max-sm:w-auto max-sm:basis-[calc(100%-5rem)]"
          value={value}
          readOnly={busy}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "url-error" : undefined}
          onChange={(e) => onChange(e.target.value)}
        />
        {showClear && (
          <InputGroupAddon align="inline-end">
            <InputGroupButton size="icon-xs" aria-label="지우기" title="지우기" onClick={onClear}>
              <XIcon />
            </InputGroupButton>
          </InputGroupAddon>
        )}
        <Button
          type="submit"
          disabled={busy}
          className="order-last h-10 rounded-2xl px-4 max-sm:w-full"
        >
          {busy ? "변환 중" : "변환"}
          {busy ? <Loader2Icon className="animate-spin" /> : <ArrowRightIcon />}
        </Button>
      </InputGroup>
      {error && (
        <p id="url-error" role="alert" className="mt-2.5 text-center text-[13px] text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
