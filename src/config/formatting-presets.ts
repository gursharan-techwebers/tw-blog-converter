import type { FormattingPreset, FormattingPresetId } from "@/types/conversion";

export const SHARED_TABLE_CSS = `.blog-content-table-wrapper {
  width: 100%;
  overflow-x: auto;
  margin-bottom: 20px;
}

.blog-content-table {
  width: 100%;
  min-width: 500px;
  border-collapse: collapse;
  border: 1px solid #ddd;
}

.blog-content-table th,
.blog-content-table td {
  border: 1px solid #ddd;
  padding: 10px;
  text-align: left;
}

.blog-content-table th {
  font-weight: 600;
}`;

export const FORMATTING_PRESETS: Record<FormattingPresetId, FormattingPreset> = {
  "standard-class-based": {
    id: "standard-class-based",
    name: "Standard Class-Based",
    description:
      "Strips inline styles and editor attributes, applying reusable .blog-content-table classes.",
    stripInlineStyles: true,
    tableClass: "blog-content-table",
    tableWrapperClass: "blog-content-table-wrapper",
    sharedCss: SHARED_TABLE_CSS,
    futureClasses: [
      { className: ".blog-content-quote", purpose: "Custom blockquote appearance" },
      { className: ".blog-content-callout", purpose: "Reusable callout styling" },
    ],
  },
};

export const DEFAULT_PRESET_ID: FormattingPresetId = "standard-class-based";

export const PRESET_LIST: FormattingPreset[] = Object.values(FORMATTING_PRESETS);

export function getFormattingPreset(presetId: FormattingPresetId): FormattingPreset {
  return FORMATTING_PRESETS[presetId] ?? FORMATTING_PRESETS[DEFAULT_PRESET_ID];
}
