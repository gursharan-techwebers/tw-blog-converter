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
    <>
      <p className="m-0 flex-none px-[clamp(14px,1.6vw,24px)] pt-1 text-[#55555F]">
        Paste this into the WordPress code editor.{" "}
        <span className="rounded-[4px] bg-[#D5F2E3] px-1.5 py-0.5 text-[#16161A]">
          Highlighted tags
        </span>{" "}
        were added for tables.
      </p>
      <div
        tabIndex={0}
        role="region"
        aria-label="Clean HTML"
        className="pane-scroll code-text px-[clamp(14px,1.6vw,24px)] pb-8 pt-3.5 text-[14px]"
      >
        {tokens.map((token, idx) => (
          <span
            key={idx}
            className={token.isTableClass ? "rounded-[4px]" : undefined}
            style={{
              color: token.isTag ? "#067A57" : "#16161A",
              background: token.isTableClass ? "#D5F2E3" : "transparent",
            }}
          >
            {token.text}
          </span>
        ))}
      </div>
    </>
  );
}
