"use client";

import * as React from "react";

interface HtmlOutputProps {
  html: string;
}

export function HtmlOutput({ html }: HtmlOutputProps) {
  const tokens = React.useMemo(() => {
    const parts = html.match(/<[^>]+>|[^<]+/g) ?? [];
    return parts.map((text) => ({
      text,
      isTag: text.startsWith("<"),
      isTableClass: text.includes("blog-content-"),
    }));
  }, [html]);

  return (
    <div>
      <p className="m-0 bg-[#E3F1EC] px-[18px] py-[11px] text-[14px] text-[#10302F]">
        In WordPress, switch the post to the code editor and paste this there.{" "}
        <span className="rounded-[3px] bg-[#BFE3D6] px-[5px] py-px">
          Shaded tags
        </span>{" "}
        were added for tables.
      </p>
      <div
        tabIndex={0}
        role="region"
        aria-label="Clean HTML"
        className="box-border h-[505px] overflow-auto whitespace-pre-wrap break-words bg-white p-[18px] font-mono text-[13.5px] leading-[1.75] [overflow-wrap:anywhere]"
      >
        {tokens.map((token, idx) => (
          <span
            key={idx}
            style={{
              color: token.isTag ? "#0B5F5B" : "#10302F",
              background: token.isTableClass ? "#BFE3D6" : "transparent",
            }}
          >
            {token.text}
          </span>
        ))}
      </div>
    </div>
  );
}
