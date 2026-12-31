import type { ConversionWarning, FormattingPreset } from "@/types/conversion";

const TABLE_ELEMENT_SELECTOR =
  "table, caption, colgroup, col, thead, tbody, tfoot, tr, th, td";

const VALID_SCOPES = new Set(["row", "col", "rowgroup", "colgroup"]);

export function transformTables(
  fragment: DocumentFragment,
  preset: FormattingPreset
): ConversionWarning[] {
  const warnings: ConversionWarning[] = [];
  const { tableClass, tableWrapperClass, stripInlineStyles } = preset;

  const tables = Array.from(fragment.querySelectorAll("table"));
  if (tables.length === 0) {
    return warnings;
  }

  let wrappedCount = 0;
  let dedupedWrappers = 0;

  for (const table of tables) {
    // Normalize table class without duplicates
    const existingClasses = (table.getAttribute("class") ?? "")
      .split(/\s+/)
      .filter(Boolean);
    if (stripInlineStyles) {
      table.setAttribute("class", tableClass);
    } else if (!existingClasses.includes(tableClass)) {
      table.setAttribute("class", [...existingClasses, tableClass].join(" "));
    } else {
      table.setAttribute("class", Array.from(new Set(existingClasses)).join(" "));
    }

    // Validate attributes on table and descendant cells
    const parts = [table, ...Array.from(table.querySelectorAll(TABLE_ELEMENT_SELECTOR))];
    for (const el of parts) {
      const tag = el.tagName.toLowerCase();

      if (stripInlineStyles) {
        el.removeAttribute("style");
      }

      // Remove legacy attributes that interfere with class-based styling
      for (const attr of ["width", "height", "border", "cellpadding", "cellspacing"]) {
        el.removeAttribute(attr);
      }

      if (tag === "td" || tag === "th") {
        for (const spanAttr of ["colspan", "rowspan"] as const) {
          const val = el.getAttribute(spanAttr);
          if (val !== null) {
            const parsed = parseInt(val.trim(), 10);
            if (!/^\d+$/.test(val.trim()) || parsed < 1) {
              el.removeAttribute(spanAttr);
            } else if (parsed === 1) {
              el.removeAttribute(spanAttr);
            } else {
              el.setAttribute(spanAttr, String(parsed));
            }
          }
        }

        if (tag === "th") {
          const scope = el.getAttribute("scope")?.toLowerCase();
          if (scope && !VALID_SCOPES.has(scope)) {
            el.removeAttribute("scope");
          } else if (scope) {
            el.setAttribute("scope", scope);
          }
        }
      }

      if (tag === "col" || tag === "colgroup") {
        const spanVal = el.getAttribute("span");
        if (spanVal !== null) {
          const parsed = parseInt(spanVal.trim(), 10);
          if (!/^\d+$/.test(spanVal.trim()) || parsed < 1) {
            el.removeAttribute("span");
          }
        }
      }
    }

    // Ensure responsive wrapper exists exactly once without nesting
    const parent = table.parentElement;
    if (parent && parent.tagName.toLowerCase() === "div" && parent.classList.contains(tableWrapperClass)) {
      parent.setAttribute("class", tableWrapperClass);
      // Collapse duplicate nested wrappers above it
      let ancestor = parent.parentElement;
      while (
        ancestor &&
        ancestor.tagName.toLowerCase() === "div" &&
        ancestor.classList.contains(tableWrapperClass) &&
        ancestor.children.length === 1
      ) {
        const nextAncestor = ancestor.parentElement;
        ancestor.replaceWith(parent);
        dedupedWrappers += 1;
        ancestor = nextAncestor;
      }
    } else if (table.parentNode) {
      const wrapper = document.createElement("div");
      wrapper.setAttribute("class", tableWrapperClass);
      table.parentNode.insertBefore(wrapper, table);
      wrapper.appendChild(table);
      wrappedCount += 1;
    }
  }

  if (wrappedCount > 0) {
    warnings.push({
      id: "table-wrapped",
      severity: "info",
      category: "table",
      count: wrappedCount,
      message: `Applied .${tableClass} and .${tableWrapperClass} to ${tables.length} table${tables.length === 1 ? "" : "s"}. Install the shared CSS once on WordPress for styling.`,
    });
  } else if (dedupedWrappers > 0) {
    warnings.push({
      id: "table-deduped-wrappers",
      severity: "info",
      category: "table",
      count: dedupedWrappers,
      message: `Removed ${dedupedWrappers} duplicate nested table wrapper${dedupedWrappers === 1 ? "" : "s"}.`,
    });
  }

  return warnings;
}
