"use client";

import { useState } from "react";

import type { PromptChoice } from "@/components/feedme/export-panel";
import { ResultView } from "@/components/feedme/result-view";
import type { Article } from "@/lib/convert/types";

import { DeleteButton } from "./delete-button";

export function SavedArticleView({ id, article }: { id: string; article: Article }) {
  const [prompt, setPrompt] = useState<PromptChoice>(null);
  const [custom, setCustom] = useState("");
  return (
    <ResultView
      article={article}
      prompt={prompt}
      custom={custom}
      onPromptChange={(p) => {
        setPrompt(p);
        if (p !== "custom") setCustom("");
      }}
      onCustomChange={setCustom}
      actions={<DeleteButton id={id} redirectTo="/saved" />}
    />
  );
}
