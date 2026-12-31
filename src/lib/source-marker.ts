import { isApprovedUrl } from "@/lib/link-validator";
import type { FirstH1Mode } from "@/types/conversion";

export interface SourceDiffToken {
  text: string;
  removed: boolean;
  isTag: boolean;
}

export interface SourceDiffResult {
  tokens: SourceDiffToken[];
  removedChars: number;
  totalChars: number;
}

const KEPT_ATTRS = new Set([
  "href",
  "src",
  "alt",
  "title",
  "target",
  "rel",
  "width",
  "height",
  "colspan",
  "rowspan",
  "scope",
  "headers",
  "start",
  "reversed",
  "cite",
  "lang",
  "dir",
  "span",
]);

const UNSAFE_BLOCK_TAGS = new Set([
  "script",
  "style",
  "iframe",
  "object",
  "embed",
  "form",
  "noscript",
  "template",
  "svg",
  "math",
  "canvas",
]);

const UNWRAPPED_WRAPPER_TAGS = new Set(["span", "font", "div"]);

export function markSourceHtml(
  src: string,
  firstH1Mode: FirstH1Mode
): SourceDiffResult {
  const tokens: SourceDiffToken[] = [];
  let inFirstH1 = false;
  let seenFirstH1 = false;
  let unsafeBlockTag = "";

  const push = (text: string, removed: boolean, isTag = false) => {
    if (!text) return;
    tokens.push({ text, removed, isTag });
  };

  const parts = src.match(/<[^>]+>|[^<]+|</g) ?? [];

  for (const part of parts) {
    const tagMatch = /^<(\/?)([a-zA-Z][a-zA-Z0-9-]*)/.exec(part);
    const name = tagMatch ? tagMatch[2].toLowerCase() : "";
    const isClose = Boolean(tagMatch && tagMatch[1]);

    if (unsafeBlockTag) {
      push(part, true, Boolean(tagMatch));
      if (isClose && name === unsafeBlockTag) {
        unsafeBlockTag = "";
      }
      continue;
    }

    if (tagMatch && !isClose && UNSAFE_BLOCK_TAGS.has(name)) {
      const selfClosing = /\/>\s*$/.test(part) || name === "embed";
      if (!selfClosing) {
        unsafeBlockTag = name;
      }
      push(part, true, true);
      continue;
    }

    if (firstH1Mode === "remove-first" && name === "h1" && !isClose && !seenFirstH1) {
      inFirstH1 = true;
      seenFirstH1 = true;
    }
    if (inFirstH1) {
      push(part, true, Boolean(tagMatch));
      if (name === "h1" && isClose) {
        inFirstH1 = false;
      }
      continue;
    }

    if (!tagMatch) {
      push(part, false, false);
      continue;
    }

    // Preserve valid table wrapper class markers if present
    const isTableWrapperDiv =
      name === "div" && /class\s*=\s*["'][^"']*blog-content-table-wrapper[^"']*["']/i.test(part);
    if (UNWRAPPED_WRAPPER_TAGS.has(name) && !isTableWrapperDiv) {
      push(part, true, true);
      continue;
    }

    // Mark stripped attributes inside kept tags
    let cursor = 0;
    const attrRegex = /\s+([a-zA-Z_:][\w.:-]*)(\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
    let attrMatch: RegExpExecArray | null;

    while ((attrMatch = attrRegex.exec(part)) !== null) {
      const rawAttr = attrMatch[0];
      const attrName = attrMatch[1].toLowerCase();
      const attrValue = attrMatch[3] ?? attrMatch[4] ?? attrMatch[5] ?? "";

      const isTableClass =
        attrName === "class" && /\bblog-content-table(?:-wrapper)?\b/.test(attrValue);
      const isDirLtr = attrName === "dir" && attrValue.toLowerCase() === "ltr";
      const isUnsafeHref =
        attrName === "href" && attrValue.trim() !== "" && !isApprovedUrl(attrValue, true);
      const isUnsafeSrc =
        attrName === "src" && attrValue.trim() !== "" && !isApprovedUrl(attrValue, false);

      const keep =
        (KEPT_ATTRS.has(attrName) || isTableClass) &&
        !isDirLtr &&
        !isUnsafeHref &&
        !isUnsafeSrc;

      if (keep) continue;

      if (attrMatch.index > cursor) {
        push(part.slice(cursor, attrMatch.index), false, true);
      }
      push(rawAttr, true, true);
      cursor = attrMatch.index + rawAttr.length;
    }

    if (cursor < part.length) {
      push(part.slice(cursor), false, true);
    }
  }

  // Mark empty <p>...</p> pairs as removed
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].removed || !/^<p\b/i.test(tokens[i].text)) continue;
    let j = i + 1;
    let hasContent = false;
    while (j < tokens.length) {
      const tk = tokens[j];
      if (!tk.removed && /^<\/p\s*>$/i.test(tk.text)) break;
      if (!tk.removed) {
        const stripped = tk.text
          .replace(/&nbsp;/gi, "")
          .replace(/[\s\u00A0\u200B-\u200D\uFEFF]+/g, "");
        if (stripped.length > 0 && !/^<br\s*\/?>$/i.test(tk.text)) {
          hasContent = true;
          break;
        }
      }
      j += 1;
    }
    if (!hasContent && j < tokens.length && /^<\/p\s*>$/i.test(tokens[j].text)) {
      for (let k = i; k <= j; k++) {
        tokens[k].removed = true;
      }
    }
  }

  // Mark removed <strong>/<b> tags (keep only valid colon-delimited lead-in labels)
  const leadInBlockStart = /^<(?:p|li|dd|figcaption)\b/i;
  for (let i = 0; i < tokens.length; i++) {
    const tk = tokens[i];
    if (tk.removed || !/^<(?:strong|b)\b/i.test(tk.text)) continue;

    // Find matching closing tag
    let depth = 1;
    let closeIdx = -1;
    let innerText = "";
    let containsLink = false;
    for (let j = i + 1; j < tokens.length; j++) {
      const cur = tokens[j];
      if (!cur.removed && /^<(?:strong|b)\b/i.test(cur.text)) {
        depth += 1;
      } else if (!cur.removed && /^<\/(?:strong|b)\s*>$/i.test(cur.text)) {
        depth -= 1;
        if (depth === 0) {
          closeIdx = j;
          break;
        }
      } else if (!cur.removed) {
        if (/^<a\b/i.test(cur.text)) containsLink = true;
        if (!cur.isTag) innerText += cur.text;
      }
    }

    if (closeIdx === -1) {
      tk.removed = true;
      continue;
    }

    // Check if immediately after a lead-in block open tag (ignoring removed tags and whitespace)
    let prevIdx = i - 1;
    while (
      prevIdx >= 0 &&
      (tokens[prevIdx].removed ||
        (!tokens[prevIdx].isTag && tokens[prevIdx].text.trim() === ""))
    ) {
      prevIdx -= 1;
    }
    const atLeadInBlockStart =
      prevIdx >= 0 && leadInBlockStart.test(tokens[prevIdx].text);

    // Check if label ends with ':' (inside the tag or immediately following it)
    const nextToken = tokens[closeIdx + 1];
    const trimmedInner = innerText.trim();
    const hasColonInside = /:\s*$/.test(trimmedInner);
    const hasColonRightAfter = Boolean(
      nextToken && !nextToken.removed && !nextToken.isTag && /^\s*:/.test(nextToken.text)
    );
    const labelBody = hasColonInside ? trimmedInner.slice(0, -1).trim() : trimmedInner;
    const isValidLabel =
      !containsLink &&
      atLeadInBlockStart &&
      (hasColonInside || hasColonRightAfter) &&
      labelBody.length >= 2 &&
      labelBody.length <= 80 &&
      /[A-Za-z]/.test(labelBody) &&
      !/[?!]|\.\s/.test(labelBody);

    if (!isValidLabel) {
      tk.removed = true;
      tokens[closeIdx].removed = true;
    }
  }

  const removedChars = tokens.reduce(
    (sum, t) => sum + (t.removed ? t.text.length : 0),
    0
  );

  return {
    tokens,
    removedChars,
    totalChars: src.length,
  };
}
