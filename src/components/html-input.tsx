"use client";

import * as React from "react";
import { markSourceHtml } from "@/lib/source-marker";
import { formatNumber } from "@/lib/utils";
import type { FirstH1Mode } from "@/types/conversion";

interface HtmlInputProps {
  sourceHtml: string;
  convertedSourceHtml: string;
  mode: "edit" | "marked";
  firstH1Mode: FirstH1Mode;
  onChange: (value: string) => void;
  onLoadSample: () => void;
  onEdit: () => void;
  onShortcutConvert: () => void;
}

export function HtmlInput({
  sourceHtml,
  convertedSourceHtml,
  mode,
  firstH1Mode,
  onChange,
  onLoadSample,
  onEdit,
  onShortcutConvert,
}: HtmlInputProps) {
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  const diff = React.useMemo(
    () =>
      mode === "marked" && convertedSourceHtml
        ? markSourceHtml(convertedSourceHtml, firstH1Mode)
        : null,
    [mode, convertedSourceHtml, firstH1Mode]
  );

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        onChange(text);
        textareaRef.current?.focus();
      }
    } catch {
      textareaRef.current?.focus();
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      onShortcutConvert();
    }
  };

  return (
    <div>
      <div className="box-border flex min-h-[64px] flex-wrap items-center justify-between gap-2 py-2.5 pl-[18px] pr-3">
        <h2 className="m-0 text-[17px] font-bold text-[#10302F]">
          NeuronWriter HTML
        </h2>

        {mode === "edit" ? (
          <div className="flex gap-1">
            <button
              type="button"
              onClick={onLoadSample}
              className="min-h-[44px] cursor-pointer rounded-lg border-0 bg-transparent px-3 font-semibold text-[#0B5F5B] transition-colors hover:bg-[#EFF4F3] hover:text-[#10302F]"
            >
              Use a sample
            </button>
            <button
              type="button"
              onClick={handlePaste}
              className="min-h-[44px] cursor-pointer rounded-lg border border-[#9DB5B1] bg-white px-4 font-semibold text-[#10302F] transition-colors hover:bg-[#EFF4F3]"
            >
              Paste
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onEdit}
            className="min-h-[44px] cursor-pointer rounded-lg border border-[#9DB5B1] bg-white px-4 font-semibold text-[#10302F] transition-colors hover:bg-[#EFF4F3]"
          >
            Edit source
          </button>
        )}
      </div>

      {mode === "marked" && diff ? (
        <>
          <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 bg-[#FBE6DA] px-[18px] py-[9px] text-[14px] text-[#7C2F0E]">
            <span>
              <s className="font-mono text-[13px]">Struck through</s> was removed
            </span>
            <span>
              {formatNumber(diff.removedChars)} of {formatNumber(diff.totalChars)}{" "}
              characters
            </span>
          </div>
          <div
            tabIndex={0}
            role="region"
            aria-label="Source with removed markup struck through"
            className="box-border h-[440px] overflow-auto whitespace-pre-wrap break-words bg-white px-[18px] py-4 font-mono text-[13px] leading-[1.75] [overflow-wrap:anywhere]"
          >
            {diff.tokens.map((token, idx) => (
              <span
                key={idx}
                style={{
                  color: token.removed
                    ? "#8A3410"
                    : token.isTag
                      ? "#0B5F5B"
                      : "#10302F",
                  background:
                    token.removed && token.text.trim()
                      ? "#FBE6DA"
                      : "transparent",
                  textDecoration: token.removed ? "line-through" : "none",
                }}
              >
                {token.text}
              </span>
            ))}
          </div>
        </>
      ) : (
        <>
          <label
            htmlFor="source-html-input"
            className="block bg-[#EFF4F3] px-[18px] py-[9px] text-[14px] text-[#3F5856]"
          >
            Paste the whole export, tables and all
          </label>
          <textarea
            ref={textareaRef}
            id="source-html-input"
            value={sourceHtml}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            placeholder={'<div data-pm-slice="1 1 []">…'}
            className="block h-[440px] w-full resize-none border-0 bg-white px-[18px] py-4 font-mono text-[13px] leading-[1.75] text-[#10302F] focus-visible:outline-offset-[-3px]"
          />
        </>
      )}
    </div>
  );
}
