"use client";

import * as React from "react";

interface CssOutputProps {
  css: string;
  copied: boolean;
  onCopy: () => void;
}

export function CssOutput({ css, copied, onCopy }: CssOutputProps) {
  return (
    <div className="pane-scroll flex flex-wrap content-start gap-x-10 gap-y-7 px-[clamp(14px,1.6vw,24px)] pb-8 pt-6">
      <div className="flex-[1_1_260px]">
        <h2 className="m-0 text-balance text-[28px] font-semibold leading-[1.12] tracking-[-0.035em] text-[#16161A]">
          Add this once to each website
        </h2>
        <p className="mt-3.5 text-[15px] text-[#55555F]">
          Converted tables only carry class names. This CSS gives them borders,
          spacing and sideways scrolling on phones.
        </p>
        <p className="mt-3 text-[15px] text-[#55555F]">
          Paste it into Additional CSS in WordPress, or your theme&apos;s
          stylesheet. Later tables pick it up automatically.
        </p>
        <button
          type="button"
          onClick={onCopy}
          className="ghost-btn mt-5 min-h-[44px] rounded-[10px] border border-[#C9C9D2] bg-white px-[18px] font-medium text-[#16161A]"
        >
          {copied ? "CSS copied" : "Copy CSS"}
        </button>
      </div>

      <div className="code-text box-border min-w-0 flex-[1.4_1_300px] rounded-[14px] bg-[#F5F5F7] px-[22px] py-5 leading-[1.65] text-[#16161A]">
        {css}
      </div>
    </div>
  );
}
