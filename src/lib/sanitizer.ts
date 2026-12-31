import DOMPurify from "dompurify";
import { isApprovedUrl } from "@/lib/link-validator";
import type { ConversionWarning } from "@/types/conversion";

const FORBID_TAGS = [
  "script",
  "style",
  "iframe",
  "object",
  "embed",
  "applet",
  "form",
  "input",
  "button",
  "textarea",
  "select",
  "option",
  "optgroup",
  "fieldset",
  "legend",
  "noscript",
  "template",
  "link",
  "meta",
  "base",
  "svg",
  "math",
  "canvas",
  "audio",
  "video",
  "source",
  "track",
  "frame",
  "frameset",
];

const ALLOWED_TAGS = [
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
  "br",
  "hr",
  "div",
  "span",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "del",
  "ins",
  "sub",
  "sup",
  "code",
  "pre",
  "kbd",
  "mark",
  "small",
  "abbr",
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
  "th",
  "td",
  "caption",
  "colgroup",
  "col",
  "a",
  "blockquote",
  "cite",
  "img",
  "figure",
  "figcaption",
];

const PRE_CLEANUP_ALLOWED_ATTR = [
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
  "type",
  "cite",
  "id",
  "class",
  "style",
  "dir",
  "lang",
  "span",
];

const PREVIEW_ALLOWED_ATTR = [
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
  "type",
  "cite",
  "id",
  "class",
  "dir",
  "lang",
  "span",
];

export interface SanitizeResult {
  fragment: DocumentFragment;
  warnings: ConversionWarning[];
}

export function inspectUnsafeMarkup(fragment: DocumentFragment): ConversionWarning[] {
  const warnings: ConversionWarning[] = [];
  const temp = document.createElement("div");
  temp.appendChild(fragment.cloneNode(true));

  const forbiddenCounts = new Map<string, number>();
  const allElements = temp.querySelectorAll("*");
  let eventHandlerCount = 0;
  let unsafeLinkCount = 0;
  let unsafeImageCount = 0;

  allElements.forEach((el) => {
    const tag = el.tagName.toLowerCase();
    if (FORBID_TAGS.includes(tag)) {
      forbiddenCounts.set(tag, (forbiddenCounts.get(tag) ?? 0) + 1);
    }
    Array.from(el.attributes).forEach((attr) => {
      if (attr.name.toLowerCase().startsWith("on")) {
        eventHandlerCount += 1;
      }
    });
    if (tag === "a" && el.hasAttribute("href")) {
      const href = el.getAttribute("href") ?? "";
      if (href.trim() && !isApprovedUrl(href, true)) {
        unsafeLinkCount += 1;
      }
    }
    if (tag === "img" && el.hasAttribute("src")) {
      const src = el.getAttribute("src") ?? "";
      if (src.trim() && !isApprovedUrl(src, false)) {
        unsafeImageCount += 1;
      }
    }
  });

  if (forbiddenCounts.size > 0) {
    const summary = Array.from(forbiddenCounts.entries())
      .map(([tag, count]) => `<${tag}> (${count})`)
      .join(", ");
    const total = Array.from(forbiddenCounts.values()).reduce((sum, n) => sum + n, 0);
    warnings.push({
      id: "security-forbidden-tags",
      severity: "warning",
      category: "security",
      count: total,
      message: `Removed ${total} unsupported or unsafe element${total === 1 ? "" : "s"} during sanitization: ${summary}.`,
    });
  }

  if (eventHandlerCount > 0) {
    warnings.push({
      id: "security-event-handlers",
      severity: "warning",
      category: "security",
      count: eventHandlerCount,
      message: `Removed ${eventHandlerCount} inline event-handler attribute${eventHandlerCount === 1 ? "" : "s"} (such as onclick or onerror) for security.`,
    });
  }

  if (unsafeLinkCount > 0) {
    warnings.push({
      id: "link-unsafe-removed",
      severity: "warning",
      category: "link",
      count: unsafeLinkCount,
      message: `Stripped ${unsafeLinkCount} unsafe or unsupported link URL${unsafeLinkCount === 1 ? "" : "s"} while preserving the link text.`,
    });
  }

  if (unsafeImageCount > 0) {
    warnings.push({
      id: "image-unsafe-removed",
      severity: "warning",
      category: "image",
      count: unsafeImageCount,
      message: `Removed ${unsafeImageCount} image${unsafeImageCount === 1 ? "" : "s"} with a missing or unsupported src protocol (only https, http, and relative URLs are allowed).`,
    });
  }

  return warnings;
}

export function sanitizeFragment(fragment: DocumentFragment): SanitizeResult {
  const warnings = inspectUnsafeMarkup(fragment);

  const container = document.createElement("div");
  container.appendChild(fragment.cloneNode(true));

  const sanitized = DOMPurify.sanitize(container.innerHTML, {
    RETURN_DOM_FRAGMENT: true,
    ALLOWED_TAGS,
    ALLOWED_ATTR: PRE_CLEANUP_ALLOWED_ATTR,
    FORBID_TAGS,
    FORBID_ATTR: ["srcdoc", "formaction"],
    ALLOW_DATA_ATTR: false,
    ALLOW_UNKNOWN_PROTOCOLS: false,
    KEEP_CONTENT: true,
  });

  return {
    fragment: sanitized ?? document.createDocumentFragment(),
    warnings,
  };
}

export function sanitizeForPreview(html: string): string {
  if (typeof window === "undefined") {
    return "";
  }
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR: PREVIEW_ALLOWED_ATTR,
    FORBID_TAGS,
    FORBID_ATTR: ["style", "srcdoc", "formaction"],
    ALLOW_DATA_ATTR: false,
    ALLOW_UNKNOWN_PROTOCOLS: false,
    ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto):|\/(?!\/)|\.\/|\.\.\/|#|[^:/?#]*(?:[/?#]|$))/i,
    KEEP_CONTENT: true,
  });
}
