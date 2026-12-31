"use client";

import * as React from "react";
import { buildPreviewSrcDoc } from "@/lib/conversion-pipeline";
import type { PreviewViewport } from "@/types/conversion";

interface ConversionPreviewProps {
  previewHtml: string;
  sharedCss: string;
  viewport: PreviewViewport;
  onViewportChange: (viewport: PreviewViewport) => void;
}

const WIDTH_OPTIONS: Array<{ id: PreviewViewport; label: string }> = [
  { id: "desktop", label: "Desktop" },
  { id: "mobile", label: "Mobile" },
];

export function ConversionPreview({
  previewHtml,
  sharedCss,
  viewport,
  onViewportChange,
}: ConversionPreviewProps) {
  const srcDoc = React.useMemo(
    () => buildPreviewSrcDoc(previewHtml, sharedCss),
    [previewHtml, sharedCss]
  );

  return (
    <div className="bg-[#F0F4F3]">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pl-[18px] pr-3 pt-2">
        <p className="m-0 text-[14px] text-[#4A6361]">
          Fonts and colors will follow your WordPress theme
        </p>
        <div role="group" aria-label="Preview width" className="flex gap-0.5">
          {WIDTH_OPTIONS.map((option) => {
            const active = viewport === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => onViewportChange(option.id)}
                className="min-h-[44px] cursor-pointer border-0 bg-transparent px-3 text-[14px] font-semibold"
                style={{
                  color: active ? "#10302F" : "#4A6361",
                  textDecoration: active ? "underline" : "none",
                  textUnderlineOffset: "6px",
                  textDecorationThickness: "2px",
                }}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-label="Article preview"
        className="box-border h-[500px] overflow-hidden px-[clamp(8px,1.4vw,18px)] pb-5 pt-2"
      >
        <div
          className="mx-auto box-border h-full w-full border border-[#D3DEDC] bg-white transition-[max-width] duration-200"
          style={{
            maxWidth: viewport === "mobile" ? "390px" : "820px",
          }}
        >
          <iframe
            title="Article preview"
            sandbox=""
            srcDoc={srcDoc}
            className="block h-full w-full border-0 bg-white"
          />
        </div>
      </div>
    </div>
  );
}
