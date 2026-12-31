"use client";

import * as React from "react";
import type { ConversionStats, ConversionWarning } from "@/types/conversion";

interface ConversionWarningsProps {
  warnings: ConversionWarning[];
  stats: ConversionStats;
}

export function ConversionWarnings({
  warnings,
  stats,
}: ConversionWarningsProps) {
  const [expanded, setExpanded] = React.useState(true);

  const actionable = warnings.filter(
    (w) => w.severity === "warning" || w.severity === "error"
  );
  const count = actionable.length;
  const checkTitle = count
    ? `${count} ${count === 1 ? "thing" : "things"} to check`
    : "";

  const counts = [
    { label: "headings", singular: "heading", n: stats.headings },
    { label: "links", singular: "link", n: stats.links },
    { label: "tables", singular: "table", n: stats.tables },
    { label: "lists", singular: "list", n: stats.lists },
    { label: "images", singular: "image", n: stats.images },
  ].filter((c) => c.n > 0);

  return (
    <div className="flex-none border-t border-[#E6E6EB]">
      {count > 0 && expanded && (
        <ul className="m-0 flex list-none flex-col gap-2 px-[clamp(14px,1.6vw,24px)] pb-1.5 pt-3.5">
          {actionable.map((item) => (
            <li key={item.id}>
              <strong className="font-semibold text-[#16161A]">
                {item.message}
              </strong>
              {item.details && (
                <>
                  {" "}
                  <span className="text-[#55555F]">{item.details}</span>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="box-border flex min-h-[64px] flex-wrap items-center justify-between gap-x-5 gap-y-1 py-2 pl-[clamp(6px,1.2vw,16px)] pr-[clamp(14px,1.6vw,24px)]">
        {count > 0 ? (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="ghost-btn flex min-h-[44px] items-center gap-[9px] rounded-[10px] border-0 bg-transparent px-3 font-medium text-[#16161A]"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <circle cx="8" cy="8" r="8" fill="#F2A900" />
              <path
                d="M8 4 V8.6 M8 11.4 V11.5"
                stroke="#16161A"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
            {checkTitle}
            <svg
              width="12"
              height="12"
              viewBox="0 0 12 12"
              fill="none"
              stroke="#62626C"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path
                d={expanded ? "M2.5 4.5 L6 8 L9.5 4.5" : "M2.5 7.5 L6 4 L9.5 7.5"}
              />
            </svg>
          </button>
        ) : (
          <p className="m-0 pl-3 font-medium text-[#067A57]">Ready to paste</p>
        )}

        <dl className="m-0 flex flex-wrap gap-x-[18px] gap-y-0.5 pl-3">
          {counts.map((item) => (
            <div key={item.label} className="flex flex-row-reverse gap-[5px]">
              <dt className="text-[#62626C]">
                {item.n === 1 ? item.singular : item.label}
              </dt>
              <dd className="m-0 font-medium tabular-nums text-[#16161A]">
                {item.n}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
