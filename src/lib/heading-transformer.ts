import type { ConversionWarning, FirstH1Mode } from "@/types/conversion";

export function transformHeadings(
  fragment: DocumentFragment,
  firstH1Mode: FirstH1Mode
): ConversionWarning[] {
  const warnings: ConversionWarning[] = [];
  const h1Elements = Array.from(fragment.querySelectorAll("h1"));

  if (h1Elements.length > 0) {
    const firstH1 = h1Elements[0];
    const h1Text = (firstH1.textContent ?? "").trim();

    if (firstH1Mode === "remove-first") {
      firstH1.remove();
      warnings.push({
        id: "heading-first-h1-removed",
        severity: "info",
        category: "heading",
        count: 1,
        message: h1Text
          ? `Removed the first H1 ("${truncate(h1Text, 60)}") because WordPress manages the post title separately.`
          : "Removed the first H1 because WordPress manages the post title separately.",
      });
    } else if (firstH1Mode === "convert-to-h2") {
      const h2 = document.createElement("h2");
      while (firstH1.firstChild) {
        h2.appendChild(firstH1.firstChild);
      }
      firstH1.replaceWith(h2);
      warnings.push({
        id: "heading-first-h1-converted",
        severity: "info",
        category: "heading",
        count: 1,
        message: h1Text
          ? `Converted the first H1 ("${truncate(h1Text, 60)}") to an H2.`
          : "Converted the first H1 to an H2.",
      });
    }
  }

  // Validate resulting heading structure without rewriting levels
  const headings = Array.from(fragment.querySelectorAll("h1, h2, h3, h4, h5, h6"));
  const remainingH1s = headings.filter((el) => el.tagName.toLowerCase() === "h1");

  if (remainingH1s.length > 1) {
    warnings.push({
      id: "heading-multiple-h1",
      severity: "warning",
      category: "heading",
      count: remainingH1s.length,
      message: `${remainingH1s.length} H1 headings remain in the converted HTML. Most WordPress posts should have only one H1 (the post title).`,
    });
  } else if (remainingH1s.length === 1 && firstH1Mode !== "preserve") {
    warnings.push({
      id: "heading-extra-h1",
      severity: "warning",
      category: "heading",
      count: 1,
      message:
        "An additional H1 heading remains in the article body. Only the first H1 is modified automatically.",
    });
  }

  let prevLevel = 0;
  let skippedLevelsCount = 0;
  const skippedExamples: string[] = [];

  for (let i = 0; i < headings.length; i++) {
    const level = parseInt(headings[i].tagName.charAt(1), 10);
    if (i === 0 && level > 2 && firstH1Mode !== "preserve") {
      warnings.push({
        id: "heading-starts-deep",
        severity: "warning",
        category: "heading",
        message: `The first heading in the output is H${level}. Consider starting body sections at H2 for clear document hierarchy.`,
      });
    } else if (prevLevel > 0 && level > prevLevel + 1) {
      skippedLevelsCount += 1;
      if (skippedExamples.length < 3) {
        const text = truncate((headings[i].textContent ?? "").trim(), 32);
        skippedExamples.push(`H${prevLevel} → H${level}${text ? ` ("${text}")` : ""}`);
      }
    }
    prevLevel = level;
  }

  if (skippedLevelsCount > 0) {
    warnings.push({
      id: "heading-skipped-levels",
      severity: "warning",
      category: "heading",
      count: skippedLevelsCount,
      message: `Detected ${skippedLevelsCount} skipped heading level${skippedLevelsCount === 1 ? "" : "s"} in the hierarchy.`,
      details: skippedExamples.join("; "),
    });
  }

  return warnings;
}

function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 1)}…`;
}
