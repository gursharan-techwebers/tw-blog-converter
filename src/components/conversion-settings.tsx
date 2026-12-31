"use client";

import * as React from "react";
import { PRESET_LIST } from "@/config/formatting-presets";
import type {
  ConversionOptions,
  FirstH1Mode,
  FormattingPresetId,
} from "@/types/conversion";

interface H1SegmentedProps {
  labelId: string;
  value: FirstH1Mode;
  onChange: (mode: FirstH1Mode) => void;
  trackColor?: string;
}

const H1_OPTIONS: Array<{ value: FirstH1Mode; label: string }> = [
  { value: "remove-first", label: "Remove" },
  { value: "convert-to-h2", label: "To H2" },
  { value: "preserve", label: "Keep" },
];

export function H1Segmented({
  labelId,
  value,
  onChange,
  trackColor = "#ECECF0",
}: H1SegmentedProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
      <span id={labelId} className="text-[#55555F]">
        First H1
      </span>
      <div
        role="group"
        aria-labelledby={labelId}
        className="flex gap-0.5 rounded-[10px] p-[3px]"
        style={{ background: trackColor }}
      >
        {H1_OPTIONS.map((item) => {
          const active = value === item.value;
          return (
            <button
              key={item.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(item.value)}
              className="min-h-[38px] whitespace-nowrap rounded-[8px] border-0 px-3 font-medium transition-all"
              style={{
                background: active ? "#FFFFFF" : "transparent",
                color: active ? "#16161A" : "#5C5C66",
                boxShadow: active ? "0 1px 3px rgba(22, 22, 26, 0.16)" : "none",
              }}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface ConversionSettingsProps {
  options: ConversionOptions;
  onChange: (next: ConversionOptions) => void;
}

export function ConversionSettings({
  options,
  onChange,
}: ConversionSettingsProps) {
  return (
    <div className="flex flex-none flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[#E6E6EB] px-[clamp(14px,1.6vw,24px)] py-2.5">
      <H1Segmented
        labelId="h1-pane-label"
        value={options.firstH1Mode}
        onChange={(firstH1Mode) => onChange({ ...options, firstH1Mode })}
        trackColor="#ECECF0"
      />
      <select
        aria-label="Formatting preset"
        value={options.presetId}
        onChange={(e) =>
          onChange({
            ...options,
            presetId: e.target.value as FormattingPresetId,
          })
        }
        className="min-h-[44px] min-w-0 rounded-[10px] border-0 bg-transparent px-1.5 font-medium text-[#16161A] hover:bg-[#F0F0F3]"
      >
        {PRESET_LIST.map((preset) => (
          <option key={preset.id} value={preset.id}>
            Class-based tables
          </option>
        ))}
      </select>
    </div>
  );
}
