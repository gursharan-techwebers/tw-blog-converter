import type { ConversionWarning, FormattingPreset } from "@/types/conversion";

const BLOCK_TAGS = new Set([
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
  "div",
  "ul",
  "ol",
  "li",
  "dl",
  "dt",
  "dd",
  "table",
  "thead",
  "tbody",
  "tfoot",
  "tr",
  "blockquote",
  "pre",
  "hr",
  "figure",
  "figcaption",
]);

const NESTABLE_INLINE_DUPLICATES = new Set([
  "strong",
  "em",
  "u",
  "s",
  "del",
  "ins",
  "small",
  "mark",
  "code",
  "sub",
  "sup",
]);

const EMPTY_REMOVABLE_TAGS = new Set([
  "p",
  "div",
  "span",
  "strong",
  "em",
  "u",
  "s",
  "del",
  "ins",
  "small",
  "mark",
  "code",
  "sub",
  "sup",
  "abbr",
  "cite",
  "blockquote",
  "ul",
  "ol",
  "dl",
  "figure",
  "figcaption",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
]);

const PRESERVED_MEDIA_TAGS = new Set(["img", "hr"]);

const ZERO_WIDTH_AND_SPACE = /[\s\u00A0\u200B\u200C\u200D\uFEFF]+/g;

function isEffectivelyEmpty(el: Element): boolean {
  if (el.querySelector(Array.from(PRESERVED_MEDIA_TAGS).join(","))) {
    return false;
  }
  const text = (el.textContent ?? "").replace(ZERO_WIDTH_AND_SPACE, "");
  return text.length === 0;
}

function unwrapElement(el: Element): void {
  const parent = el.parentNode;
  if (!parent) return;
  while (el.firstChild) {
    parent.insertBefore(el.firstChild, el);
  }
  parent.removeChild(el);
}

function collectReferencedAnchorIds(fragment: DocumentFragment): Set<string> {
  const ids = new Set<string>();
  fragment.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    const href = anchor.getAttribute("href");
    if (href && href.length > 1) {
      ids.add(href.slice(1));
    }
  });
  return ids;
}

function containsDirectTable(el: Element): boolean {
  return Array.from(el.children).some((child) => child.tagName.toLowerCase() === "table");
}

function containsBlockChildren(el: Element): boolean {
  return Array.from(el.children).some((child) =>
    BLOCK_TAGS.has(child.tagName.toLowerCase())
  );
}

function hasNonWhitespaceInlineContent(nodes: Node[]): boolean {
  return nodes.some((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      return (node.textContent ?? "").replace(ZERO_WIDTH_AND_SPACE, "").length > 0;
    }
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as Element;
      const tag = el.tagName.toLowerCase();
      if (tag === "br") return false;
      if (PRESERVED_MEDIA_TAGS.has(tag)) return true;
      return !isEffectivelyEmpty(el);
    }
    return false;
  });
}

function replaceDivWithBlocksOrParagraphs(div: Element): void {
  const parent = div.parentNode;
  if (!parent) return;

  const hasBlocks = containsBlockChildren(div);
  if (hasBlocks) {
    // Group consecutive inline nodes between block children into <p> tags so text boundaries stay clear
    const replacement = document.createDocumentFragment();
    let inlineBuffer: Node[] = [];

    const flushInline = () => {
      if (hasNonWhitespaceInlineContent(inlineBuffer)) {
        const p = document.createElement("p");
        for (const n of inlineBuffer) {
          p.appendChild(n);
        }
        replacement.appendChild(p);
      }
      inlineBuffer = [];
    };

    for (const child of Array.from(div.childNodes)) {
      if (
        child.nodeType === Node.ELEMENT_NODE &&
        BLOCK_TAGS.has((child as Element).tagName.toLowerCase())
      ) {
        flushInline();
        replacement.appendChild(child);
      } else {
        inlineBuffer.push(child);
      }
    }
    flushInline();
    parent.replaceChild(replacement, div);
  } else {
    // Only inline nodes inside div
    const parentTag = div.parentElement?.tagName.toLowerCase() ?? "";
    const insideCompactBlock =
      parentTag === "li" ||
      parentTag === "td" ||
      parentTag === "th" ||
      parentTag === "p" ||
      parentTag === "figcaption" ||
      parentTag === "caption";

    if (insideCompactBlock) {
      unwrapElement(div);
    } else if (hasNonWhitespaceInlineContent(Array.from(div.childNodes))) {
      const p = document.createElement("p");
      while (div.firstChild) {
        p.appendChild(div.firstChild);
      }
      parent.replaceChild(p, div);
    } else {
      div.remove();
    }
  }
}

const LEAD_IN_BLOCK_TAGS = new Set(["p", "li", "dd", "figcaption"]);
const STRONG_ALLOWED_IN_TD_REGEX = /^(\s*)([^:\n]{2,80}?):(\s+)/;
const URL_SCHEME_LABEL_REGEX = /^(https?|ftp|mailto|tel|file|data)$/i;

function isValidStrongLabel(label: string): boolean {
  const trimmed = label.trim();
  if (trimmed.length < 2 || trimmed.length > 80) return false;
  if (!/[A-Za-z]/.test(trimmed)) return false;
  if (URL_SCHEME_LABEL_REGEX.test(trimmed)) return false;
  if (/[?!]|\.\s/.test(trimmed)) return false;
  return true;
}

function isPlainHeadingLeadIn(label: string): boolean {
  const trimmed = label.trim();
  if (!isValidStrongLabel(trimmed)) return false;
  if (trimmed.length > 50) return false;
  if (trimmed.includes(",")) return false;
  if (!/^[A-Z]/.test(trimmed)) return false;
  const wordCount = trimmed.split(/\s+/).length;
  return wordCount <= 6;
}

function hasContentAfterColon(block: Element, textNode: Text, colonEndIndex: number): boolean {
  const restInNode = (textNode.textContent ?? "").slice(colonEndIndex);
  if (restInNode.replace(ZERO_WIDTH_AND_SPACE, "").length > 0) {
    return true;
  }
  let next = textNode.nextSibling;
  while (next) {
    if (next.nodeType === Node.TEXT_NODE) {
      if ((next.textContent ?? "").replace(ZERO_WIDTH_AND_SPACE, "").length > 0) {
        return true;
      }
    } else if (next.nodeType === Node.ELEMENT_NODE) {
      return true;
    }
    next = next.nextSibling;
  }
  // Also true for a list heading preceding a nested list inside <li>
  if (block.tagName.toLowerCase() === "li" && block.querySelector("ul, ol")) {
    return true;
  }
  return false;
}

function getLeadingTextNodeBeforeBreakOrLink(block: Element): Text | null {
  let node: Node | null = block.firstChild;
  while (node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const content = node.textContent ?? "";
      if (content.replace(ZERO_WIDTH_AND_SPACE, "").length === 0) {
        node = node.nextSibling;
        continue;
      }
      return node as Text;
    }
    // Stop immediately if block begins with a link, break, media, or nested block
    return null;
  }
  return null;
}

function normalizeLeadInStrongLabels(fragment: DocumentFragment): {
  strongRemoved: number;
  strongKept: number;
  strongAdded: number;
} {
  // Record which blocks originally started with a <strong> label before stripping all <strong>
  const blocksWithOriginalLeadingStrong = new Set<Element>();
  const allStrongs = Array.from(fragment.querySelectorAll("strong"));
  let strongRemoved = 0;
  let strongKept = 0;
  let strongAdded = 0;

  for (const strong of allStrongs) {
    // Skip any <strong> inside or wrapping a link, or inside headings/table headers
    if (strong.closest("a, h1, h2, h3, h4, h5, h6, th") || strong.querySelector("a")) {
      continue;
    }
    const block = strong.closest("p, li, dd, figcaption, td");
    if (!block) continue;

    // Check if this <strong> is the very first meaningful node of its block
    let firstNode: Node | null = block.firstChild;
    while (
      firstNode &&
      firstNode.nodeType === Node.TEXT_NODE &&
      (firstNode.textContent ?? "").replace(ZERO_WIDTH_AND_SPACE, "").length === 0
    ) {
      firstNode = firstNode.nextSibling;
    }
    if (firstNode === strong) {
      blocksWithOriginalLeadingStrong.add(block);
    }
  }

  // Phase 1: Remove ALL <strong> tags (no bold by default anywhere)
  for (const strong of allStrongs) {
    if (!strong.parentNode) continue;
    unwrapElement(strong);
    strongRemoved += 1;
  }

  // Normalize adjacent text nodes created by unwrapping so leading labels are contiguous
  fragment.querySelectorAll("p, li, dd, figcaption, td").forEach((el) => {
    el.normalize();
  });

  // Phase 2: Re-apply <strong> ONLY to valid colon-delimited lead-in headings
  const candidateBlocks = Array.from(
    fragment.querySelectorAll("p, li, dd, figcaption, td")
  );

  for (const block of candidateBlocks) {
    const tag = block.tagName.toLowerCase();
    const hadOriginalStrong = blocksWithOriginalLeadingStrong.has(block);

    // Table data cells only keep a lead-in label if it originally had <strong> AND a colon
    if (tag === "td" && !hadOriginalStrong) continue;
    if (!LEAD_IN_BLOCK_TAGS.has(tag) && tag !== "td") continue;

    const leadingTextNode = getLeadingTextNodeBeforeBreakOrLink(block);
    if (!leadingTextNode) continue;

    const rawText = leadingTextNode.textContent ?? "";
    const match = STRONG_ALLOWED_IN_TD_REGEX.exec(rawText);
    let label = "";
    let leadingWs = "";
    let colonEndIndex = 0;

    if (match) {
      leadingWs = match[1];
      label = match[2];
      colonEndIndex = match[1].length + match[2].length + 1; // through ':'
    } else if (hadOriginalStrong) {
      // Handle "<strong>Key formulas:</strong><ul>..." where ':' is right before a nested block/br
      const endMatch = /^(\s*)([^:\n]{2,80}?):$/.exec(rawText);
      if (endMatch && leadingTextNode.nextSibling) {
        leadingWs = endMatch[1];
        label = endMatch[2];
        colonEndIndex = rawText.length;
      }
    }

    if (!label) continue;
    if (!isValidStrongLabel(label)) continue;
    if (!hasContentAfterColon(block, leadingTextNode, colonEndIndex)) continue;

    // Plain-text (non-originally-strong) labels must pass stricter heading heuristics
    if (!hadOriginalStrong && !isPlainHeadingLeadIn(label)) continue;

    const afterColon = rawText.slice(colonEndIndex);
    const labelWithColon = `${label}:`;

    const strongEl = document.createElement("strong");
    strongEl.textContent = labelWithColon;

    const parent = leadingTextNode.parentNode;
    if (!parent) continue;

    if (leadingWs) {
      parent.insertBefore(document.createTextNode(leadingWs), leadingTextNode);
    }
    parent.insertBefore(strongEl, leadingTextNode);
    if (afterColon) {
      leadingTextNode.textContent = afterColon;
    } else {
      parent.removeChild(leadingTextNode);
    }

    if (hadOriginalStrong) {
      strongKept += 1;
    } else {
      strongAdded += 1;
    }
  }

  return { strongRemoved, strongKept, strongAdded };
}

export function cleanFragment(
  fragment: DocumentFragment,
  preset: FormattingPreset
): ConversionWarning[] {
  const warnings: ConversionWarning[] = [];
  const referencedIds = collectReferencedAnchorIds(fragment);

  let inlineStylesRemoved = 0;
  let editorAttrsRemoved = 0;
  let spansUnwrapped = 0;
  let divsUnwrapped = 0;
  let emptyElementsRemoved = 0;
  let emptyHeadingsRemoved = 0;
  let nestedTagsNormalized = 0;
  let semanticTagsNormalized = 0;

  // 1. Strip unwanted attributes (data-*, styles, editor classes, unreferenced ids)
  const allElements = Array.from(fragment.querySelectorAll("*"));
  for (const el of allElements) {
    const tag = el.tagName.toLowerCase();

    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();

      if (name === "style" && preset.stripInlineStyles) {
        el.removeAttribute(attr.name);
        inlineStylesRemoved += 1;
        continue;
      }

      if (name.startsWith("data-")) {
        el.removeAttribute(attr.name);
        editorAttrsRemoved += 1;
        continue;
      }

      if (name === "class") {
        // Keep only our own reusable table classes; table-transformer normalizes them cleanly
        const preserved = attr.value
          .split(/\s+/)
          .filter(
            (cls) =>
              cls === preset.tableClass || cls === preset.tableWrapperClass
          );
        if (preserved.length > 0) {
          el.setAttribute("class", Array.from(new Set(preserved)).join(" "));
        } else {
          el.removeAttribute("class");
          editorAttrsRemoved += 1;
        }
        continue;
      }

      if (name === "id") {
        if (!referencedIds.has(attr.value)) {
          el.removeAttribute("id");
          editorAttrsRemoved += 1;
        }
        continue;
      }

      if (name === "dir" && attr.value.toLowerCase() === "ltr") {
        el.removeAttribute("dir");
        continue;
      }

      if (
        name === "contenteditable" ||
        name === "spellcheck" ||
        name === "draggable" ||
        name === "lang" && attr.value.trim() === ""
      ) {
        el.removeAttribute(attr.name);
        editorAttrsRemoved += 1;
      }
    }

    // Remove legacy type attribute on lists if redundant
    if ((tag === "ul" || tag === "ol") && el.hasAttribute("type")) {
      const typeVal = el.getAttribute("type")?.trim() ?? "";
      if (!typeVal) {
        el.removeAttribute("type");
      }
    }
  }

  // 2. Normalize <b> -> <strong> and <i> -> <em>
  const boldAndItalic = Array.from(fragment.querySelectorAll("b, i"));
  for (const el of boldAndItalic) {
    const targetTag = el.tagName.toLowerCase() === "b" ? "strong" : "em";
    const replacement = document.createElement(targetTag);
    while (el.firstChild) {
      replacement.appendChild(el.firstChild);
    }
    el.replaceWith(replacement);
    semanticTagsNormalized += 1;
  }

  // 3. Remove empty elements bottom-up before unwrapping redundant containers
  let removedInPass = true;
  let guard = 0;
  while (removedInPass && guard < 12) {
    removedInPass = false;
    guard += 1;
    const candidates = Array.from(
      fragment.querySelectorAll(Array.from(EMPTY_REMOVABLE_TAGS).join(","))
    ).reverse();

    for (const el of candidates) {
      if (!el.parentNode) continue;
      if (isEffectivelyEmpty(el)) {
        const tag = el.tagName.toLowerCase();
        if (/^h[1-6]$/.test(tag)) {
          emptyHeadingsRemoved += 1;
        }
        el.remove();
        emptyElementsRemoved += 1;
        removedInPass = true;
      }
    }
  }

  // 4. Unwrap redundant <span> elements (those with no meaningful semantic attrs)
  const spans = Array.from(fragment.querySelectorAll("span")).reverse();
  for (const span of spans) {
    const hasMeaningfulAttrs =
      span.hasAttribute("id") ||
      span.hasAttribute("lang") ||
      span.getAttribute("dir")?.toLowerCase() === "rtl" ||
      span.hasAttribute("title");
    if (!hasMeaningfulAttrs) {
      unwrapElement(span);
      spansUnwrapped += 1;
    }
  }

  // 5. Unwrap redundant <div> wrappers (bottom-up), preserving valid table wrappers
  const divs = Array.from(fragment.querySelectorAll("div")).reverse();
  for (const div of divs) {
    if (!div.parentNode) continue;
    const isTableWrapper =
      div.classList.contains(preset.tableWrapperClass) &&
      containsDirectTable(div) &&
      div.children.length === 1;
    if (isTableWrapper) continue;

    if (div.hasAttribute("id") || div.getAttribute("dir")?.toLowerCase() === "rtl") {
      continue;
    }

    replaceDivWithBlocksOrParagraphs(div);
    divsUnwrapped += 1;
  }

  // 6. Collapse unnecessary nested identical inline tags (e.g. <strong><strong>x</strong></strong>)
  let collapsedInPass = true;
  let collapseGuard = 0;
  while (collapsedInPass && collapseGuard < 8) {
    collapsedInPass = false;
    collapseGuard += 1;
    const inlineElements = Array.from(
      fragment.querySelectorAll(Array.from(NESTABLE_INLINE_DUPLICATES).join(","))
    );
    for (const el of inlineElements) {
      if (!el.parentNode) continue;
      const tag = el.tagName.toLowerCase();
      let ancestor = el.parentElement;
      while (ancestor) {
        if (ancestor.tagName.toLowerCase() === tag) {
          unwrapElement(el);
          nestedTagsNormalized += 1;
          collapsedInPass = true;
          break;
        }
        if (BLOCK_TAGS.has(ancestor.tagName.toLowerCase())) {
          break;
        }
        ancestor = ancestor.parentElement;
      }
    }
  }

  // 7. Enforce "no strong by default": keep/apply <strong> ONLY on colon-delimited lead-in labels
  const strongStats = normalizeLeadInStrongLabels(fragment);

  // 8. Trim trailing/leading stray <br> elements inside paragraphs and headings
  fragment.querySelectorAll("p, h1, h2, h3, h4, h5, h6, li").forEach((block) => {
    while (
      block.firstChild &&
      block.firstChild.nodeType === Node.ELEMENT_NODE &&
      (block.firstChild as Element).tagName.toLowerCase() === "br"
    ) {
      block.firstChild.remove();
    }
    while (
      block.lastChild &&
      block.lastChild.nodeType === Node.ELEMENT_NODE &&
      (block.lastChild as Element).tagName.toLowerCase() === "br"
    ) {
      block.lastChild.remove();
    }
  });

  // 9. Final pass for newly emptied paragraphs/lists after cleanup
  const finalEmpties = Array.from(
    fragment.querySelectorAll("p, ul, ol, li, blockquote")
  ).reverse();
  for (const el of finalEmpties) {
    if (!el.parentNode) continue;
    if (isEffectivelyEmpty(el)) {
      el.remove();
      emptyElementsRemoved += 1;
    }
  }

  // 10. Remove HTML comments left inside the fragment
  const walker = document.createTreeWalker(fragment, NodeFilter.SHOW_COMMENT);
  const comments: Comment[] = [];
  let current = walker.nextNode();
  while (current) {
    comments.push(current as Comment);
    current = walker.nextNode();
  }
  for (const comment of comments) {
    comment.remove();
  }

  // Build plain-language informational summaries
  if (inlineStylesRemoved > 0) {
    warnings.push({
      id: "cleanup-inline-styles",
      severity: "info",
      category: "style",
      count: inlineStylesRemoved,
      message: `Removed ${inlineStylesRemoved} inline style attribute${inlineStylesRemoved === 1 ? "" : "s"} to keep output clean and class-based.`,
    });
  }

  if (editorAttrsRemoved > 0) {
    warnings.push({
      id: "cleanup-editor-attrs",
      severity: "info",
      category: "markup",
      count: editorAttrsRemoved,
      message: `Removed ${editorAttrsRemoved} editor metadata attribute${editorAttrsRemoved === 1 ? "" : "s"} (such as data-* attributes and unused classes/IDs).`,
    });
  }

  const totalUnwrapped = spansUnwrapped + divsUnwrapped;
  if (totalUnwrapped > 0) {
    warnings.push({
      id: "cleanup-wrappers",
      severity: "info",
      category: "markup",
      count: totalUnwrapped,
      message: `Unwrapped ${divsUnwrapped} redundant div wrapper${divsUnwrapped === 1 ? "" : "s"} and ${spansUnwrapped} redundant span element${spansUnwrapped === 1 ? "" : "s"}.`,
    });
  }

  if (emptyHeadingsRemoved > 0) {
    warnings.push({
      id: "cleanup-empty-headings",
      severity: "warning",
      category: "heading",
      count: emptyHeadingsRemoved,
      message: `Removed ${emptyHeadingsRemoved} empty heading element${emptyHeadingsRemoved === 1 ? "" : "s"}.`,
    });
  }

  if (emptyElementsRemoved > 0 && emptyElementsRemoved > emptyHeadingsRemoved) {
    const nonHeadingEmpties = emptyElementsRemoved - emptyHeadingsRemoved;
    warnings.push({
      id: "cleanup-empty-elements",
      severity: "info",
      category: "markup",
      count: nonHeadingEmpties,
      message: `Removed ${nonHeadingEmpties} empty non-semantic element${nonHeadingEmpties === 1 ? "" : "s"} (such as spacer paragraphs or empty spans).`,
    });
  }

  if (nestedTagsNormalized > 0 || semanticTagsNormalized > 0) {
    warnings.push({
      id: "cleanup-inline-normalized",
      severity: "info",
      category: "markup",
      count: nestedTagsNormalized + semanticTagsNormalized,
      message: `Normalized inline markup (${semanticTagsNormalized} <b>/<i> to semantic tags, ${nestedTagsNormalized} duplicate nested tags flattened).`,
    });
  }

  const netStrongRemoved = Math.max(0, strongStats.strongRemoved - strongStats.strongKept);
  if (netStrongRemoved > 0 || strongStats.strongAdded > 0) {
    warnings.push({
      id: "cleanup-strong-policy",
      severity: "info",
      category: "markup",
      count: netStrongRemoved + strongStats.strongAdded,
      message: `Applied lead-in bold policy (${netStrongRemoved} inline <strong> removed, ${strongStats.strongKept + strongStats.strongAdded} colon-label heading${strongStats.strongKept + strongStats.strongAdded === 1 ? "" : "s"} bolded).`,
    });
  }

  return warnings;
}
