import type {
  ConversionStats,
  ConversionWarning,
  FormattingPreset,
} from "@/types/conversion";

export function validateAndComputeStats(
  fragment: DocumentFragment,
  preset: FormattingPreset,
  sourceChars: number,
  outputChars: number,
  existingWarnings: ConversionWarning[]
): { stats: ConversionStats; extraWarnings: ConversionWarning[] } {
  const extraWarnings: ConversionWarning[] = [];

  const headings = fragment.querySelectorAll("h1, h2, h3, h4, h5, h6").length;
  const h1Count = fragment.querySelectorAll("h1").length;
  const paragraphs = fragment.querySelectorAll("p").length;
  const tables = fragment.querySelectorAll("table").length;
  const links = fragment.querySelectorAll("a[href]").length;
  const lists = fragment.querySelectorAll("ul, ol").length;
  const images = fragment.querySelectorAll("img").length;
  const blockquotes = fragment.querySelectorAll("blockquote").length;

  // Verify no inline styles remain when preset strips them
  if (preset.stripInlineStyles) {
    const remainingStyled = fragment.querySelectorAll("[style]").length;
    if (remainingStyled > 0) {
      extraWarnings.push({
        id: "validate-remaining-styles",
        severity: "warning",
        category: "style",
        count: remainingStyled,
        message: `${remainingStyled} element${remainingStyled === 1 ? "" : "s"} still contain inline style attributes after conversion.`,
      });
    }
  }

  // Warn if source had text/markup but result is empty
  if (sourceChars > 0 && outputChars === 0) {
    extraWarnings.push({
      id: "validate-empty-output",
      severity: "warning",
      category: "input",
      message:
        "No supported content remained after cleanup. Check whether the pasted HTML contained only unsupported tags or empty markup.",
    });
  }

  // Check tables received class and wrapper
  if (tables > 0) {
    const unwrappedTables = Array.from(fragment.querySelectorAll("table")).filter(
      (table) =>
        !table.classList.contains(preset.tableClass) ||
        !table.parentElement?.classList.contains(preset.tableWrapperClass)
    );
    if (unwrappedTables.length > 0) {
      extraWarnings.push({
        id: "validate-table-wrapper",
        severity: "warning",
        category: "table",
        count: unwrappedTables.length,
        message: `${unwrappedTables.length} table${unwrappedTables.length === 1 ? "" : "s"} could not be automatically wrapped with .${preset.tableWrapperClass}.`,
      });
    }
  }

  const allWarnings = [...existingWarnings, ...extraWarnings];

  const stats: ConversionStats = {
    headings,
    h1Count,
    paragraphs,
    tables,
    links,
    lists,
    images,
    blockquotes,
    warnings: allWarnings.filter((w) => w.severity === "warning" || w.severity === "error").length,
    sourceChars,
    outputChars,
  };

  return { stats, extraWarnings };
}
