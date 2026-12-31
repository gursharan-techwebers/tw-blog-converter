"use client";

import * as React from "react";
import { markSourceHtml } from "@/lib/source-marker";
import type { FirstH1Mode } from "@/types/conversion";

interface HtmlInputProps {
  sourceHtml: string;
  convertedSourceHtml: string;
  mode: "edit" | "marked";
  firstH1Mode: FirstH1Mode;
  onChange: (value: string) => void;
  onEdit: () => void;
  onConvert: () => void;
}

export function HtmlInput({
  sourceHtml,
  convertedSourceHtml,
  mode,
  firstH1Mode,
  onChange,
  onEdit,
  onConvert,
}: HtmlInputProps) {
  const diff = React.useMemo(
    () =>
      mode === "marked" && convertedSourceHtml
        ? markSourceHtml(convertedSourceHtml, firstH1Mode)
        : null,
    [mode, convertedSourceHtml, firstH1Mode]
  );

  const removedPct =
    diff && diff.totalChars > 0
      ? Math.round((100 * diff.removedChars) / diff.totalChars)
      : 0;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      onConvert();
    }
  };

  return (
    <>
      <div className="box-border flex min-h-[60px] flex-none items-center justify-between gap-2.5 py-2 pl-[clamp(14px,1.6vw,24px)] pr-2">
        <h2 className="m-0 text-[14px] font-semibold text-[#16161A]">
          Source
          {mode === "marked" && diff && (
            <span className="ml-1.5 font-normal text-[#62626C]">
              {removedPct}% removed
            </span>
          )}
        </h2>

        {mode === "marked" ? (
          <button
            type="button"
            onClick={onEdit}
            className="ghost-btn min-h-[44px] rounded-[10px] border-0 bg-transparent px-3.5 font-medium text-[#16161A]"
          >
            Edit
          </button>
        ) : (
          <button
            type="button"
            onClick={onConvert}
            disabled={!sourceHtml.trim()}
            className="ink-btn min-h-[44px] rounded-[10px] border-0 bg-[#16161A] px-[18px] font-medium text-white disabled:cursor-default disabled:bg-[#E9E9ED] disabled:text-[#5C5C66]"
          >
            Convert
          </button>
        )}
      </div>

      {mode === "marked" && diff ? (
        <div
          tabIndex={0}
          role="region"
          aria-label="Source with removed markup struck through"
          className="pane-scroll code-text px-[clamp(14px,1.6vw,24px)] pb-6 pt-1.5"
        >
          {diff.tokens.map((token, idx) => (
            <span
              key={idx}
              style={{
                color: token.removed
                  ? "#9A4A5C"
                  : token.isTag
                    ? "#067A57"
                    : "#16161A",
                textDecoration: token.removed ? "line-through" : "none",
              }}
            >
              {token.text}
            </span>
          ))}
        </div>
      ) : (
        <div className="pane-scroll edit-box mx-2.5 mb-2.5 overflow-hidden rounded-[12px] border border-[#D9D9E0] bg-white">
          <textarea
            aria-label="NeuronWriter HTML"
            value={sourceHtml}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            placeholder="Paste your NeuronWriter export here"
            className="code-text box-border block h-full min-h-[260px] w-full resize-none border-0 bg-transparent p-3.5 text-[#16161A]"
          />
        </div>
      )}
    </>
  );
}
