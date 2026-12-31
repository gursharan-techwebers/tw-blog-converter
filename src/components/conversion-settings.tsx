"use client";

import * as React from "react";
import { PRESET_LIST } from "@/config/formatting-presets";
import { formatNumber } from "@/lib/utils";
import type {
  ConversionOptions,
  FirstH1Mode,
  FormattingPresetId,
} from "@/types/conversion";

interface ConversionSettingsProps {
  options: ConversionOptions;
  onChange: (next: ConversionOptions) => void;
  editing: boolean;
  hasSource: boolean;
  sourceLength: number;
  onConvert: () => void;
}

const H1_OPTIONS: Array<{
  value: FirstH1Mode;
  label: string;
  help: string;
}> = [
  {
    value: "remove-first",
    label: "Remove",
    help: "WordPress already shows the post title",
  },
  {
    value: "convert-to-h2",
    label: "Make it H2",
    help: "Only the first H1 changes",
  },
  {
    value: "preserve",
    label: "Keep",
    help: "Headings stay exactly as they are",
  },
];

export function ConversionSettings({
  options,
  onChange,
  editing,
  hasSource,
  sourceLength,
  onConvert,
}: ConversionSettingsProps) {
  const activeHelp =
    H1_OPTIONS.find((item) => item.value === options.firstH1Mode)?.help ?? "";

  return (
    <div className="flex flex-col gap-3.5 border-t border-[#C5D4D1] px-[18px] pb-[18px] pt-4">
      <div role="group" aria-labelledby="h1-label" className="flex flex-col gap-2">
        <div className="flex flex-wrap justify-between gap-x-3 gap-y-0.5">
          <span id="h1-label" className="font-semibold text-[#10302F]">
            First H1
          </span>
          <span className="text-[14px] text-[#4A6361]">{activeHelp}</span>
        </div>

        <div className="grid grid-cols-3 gap-1 rounded-[10px] bg-[#E6EDEB] p-1">
          {H1_OPTIONS.map((item) => {
            const active = options.firstH1Mode === item.value;
            return (
              <button
                key={item.value}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  onChange({ ...options, firstH1Mode: item.value })
                }
                className="min-h-[44px] cursor-pointer rounded-[7px] border-0 px-1.5 font-semibold transition-colors"
                style={{
                  background: active ? "#0E3B3A" : "transparent",
                  color: active ? "#FFFFFF" : "#10302F",
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <label htmlFor="formatting-preset" className="font-semibold text-[#10302F]">
          Formatting
        </label>
        <select
          id="formatting-preset"
          value={options.presetId}
          onChange={(e) =>
            onChange({
              ...options,
              presetId: e.target.value as FormattingPresetId,
            })
          }
          className="h-[44px] min-w-0 flex-[0_1_240px] rounded-lg border border-[#9DB5B1] bg-white px-2.5 leading-normal text-[#10302F]"
        >
          {PRESET_LIST.map((preset) => (
            <option key={preset.id} value={preset.id}>
              Class-based tables
            </option>
          ))}
        </select>
      </div>

      {editing ? (
        <>
          {hasSource ? (
            <button
              type="button"
              onClick={onConvert}
              className="min-h-[52px] cursor-pointer rounded-lg border-0 bg-[#F6B73C] text-[17px] font-bold text-[#10302F] transition-colors hover:bg-[#EBB030]"
            >
              Convert
            </button>
          ) : (
            <button
              type="button"
              disabled
              className="min-h-[52px] cursor-default rounded-lg border border-dashed border-[#9DB5B1] bg-[#F4F7F6] text-[17px] font-semibold text-[#4A6361]"
            >
              Paste HTML to convert
            </button>
          )}
          <p className="m-0 text-center text-[14px] text-[#4A6361]">
            {sourceLength > 0
              ? `${formatNumber(sourceLength)} characters. Ctrl or ⌘ + Enter also converts.`
              : "Ctrl or ⌘ + Enter also converts."}
          </p>
        </>
      ) : (
        <button
          type="button"
          onClick={onConvert}
          className="min-h-[52px] cursor-pointer rounded-lg border-0 bg-[#F6B73C] text-[17px] font-bold text-[#10302F] transition-colors hover:bg-[#EBB030]"
        >
          Convert
        </button>
      )}
    </div>
  );
}
