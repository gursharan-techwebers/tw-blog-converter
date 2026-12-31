"use client";

import * as React from "react";
import type { OutputTab, PreviewViewport } from "@/types/conversion";

interface PreviewToolbarProps {
  activeTab: OutputTab;
  onTabChange: (tab: OutputTab) => void;
  viewport: PreviewViewport;
  onViewportChange: (viewport: PreviewViewport) => void;
}

const TABS: Array<{ id: OutputTab; label: string }> = [
  { id: "preview", label: "Preview" },
  { id: "html", label: "HTML" },
  { id: "css", label: "Table CSS" },
];

const WIDTH_BUTTONS: Array<{ id: PreviewViewport; label: string; d: string }> = [
  {
    id: "desktop",
    label: "Desktop width",
    d: "M2.5 4 H17.5 V13.5 H2.5 Z M7 17 H13",
  },
  {
    id: "mobile",
    label: "Phone width",
    d: "M6 2.5 H14 V17.5 H6 Z M9.2 15 H10.8",
  },
];

export function PreviewToolbar({
  activeTab,
  onTabChange,
  viewport,
  onViewportChange,
}: PreviewToolbarProps) {
  return (
    <div className="box-border flex min-h-[60px] flex-none flex-wrap items-center justify-between gap-2 px-[clamp(10px,1.6vw,24px)] py-2">
      <div
        role="group"
        aria-label="Result view"
        className="flex gap-0.5 rounded-[10px] bg-[#F0F0F3] p-[3px]"
      >
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={active}
              onClick={() => onTabChange(tab.id)}
              className="min-h-[38px] whitespace-nowrap rounded-[8px] border-0 px-4 font-medium transition-all"
              style={{
                background: active ? "#FFFFFF" : "transparent",
                color: active ? "#16161A" : "#5C5C66",
                boxShadow: active ? "0 1px 3px rgba(22, 22, 26, 0.16)" : "none",
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "preview" && (
        <div
          role="group"
          aria-label="Preview width"
          className="desktop-only flex gap-0.5"
        >
          {WIDTH_BUTTONS.map((btn) => {
            const active = viewport === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                aria-pressed={active}
                aria-label={btn.label}
                title={btn.label}
                onClick={() => onViewportChange(btn.id)}
                className="ghost-btn flex h-[44px] w-[44px] items-center justify-center rounded-[10px] border-0 bg-transparent transition-colors"
                style={{ color: active ? "#16161A" : "#8A8A95" }}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={btn.d} />
                </svg>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
