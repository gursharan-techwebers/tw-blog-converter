import { getFormattingPreset } from "@/config/formatting-presets";
import { cleanFragment } from "@/lib/cleaner";
import { transformHeadings } from "@/lib/heading-transformer";
import { validateLinksAndImages } from "@/lib/link-validator";
import { parseHtmlToFragment } from "@/lib/parser";
import { sanitizeForPreview, sanitizeFragment } from "@/lib/sanitizer";
import { serializeFragment } from "@/lib/serializer";
import { transformTables } from "@/lib/table-transformer";
import { validateAndComputeStats } from "@/lib/validator";
import type {
  ConversionOptions,
  ConversionResult,
  ConversionWarning,
} from "@/types/conversion";

export function runConversionPipeline(
  sourceHtml: string,
  options: ConversionOptions
): ConversionResult {
  const preset = getFormattingPreset(options.presetId);
  const warnings: ConversionWarning[] = [];

  if (!sourceHtml.trim()) {
    return {
      sourceHtml,
      outputHtml: "",
      previewHtml: "",
      sharedCss: preset.sharedCss,
      warnings: [
        {
          id: "input-empty",
          severity: "info",
          category: "input",
          message: "Paste NeuronWriter HTML into the input panel to convert it.",
        },
      ],
      stats: {
        headings: 0,
        h1Count: 0,
        paragraphs: 0,
        tables: 0,
        links: 0,
        lists: 0,
        images: 0,
        blockquotes: 0,
        warnings: 0,
        sourceChars: 0,
        outputChars: 0,
      },
      convertedAt: new Date().toISOString(),
    };
  }

  // Step 1: Parse raw HTML into a detached DOM fragment
  const parsed = parseHtmlToFragment(sourceHtml);
  warnings.push(...parsed.detectedIssues);

  // Step 2: Sanitize DOM (remove scripts, iframes, event handlers, forbidden tags)
  const sanitized = sanitizeFragment(parsed.fragment);
  warnings.push(...sanitized.warnings);

  const workingFragment = sanitized.fragment;

  // Step 3: Validate links, mailto URLs, and images before unwrapping/cleaning
  const linkWarnings = validateLinksAndImages(workingFragment);
  warnings.push(...linkWarnings);

  // Step 4: Normalize redundant wrappers, editor metadata, inline styles, empty elements
  const cleanupWarnings = cleanFragment(workingFragment, preset);
  warnings.push(...cleanupWarnings);

  // Step 5: Apply selected first-H1 rule and flag questionable heading order
  const headingWarnings = transformHeadings(workingFragment, options.firstH1Mode);
  warnings.push(...headingWarnings);

  // Step 6: Apply reusable table class and responsive wrapper to every table
  const tableWarnings = transformTables(workingFragment, preset);
  warnings.push(...tableWarnings);

  // Step 7: Serialize cleaned DOM into formatted WordPress-ready HTML
  const outputHtml = serializeFragment(workingFragment);

  // Step 8: Validate resulting structure and compute statistics
  const { stats, extraWarnings } = validateAndComputeStats(
    workingFragment,
    preset,
    sourceHtml.length,
    outputHtml.length,
    warnings
  );
  const allWarnings = [...warnings, ...extraWarnings];
  const uniqueWarnings: ConversionWarning[] = [];
  const seenIds = new Set<string>();
  for (const w of allWarnings) {
    if (!seenIds.has(w.id)) {
      seenIds.add(w.id);
      uniqueWarnings.push(w);
    }
  }

  // Step 9: Run dedicated sanitization pass for preview rendering
  const previewHtml = sanitizeForPreview(outputHtml);

  return {
    sourceHtml,
    outputHtml,
    previewHtml,
    sharedCss: preset.sharedCss,
    warnings: uniqueWarnings,
    stats: {
      ...stats,
      warnings: uniqueWarnings.filter(
        (w) => w.severity === "warning" || w.severity === "error"
      ).length,
    },
    convertedAt: new Date().toISOString(),
  };
}

export function buildPreviewSrcDoc(sanitizedHtml: string, sharedCss: string): string {
  const safeBody = sanitizedHtml || `<p class="empty-note">Converted preview will appear here.</p>`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: http:; style-src 'unsafe-inline';">
<style>
  *, *::before, *::after {
    box-sizing: border-box;
  }
  html, body {
    margin: 0;
    padding: 0;
    background: #ffffff;
    color: #1f2928;
    font-family: "Schibsted Grotesk", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    font-size: 17px;
    line-height: 1.65;
    overflow-wrap: break-word;
    -webkit-font-smoothing: antialiased;
  }
  body {
    padding: clamp(20px, 3.5vw, 44px) clamp(18px, 4.5vw, 56px);
  }
  h1, h2, h3, h4, h5, h6 {
    color: #10302f;
    line-height: 1.25;
    font-weight: 700;
    letter-spacing: -0.01em;
    margin: 28px 0 12px;
  }
  h1:first-child, h2:first-child, h3:first-child, h4:first-child, p:first-child {
    margin-top: 0;
  }
  h1 { font-size: 36px; }
  h2 { font-size: 27px; }
  h3 { font-size: 22px; }
  h4 { font-size: 19px; }
  h5 { font-size: 17px; }
  h6 { font-size: 16px; }
  p { margin: 0 0 16px; }
  ul, ol { margin: 0 0 16px; padding-left: 1.5em; }
  li { margin: 0.35em 0; }
  li > ul, li > ol { margin-top: 0.3em; margin-bottom: 0.3em; }
  a { color: #0b5f5b; text-decoration: underline; text-underline-offset: 2px; }
  a:hover { color: #10302f; }
  blockquote {
    margin: 20px 0;
    padding: 4px 0 4px 20px;
    border-left: 3px solid #c5d4d1;
    color: #33504e;
    font-style: italic;
  }
  blockquote p:last-child { margin-bottom: 0; }
  code {
    background: #eff4f3;
    padding: 0.1em 0.35em;
    border-radius: 4px;
    font-size: 0.9em;
    font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  }
  pre {
    background: #f0f4f3;
    color: #10302f;
    padding: 14px 16px;
    border: 1px solid #c5d4d1;
    border-radius: 8px;
    overflow-x: auto;
    margin: 16px 0;
  }
  pre code {
    background: transparent;
    padding: 0;
    color: inherit;
  }
  img { max-width: 100%; height: auto; border-radius: 6px; }
  hr { border: 0; border-top: 1px solid #c5d4d1; margin: 24px 0; }
  figure { margin: 20px 0; }
  figcaption { font-size: 14px; color: #4a6361; margin-top: 6px; }
  .empty-note { color: #5a706e; font-style: italic; }

  /* Shared reusable WordPress table CSS */
  ${sharedCss}
</style>
</head>
<body>${safeBody}</body>
</html>`;
}
