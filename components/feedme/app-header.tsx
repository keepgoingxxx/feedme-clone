import { FileTextIcon } from "lucide-react";

import { ThemeToggle } from "./theme-toggle";

export function AppHeader() {
  return (
    <header className="sticky top-0 z-20 border-b bg-background/85 backdrop-blur">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-2.5">
        <div className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
          <span className="grid size-7 place-items-center rounded-md bg-primary text-primary-foreground">
            <FileTextIcon className="size-4" />
          </span>
          feedme
          <small className="text-[13px] font-normal text-muted-foreground">URL → Markdown</small>
        </div>
        <ThemeToggle />
      </div>
    </header>
  );
}
