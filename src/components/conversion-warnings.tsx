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
  const actionable = warnings.filter(
    (w) => w.severity === "warning" || w.severity === "error"
  );
  const count = actionable.length;
  const checkTitle = count
    ? `Check ${count} ${count === 1 ? "thing" : "things"} before you paste`
    : "Nothing to fix";

  const counts = [
    { label: "Headings", value: stats.headings },
    { label: "Links", value: stats.links },
    { label: "Tables", value: stats.tables },
    { label: "Lists", value: stats.lists },
    { label: "Images", value: stats.images },
  ];

  return (
    <div className="flex flex-wrap gap-x-9 gap-y-[18px] border-t border-[#C5D4D1] p-[18px]">
      <div className="min-w-0 flex-[1.6_1_320px]">
        <h2 className="m-0 mb-2.5 text-[17px] font-bold text-[#10302F]">
          {checkTitle}
        </h2>
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {actionable.map((item) => (
            <li key={item.id} className="flex gap-2.5">
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                aria-hidden="true"
                className="mt-px shrink-0"
              >
                <path
                  d="M10 2 L19 18 H1 Z"
                  fill="#F6B73C"
                  stroke="#F6B73C"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <path
                  d="M10 8 V12.5 M10 15.2 V15.3"
                  stroke="#10302F"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
              <span>
                <strong className="font-semibold text-[#10302F]">
                  {item.message}
                </strong>
                {item.details && (
                  <>
                    {" "}
                    <span className="text-[#4A6361]">{item.details}</span>
                  </>
                )}
              </span>
            </li>
          ))}
          {count === 0 && (
            <li className="text-[#4A6361]">
              Headings, links and tables all look fine.
            </li>
          )}
        </ul>
      </div>

      <div className="min-w-0 flex-[1_1_220px]">
        <h2 className="m-0 mb-2.5 text-[17px] font-bold text-[#10302F]">
          In the clean version
        </h2>
        <dl className="m-0 grid grid-cols-2 gap-x-6 gap-y-1">
          {counts.map((item) => (
            <div key={item.label} className="flex justify-between gap-2">
              <dt className="text-[#4A6361]">{item.label}</dt>
              <dd className="m-0 font-semibold tabular-nums text-[#10302F]">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
