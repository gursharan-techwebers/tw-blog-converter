const VOID_ELEMENTS = new Set(["br", "hr", "img", "col"]);

const MULTILINE_CONTAINER_TAGS = new Set([
  "div",
  "table",
  "thead",
  "tbody",
  "tfoot",
  "tr",
  "colgroup",
  "ul",
  "ol",
  "dl",
  "blockquote",
  "figure",
]);

const BLOCK_LEVEL_TAGS = new Set([
  ...MULTILINE_CONTAINER_TAGS,
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
  "li",
  "dt",
  "dd",
  "th",
  "td",
  "caption",
  "figcaption",
  "pre",
  "hr",
]);

function escapeText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function serializeAttributes(el: Element): string {
  const attrs = Array.from(el.attributes);
  if (attrs.length === 0) return "";
  return attrs
    .map((attr) => {
      if (attr.name === "reversed" && attr.value === "") {
        return ` ${attr.name}`;
      }
      return ` ${attr.name}="${escapeAttr(attr.value)}"`;
    })
    .join("");
}

function serializeInlineNode(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return escapeText(node.textContent ?? "");
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return "";
  }
  const el = node as Element;
  const tag = el.tagName.toLowerCase();
  const attrs = serializeAttributes(el);

  if (VOID_ELEMENTS.has(tag)) {
    return `<${tag}${attrs}>`;
  }

  const children = Array.from(el.childNodes).map(serializeInlineNode).join("");
  return `<${tag}${attrs}>${children}</${tag}>`;
}

function hasBlockChild(el: Element): boolean {
  return Array.from(el.children).some((child) =>
    BLOCK_LEVEL_TAGS.has(child.tagName.toLowerCase())
  );
}

function serializeElement(el: Element, depth: number): string {
  const indent = "  ".repeat(depth);
  const tag = el.tagName.toLowerCase();
  const attrs = serializeAttributes(el);

  if (VOID_ELEMENTS.has(tag)) {
    return `${indent}<${tag}${attrs}>`;
  }

  // Preserve whitespace strictly inside <pre>
  if (tag === "pre") {
    const inner = Array.from(el.childNodes).map(serializeInlineNode).join("");
    return `${indent}<pre${attrs}>${inner}</pre>`;
  }

  const isMultiline =
    MULTILINE_CONTAINER_TAGS.has(tag) || (tag === "li" && hasBlockChild(el));

  if (!isMultiline) {
    const inner = Array.from(el.childNodes)
      .map(serializeInlineNode)
      .join("")
      .replace(/[ \t\r\n]+/g, " ")
      .trim();
    return `${indent}<${tag}${attrs}>${inner}</${tag}>`;
  }

  // For <li> containing both inline text and nested <ul>/<ol>
  if (tag === "li") {
    const parts: string[] = [];
    let inlineAcc = "";
    for (const child of Array.from(el.childNodes)) {
      if (
        child.nodeType === Node.ELEMENT_NODE &&
        BLOCK_LEVEL_TAGS.has((child as Element).tagName.toLowerCase())
      ) {
        const cleanedInline = inlineAcc.replace(/[ \t\r\n]+/g, " ").trim();
        if (cleanedInline) {
          parts.push(`${"  ".repeat(depth + 1)}${cleanedInline}`);
        }
        inlineAcc = "";
        parts.push(serializeElement(child as Element, depth + 1));
      } else {
        inlineAcc += serializeInlineNode(child);
      }
    }
    const trailing = inlineAcc.replace(/[ \t\r\n]+/g, " ").trim();
    if (trailing) {
      parts.push(`${"  ".repeat(depth + 1)}${trailing}`);
    }
    if (parts.length === 0) {
      return `${indent}<${tag}${attrs}></${tag}>`;
    }
    return `${indent}<${tag}${attrs}>\n${parts.join("\n")}\n${indent}</${tag}>`;
  }

  const childLines: string[] = [];
  for (const child of Array.from(el.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) {
      const text = (child.textContent ?? "").replace(/[ \t\r\n]+/g, " ").trim();
      if (text) {
        childLines.push(`${"  ".repeat(depth + 1)}${escapeText(text)}`);
      }
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      childLines.push(serializeElement(child as Element, depth + 1));
    }
  }

  if (childLines.length === 0) {
    return `${indent}<${tag}${attrs}></${tag}>`;
  }

  return `${indent}<${tag}${attrs}>\n${childLines.join("\n")}\n${indent}</${tag}>`;
}

export function serializeFragment(fragment: DocumentFragment): string {
  const lines: string[] = [];
  for (const node of Array.from(fragment.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = (node.textContent ?? "").replace(/[ \t\r\n]+/g, " ").trim();
      if (text) {
        lines.push(escapeText(text));
      }
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      lines.push(serializeElement(node as Element, 0));
    }
  }
  return lines.join("\n");
}
