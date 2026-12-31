export type FirstH1Mode = "remove-first" | "convert-to-h2" | "preserve";

export type FormattingPresetId = "standard-class-based";

export type PreviewViewport = "desktop" | "mobile";

export type OutputTab = "preview" | "html" | "source" | "css";

export type WarningSeverity = "info" | "warning" | "error";

export type WarningCategory =
  | "security"
  | "markup"
  | "heading"
  | "link"
  | "image"
  | "table"
  | "style"
  | "input";

export interface ConversionWarning {
  id: string;
  severity: WarningSeverity;
  category: WarningCategory;
  message: string;
  count?: number;
  details?: string;
}

export interface ConversionOptions {
  firstH1Mode: FirstH1Mode;
  presetId: FormattingPresetId;
}

export interface ConversionStats {
  headings: number;
  h1Count: number;
  paragraphs: number;
  tables: number;
  links: number;
  lists: number;
  images: number;
  blockquotes: number;
  warnings: number;
  sourceChars: number;
  outputChars: number;
}

export interface ConversionResult {
  sourceHtml: string;
  outputHtml: string;
  previewHtml: string;
  sharedCss: string;
  warnings: ConversionWarning[];
  stats: ConversionStats;
  convertedAt: string;
}

export interface FormattingPreset {
  id: FormattingPresetId;
  name: string;
  description: string;
  stripInlineStyles: boolean;
  tableClass: string;
  tableWrapperClass: string;
  sharedCss: string;
  // Extensible class slots for future versions (blockquote, callout)
  futureClasses: Array<{
    className: string;
    purpose: string;
  }>;
}
