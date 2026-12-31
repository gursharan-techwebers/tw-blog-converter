import type { ConversionWarning } from "@/types/conversion";

const SAFE_SCHEMES = new Set(["http:", "https:", "mailto:"]);
const SAFE_IMG_SCHEMES = new Set(["http:", "https:"]);
const SAFE_REL_TOKENS = new Set([
  "noopener",
  "noreferrer",
  "nofollow",
  "sponsored",
  "ugc",
  "external",
]);

function normalizeUrlInput(raw: string): string {
  // Remove ASCII control characters and surrounding whitespace to catch obfuscated schemes
  return raw.replace(/[\u0000-\u001F\u007F]+/g, "").trim();
}

export function isApprovedUrl(raw: string, allowMailto: boolean): boolean {
  const value = normalizeUrlInput(raw);
  if (!value) return false;

  // Fragment-only anchor
  if (value.startsWith("#")) return true;

  // Reject protocol-relative URLs like //example.com for stricter safety
  if (value.startsWith("//")) return false;

  // Explicit relative paths
  if (value.startsWith("/") || value.startsWith("./") || value.startsWith("../")) {
    return true;
  }

  // Check if URL declares a scheme before any '/', '?', or '#'
  const schemeMatch = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(value);
  if (!schemeMatch) {
    // Plain relative path like "guide/part-1"
    return true;
  }

  const scheme = `${schemeMatch[1].toLowerCase()}:`;
  const allowed = allowMailto ? SAFE_SCHEMES : SAFE_IMG_SCHEMES;
  if (!allowed.has(scheme)) {
    return false;
  }

  try {
    if (scheme === "mailto:") {
      return /^mailto:[^\s]+/i.test(value);
    }
    const parsed = new URL(value);
    return allowed.has(parsed.protocol);
  } catch {
    return false;
  }
}

export function validateLinksAndImages(fragment: DocumentFragment): ConversionWarning[] {
  const warnings: ConversionWarning[] = [];
  let unsafeLinkCount = 0;
  let emptyLinkCount = 0;
  let unsafeImageCount = 0;
  let missingAltCount = 0;
  const unsafeLinkSamples: string[] = [];

  // Validate anchor links
  const anchors = Array.from(fragment.querySelectorAll("a"));
  for (const anchor of anchors) {
    const rawHref = anchor.getAttribute("href");
    if (rawHref === null) {
      // Anchor without href (possibly a legacy bookmark anchor)
      if (!anchor.hasAttribute("id")) {
        emptyLinkCount += 1;
        unwrapElement(anchor);
      }
      continue;
    }

    const cleanedHref = normalizeUrlInput(rawHref);
    if (!cleanedHref) {
      emptyLinkCount += 1;
      unwrapElement(anchor);
      continue;
    }

    if (!isApprovedUrl(cleanedHref, true)) {
      unsafeLinkCount += 1;
      if (unsafeLinkSamples.length < 3) {
        unsafeLinkSamples.push(cleanedHref.slice(0, 60));
      }
      // Keep link text intact, remove unsafe <a> wrapper
      unwrapElement(anchor);
      continue;
    }

    anchor.setAttribute("href", cleanedHref);

    // Normalize target and rel for safety
    const target = anchor.getAttribute("target")?.toLowerCase();
    if (target === "_blank") {
      anchor.setAttribute("target", "_blank");
      const existingRel = (anchor.getAttribute("rel") ?? "")
        .split(/\s+/)
        .map((t) => t.toLowerCase())
        .filter((t) => SAFE_REL_TOKENS.has(t));
      const relSet = new Set(existingRel);
      relSet.add("noopener");
      relSet.add("noreferrer");
      anchor.setAttribute("rel", Array.from(relSet).join(" "));
    } else if (target) {
      anchor.removeAttribute("target");
    }

    if (anchor.hasAttribute("rel") && target !== "_blank") {
      const safeRel = (anchor.getAttribute("rel") ?? "")
        .split(/\s+/)
        .map((t) => t.toLowerCase())
        .filter((t) => SAFE_REL_TOKENS.has(t));
      if (safeRel.length > 0) {
        anchor.setAttribute("rel", Array.from(new Set(safeRel)).join(" "));
      } else {
        anchor.removeAttribute("rel");
      }
    }
  }

  // Validate blockquote cite attributes
  const cites = Array.from(fragment.querySelectorAll("blockquote[cite]"));
  for (const blockquote of cites) {
    const rawCite = blockquote.getAttribute("cite") ?? "";
    if (!isApprovedUrl(rawCite, false)) {
      blockquote.removeAttribute("cite");
    } else {
      blockquote.setAttribute("cite", normalizeUrlInput(rawCite));
    }
  }

  // Validate images
  const images = Array.from(fragment.querySelectorAll("img"));
  for (const img of images) {
    const rawSrc = img.getAttribute("src");
    if (!rawSrc || !isApprovedUrl(rawSrc, false)) {
      unsafeImageCount += 1;
      img.remove();
      continue;
    }
    img.setAttribute("src", normalizeUrlInput(rawSrc));

    const alt = img.getAttribute("alt");
    if (alt === null || alt.trim() === "") {
      missingAltCount += 1;
      if (alt === null) {
        img.setAttribute("alt", "");
      }
    }

    // Keep width/height only if positive integers
    for (const dim of ["width", "height"] as const) {
      const val = img.getAttribute(dim);
      if (val !== null) {
        const parsed = parseInt(val.trim(), 10);
        if (!/^\d+$/.test(val.trim()) || parsed <= 0) {
          img.removeAttribute(dim);
        }
      }
    }
  }

  if (unsafeLinkCount > 0) {
    warnings.push({
      id: "link-unsafe-removed",
      severity: "warning",
      category: "link",
      count: unsafeLinkCount,
      message: `Stripped ${unsafeLinkCount} unsafe or unsupported link URL${unsafeLinkCount === 1 ? "" : "s"} while preserving the link text.`,
      details: unsafeLinkSamples.length > 0 ? `Examples: ${unsafeLinkSamples.join(", ")}` : undefined,
    });
  }

  if (emptyLinkCount > 0) {
    warnings.push({
      id: "link-empty-unwrapped",
      severity: "info",
      category: "link",
      count: emptyLinkCount,
      message: `Unwrapped ${emptyLinkCount} link element${emptyLinkCount === 1 ? "" : "s"} missing a valid href attribute.`,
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

  if (missingAltCount > 0) {
    warnings.push({
      id: "image-missing-alt",
      severity: "info",
      category: "image",
      count: missingAltCount,
      message: `${missingAltCount} image${missingAltCount === 1 ? " is" : "s are"} missing descriptive alt text. Consider adding alt attributes in WordPress.`,
    });
  }

  return warnings;
}

function unwrapElement(el: Element): void {
  const parent = el.parentNode;
  if (!parent) return;
  while (el.firstChild) {
    parent.insertBefore(el.firstChild, el);
  }
  parent.removeChild(el);
}
