export type HighlightTokenType =
  | "text"
  | "bracket"
  | "tag"
  | "attr-name"
  | "attr-value"
  | "selector"
  | "property"
  | "punctuation";

export interface HighlightToken {
  type: HighlightTokenType;
  value: string;
}

export function tokenizeHtmlLine(line: string): HighlightToken[] {
  const tokens: HighlightToken[] = [];
  const tagRegex = /(<\/?)([a-zA-Z][a-zA-Z0-9-]*)([\s\S]*?)(\/?>)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tagRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: "text", value: line.slice(lastIndex, match.index) });
    }

    const [, open, tagName, attrSection, close] = match;
    tokens.push({ type: "bracket", value: open });
    tokens.push({ type: "tag", value: tagName });

    if (attrSection) {
      const attrRegex = /(\s+)([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:(=)("([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
      let attrLast = 0;
      let attrMatch: RegExpExecArray | null;
      while ((attrMatch = attrRegex.exec(attrSection)) !== null) {
        if (attrMatch.index > attrLast) {
          tokens.push({ type: "text", value: attrSection.slice(attrLast, attrMatch.index) });
        }
        tokens.push({ type: "text", value: attrMatch[1] });
        tokens.push({ type: "attr-name", value: attrMatch[2] });
        if (attrMatch[3]) {
          tokens.push({ type: "punctuation", value: "=" });
          tokens.push({ type: "attr-value", value: attrMatch[4] });
        }
        attrLast = attrRegex.lastIndex;
      }
      if (attrLast < attrSection.length) {
        tokens.push({ type: "text", value: attrSection.slice(attrLast) });
      }
    }

    tokens.push({ type: "bracket", value: close });
    lastIndex = tagRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    tokens.push({ type: "text", value: line.slice(lastIndex) });
  }

  return tokens;
}

export function tokenizeCssLine(line: string): HighlightToken[] {
  const trimmed = line.trim();
  if (!trimmed) return [{ type: "text", value: line }];

  if (trimmed === "}") {
    return [{ type: "punctuation", value: line }];
  }

  if (line.includes("{")) {
    const idx = line.indexOf("{");
    return [
      { type: "selector", value: line.slice(0, idx) },
      { type: "punctuation", value: "{" },
      { type: "text", value: line.slice(idx + 1) },
    ];
  }

  const propMatch = /^(\s*)([a-z-]+)(\s*:\s*)([^;]+)(;?)$/.exec(line);
  if (propMatch) {
    return [
      { type: "text", value: propMatch[1] },
      { type: "property", value: propMatch[2] },
      { type: "punctuation", value: propMatch[3] },
      { type: "attr-value", value: propMatch[4] },
      { type: "punctuation", value: propMatch[5] },
    ];
  }

  return [{ type: "selector", value: line }];
}
