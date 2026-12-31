"use client";

import * as React from "react";

interface CssOutputProps {
  css: string;
  copied: boolean;
  onCopy: () => void;
}

export function CssOutput({ css, copied, onCopy }: CssOutputProps) {
  return (
    <div className="box-border flex h-[552px] flex-wrap content-start overflow-auto bg-white">
      <div className="flex flex-[1_1_280px] flex-col gap-3.5 pb-5 pl-[18px] pr-6 pt-6">
        <h2 className="m-0 text-[24px] font-bold leading-[1.2] tracking-[-0.015em] text-[#10302F]">
          Add this once to each website
        </h2>
        <p className="m-0 text-[#33504E]">
          The converted tables only carry class names. This CSS gives those
          classes their borders, spacing and sideways scrolling on phones.
        </p>
        <ol className="m-0 flex flex-col gap-2 pl-5 text-[#10302F]">
          <li>Copy the CSS.</li>
          <li>
            Paste it into the Additional CSS box in WordPress, or your
            theme&apos;s stylesheet.
          </li>
          <li>Save. Every table you convert later picks it up.</li>
        </ol>
        <button
          type="button"
          onClick={onCopy}
          className="min-h-[48px] cursor-pointer self-start rounded-lg border border-[#0E3B3A] bg-white px-5 text-[16px] font-semibold text-[#10302F] transition-colors hover:bg-[#EFF4F3]"
        >
          {copied ? "CSS copied" : "Copy CSS"}
        </button>
      </div>

      <div className="min-w-0 flex-[1.3_1_320px] box-border whitespace-pre-wrap break-words bg-[#F0F4F3] px-[18px] py-6 font-mono text-[13.5px] leading-[1.6] text-[#10302F] [overflow-wrap:anywhere]">
        {css}
      </div>
    </div>
  );
}
