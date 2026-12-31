import type { ConversionWarning } from "@/types/conversion";

export interface ParseResult {
  fragment: DocumentFragment;
  detectedIssues: ConversionWarning[];
  hadFullDocument: boolean;
}

const MALFORMED_PATTERNS: Array<{ regex: RegExp; message: string }> = [
  {
    regex: /<table\b(?![\s\S]*<\/table>)/i,
    message: "Unclosed <table> tag detected. Browser parsing repaired the structure where possible.",
  },
  {
    regex: /<(ul|ol)\b(?![\s\S]*<\/\1>)/i,
    message: "Unclosed list tag detected. Browser parsing repaired the list structure where possible.",
  },
  {
    regex: /<a\b(?![\s\S]*<\/a>)/i,
    message: "Unclosed <a> link tag detected. Please verify links in the preview.",
  },
];

export function parseHtmlToFragment(rawHtml: string): ParseResult {
  const detectedIssues: ConversionWarning[] = [];
  const trimmed = rawHtml.trim();

  if (!trimmed) {
    return {
      fragment: document.createDocumentFragment(),
      detectedIssues,
      hadFullDocument: false,
    };
  }

  for (const pattern of MALFORMED_PATTERNS) {
    if (pattern.regex.test(trimmed)) {
      detectedIssues.push({
        id: `parse-${detectedIssues.length + 1}`,
        severity: "warning",
        category: "markup",
        message: pattern.message,
      });
    }
  }

  const hadFullDocument = /<html\b|<body\b|<head\b/i.test(trimmed);
  const parser = new DOMParser();
  const doc = parser.parseFromString(trimmed, "text/html");

  const fragment = document.createDocumentFragment();
  const nodes = Array.from(doc.body.childNodes);
  for (const node of nodes) {
    fragment.appendChild(document.importNode(node, true));
  }

  return {
    fragment,
    detectedIssues,
    hadFullDocument,
  };
}
