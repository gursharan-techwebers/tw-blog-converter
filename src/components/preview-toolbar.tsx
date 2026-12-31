"use client";

import * as React from "react";
import type { OutputTab } from "@/types/conversion";

interface PreviewToolbarProps {
  activeTab: OutputTab;
  onTabChange: (tab: OutputTab) => void;
  copiedHtml: boolean;
  onCopyHtml: () => void;
}

const TABS: Array<{ id: Exclude<OutputTab, "source">; label: string }> = [
  { id: "preview", label: "Preview" },
  { id: "html", label: "HTML" },
  { id: "css", label: "Table CSS" },
];

export function PreviewToolbar({
  activeTab,
  onTabChange,
  copiedHtml,
  onCopyHtml,
}: PreviewToolbarProps) {
  return (
    <div className="box-border flex min-h-[64px] flex-wrap items-center justify-between gap-2.5 border-b border-[#C5D4D1] px-3 py-2.5">
      <div role="group" aria-label="Result view" className="flex gap-1">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={active}
              onClick={() => onTabChange(tab.id)}
              className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-lg border-0 px-3.5 font-semibold transition-colors"
              style={{
                background: active ? "#0E3B3A" : "transparent",
                color: active ? "#FFFFFF" : "#10302F",
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onCopyHtml}
        className="min-h-[48px] min-w-[148px] cursor-pointer rounded-lg border-0 bg-[#F6B73C] px-[22px] text-[16px] font-bold text-[#10302F] transition-colors hover:bg-[#EBB030]"
      >
        {copiedHtml ? "HTML copied" : "Copy HTML"}
      </button>
    </div>
  );
}
