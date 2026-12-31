import { describe, expect, it } from "vitest";
import { runConversionPipeline } from "@/lib/conversion-pipeline";
import { markSourceHtml } from "@/lib/source-marker";
import { SHARED_TABLE_CSS } from "@/config/formatting-presets";
import { SAMPLE_NEURONWRITER_HTML } from "@/config/sample-html";

const DEFAULT_OPTS = {
  firstH1Mode: "remove-first" as const,
  presetId: "standard-class-based" as const,
};

describe("Neuron to WP conversion pipeline", () => {
  it("converts the realistic USMLE Biostatistics NeuronWriter sample cleanly", () => {
    const result = runConversionPipeline(SAMPLE_NEURONWRITER_HTML, DEFAULT_OPTS);

    // Substantive text preserved
    expect(result.outputHtml).toContain("biostatistics");
    expect(result.outputHtml).toContain("Sensitivity");
    expect(result.outputHtml).toContain("TP / (TP + FN)");
    expect(result.outputHtml).toContain("Relative Risk (RR):");
    expect(result.outputHtml).toContain("study@example.org");
    expect(result.outputHtml).toContain("https://www.usmle.org");

    // Default removes first H1
    expect(result.outputHtml).not.toContain("<h1");
    expect(result.outputHtml).not.toContain("USMLE Biostatistics: High-Yield Guide for Step 1");

    // Strips editor metadata, inline styles, empty paragraphs, redundant spans/divs
    expect(result.outputHtml).not.toContain("data-pm-slice");
    expect(result.outputHtml).not.toContain("data-start");
    expect(result.outputHtml).not.toContain("data-node-id");
    expect(result.outputHtml).not.toContain("style=");
    expect(result.outputHtml).not.toContain("<span");
    expect(result.outputHtml).not.toContain("<strong><strong>");

    // Mid-sentence and table-cell <strong> tags are stripped by default
    expect(result.outputHtml).toContain("Mastering biostatistics is one");
    expect(result.outputHtml).toContain("<td>Sensitivity</td>");
    expect(result.outputHtml).toContain("<td>Specificity</td>");
    expect(result.outputHtml).toContain("<td>PPV</td>");
    expect(result.outputHtml).not.toContain("<strong>Precision</strong>");
    expect(result.outputHtml).not.toContain("<strong>validity</strong>");

    // Colon-delimited list headings and lead-in labels stay/become <strong>
    expect(result.outputHtml).toContain("<strong>Relative Risk (RR):</strong> Used in cohort studies");
    expect(result.outputHtml).toContain("<strong>Odds Ratio (OR):</strong> Primary measure");
    expect(result.outputHtml).toContain("<strong>Number Needed to Treat (NNT):</strong> 1 / ARR");
    expect(result.outputHtml).toContain("<strong>Remember:</strong> Precision reduces random error");

    // Normalizes <i> to <em>
    expect(result.outputHtml).toContain("<em>study design basics</em>");

    // Adds exact wrapper and table class once
    expect(result.outputHtml).toContain('<div class="blog-content-table-wrapper">');
    expect(result.outputHtml).toContain('<table class="blog-content-table">');

    // Enforces noopener noreferrer on target="_blank"
    expect(result.outputHtml).toContain('rel="noopener noreferrer"');

    // Flags skipped heading level (H2 -> H4)
    expect(
      result.warnings.some((w) => w.id === "heading-skipped-levels")
    ).toBe(true);

    // Stats match output
    expect(result.stats.tables).toBe(1);
    expect(result.stats.h1Count).toBe(0);
    expect(result.stats.lists).toBeGreaterThanOrEqual(3); // 1 ul + 1 nested ul + 1 ol
    expect(result.stats.links).toBe(3);
    expect(result.stats.blockquotes).toBe(1);
    expect(result.sharedCss).toBe(SHARED_TABLE_CSS);
  });

  it("handles all three first-H1 modes correctly", () => {
    const input = `<h1>Main Title</h1><h2>Section One</h2><h1>Second H1</h1><p>Body text.</p>`;

    const removed = runConversionPipeline(input, {
      ...DEFAULT_OPTS,
      firstH1Mode: "remove-first",
    });
    expect(removed.outputHtml).not.toContain("Main Title");
    expect(removed.outputHtml).toContain("<h1>Second H1</h1>");
    expect(removed.warnings.some((w) => w.id === "heading-extra-h1")).toBe(true);

    const converted = runConversionPipeline(input, {
      ...DEFAULT_OPTS,
      firstH1Mode: "convert-to-h2",
    });
    expect(converted.outputHtml).toContain("<h2>Main Title</h2>");
    expect(converted.outputHtml).toContain("<h1>Second H1</h1>");

    const preserved = runConversionPipeline(input, {
      ...DEFAULT_OPTS,
      firstH1Mode: "preserve",
    });
    expect(preserved.outputHtml).toContain("<h1>Main Title</h1>");
    expect(preserved.outputHtml).toContain("<h1>Second H1</h1>");
    expect(preserved.warnings.some((w) => w.id === "heading-multiple-h1")).toBe(true);
  });

  it("wraps multiple tables without duplicate classes or nested wrappers and preserves spans", () => {
    const input = `
      <div class="blog-content-table-wrapper">
        <div class="blog-content-table-wrapper">
          <table class="blog-content-table blog-content-table extra-cls" style="width:999px">
            <thead><tr><th colspan="2" scope="col">Header</th></tr></thead>
            <tbody><tr><td rowspan="2">Cell A</td><td>Cell B</td></tr><tr><td>Cell C</td></tr></tbody>
          </table>
        </div>
      </div>
      <table><tr><td>Table 2</td></tr></table>
    `;

    const result = runConversionPipeline(input, DEFAULT_OPTS);
    const wrapperMatches = result.outputHtml.match(/class="blog-content-table-wrapper"/g) ?? [];
    const tableMatches = result.outputHtml.match(/class="blog-content-table"/g) ?? [];

    expect(wrapperMatches).toHaveLength(2);
    expect(tableMatches).toHaveLength(2);
    expect(result.outputHtml).toContain('colspan="2"');
    expect(result.outputHtml).toContain('scope="col"');
    expect(result.outputHtml).toContain('rowspan="2"');
    expect(result.outputHtml).not.toContain("style=");
    expect(result.outputHtml).not.toContain("extra-cls");
    expect(result.stats.tables).toBe(2);
  });

  it("strips scripts, iframes, event handlers, and unsafe URL protocols while preserving text", () => {
    const input = `
      <script>alert("xss")</script>
      <iframe src="https://evil.example"></iframe>
      <p onclick="alert(1)">Hello <a href="javascript:alert(2)">Click here</a></p>
      <p>Mail <a href="mailto:test@example.com">us</a> or visit <a href="/relative/path">guide</a></p>
      <img src="javascript:alert(3)" alt="bad">
      <img src="https://example.com/chart.png" alt="Chart" width="600" height="400">
    `;

    const result = runConversionPipeline(input, DEFAULT_OPTS);
    expect(result.outputHtml).not.toContain("<script");
    expect(result.outputHtml).not.toContain("alert(");
    expect(result.outputHtml).not.toContain("<iframe");
    expect(result.outputHtml).not.toContain("onclick");
    expect(result.outputHtml).not.toContain("javascript:");
    expect(result.outputHtml).toContain("Click here"); // text preserved
    expect(result.outputHtml).toContain('href="mailto:test@example.com"');
    expect(result.outputHtml).toContain('href="/relative/path"');
    expect(result.outputHtml).toContain('src="https://example.com/chart.png"');
    expect(result.outputHtml).toContain('alt="Chart"');
    expect(result.outputHtml).toContain('width="600"');
    expect(result.stats.images).toBe(1);
    expect(result.warnings.some((w) => w.category === "security")).toBe(true);
    expect(result.warnings.some((w) => w.id === "link-unsafe-removed")).toBe(true);
    expect(result.warnings.some((w) => w.id === "image-unsafe-removed")).toBe(true);
  });

  it("preserves anchor IDs referenced by internal #links while removing unused IDs", () => {
    const input = `
      <p>See <a href="#references">references</a> below.</p>
      <h2 id="references">References</h2>
      <h2 id="unused-editor-id-123">Notes</h2>
    `;
    const result = runConversionPipeline(input, DEFAULT_OPTS);
    expect(result.outputHtml).toContain('id="references"');
    expect(result.outputHtml).not.toContain("unused-editor-id-123");
  });

  it("handles nested lists and empty input gracefully", () => {
    const nested = `<ul><li>Item 1<ol><li>Sub A</li><li>Sub B</li></ol></li><li>Item 2</li></ul>`;
    const result = runConversionPipeline(nested, DEFAULT_OPTS);
    expect(result.outputHtml).toContain("<ol>");
    expect(result.outputHtml).toContain("Sub A");
    expect(result.stats.lists).toBe(2);

    const empty = runConversionPipeline("   \n  ", DEFAULT_OPTS);
    expect(empty.outputHtml).toBe("");
    expect(empty.stats.headings).toBe(0);
    expect(empty.stats.warnings).toBe(0);
  });

  it("preserves substantive text inside redundant nested divs without merging paragraphs", () => {
    const input = `<div class="a"><div class="b">First line</div><div class="c">Second line</div></div>`;
    const result = runConversionPipeline(input, DEFAULT_OPTS);
    expect(result.outputHtml).toBe("<p>First line</p>\n<p>Second line</p>");
  });

  it("marks removed tags, attributes, first H1, and empty paragraphs in source diff", () => {
    const input = `<h1>Title</h1><p data-pm-slice="1 1"><span style="color:#222">Keep me</span></p><p>   </p>`;
    const diff = markSourceHtml(input, "remove-first");
    const removedText = diff.tokens
      .filter((t) => t.removed)
      .map((t) => t.text)
      .join("");
    const keptText = diff.tokens
      .filter((t) => !t.removed)
      .map((t) => t.text)
      .join("");

    expect(removedText).toContain("<h1>Title</h1>");
    expect(removedText).toContain('data-pm-slice="1 1"');
    expect(removedText).toContain('<span style="color:#222">');
    expect(keptText).toContain("Keep me");
    expect(diff.removedChars).toBeGreaterThan(0);
    expect(diff.totalChars).toBe(input.length);
  });

  it("removes strong by default and bolds only colon-delimited lead-in labels, never mid-sentence text or links", () => {
    const input = `
      <p><strong>High-yield distinction:</strong> Sensitivity and specificity describe a diagnostic test’s performance relative to disease status. PPV and NPV describe the probability of disease given a positive or negative test result.</p>
      <p>Plain label: Only the prefix before the colon should be bold.</p>
      <p>Mid-sentence <strong>bold words</strong> should not stay bold.</p>
      <p>Visit <a href="https://example.com"><strong>Official Link:</strong></a> or <strong><a href="https://example.org">Wrapped Link</a></strong> for details.</p>
      <p>The ratio is 2:1 and starts at 10:30 AM.</p>
      <ul>
        <li><strong>List heading:</strong> Explanation text here.</li>
        <li><strong>List heading</strong>: Colon outside strong tag.</li>
        <li>Just a <strong>bold word</strong> in a list item.</li>
      </ul>
      <table><tbody><tr><td><strong>Cell text</strong></td></tr></tbody></table>
      <h2><strong>Heading text</strong></h2>
    `;

    const result = runConversionPipeline(input, DEFAULT_OPTS);

    expect(result.outputHtml).toContain(
      "<p><strong>High-yield distinction:</strong> Sensitivity and specificity"
    );
    expect(result.outputHtml).toContain(
      "<p><strong>Plain label:</strong> Only the prefix before the colon"
    );
    expect(result.outputHtml).toContain(
      "<p>Mid-sentence bold words should not stay bold.</p>"
    );
    expect(result.outputHtml).toContain(
      '<a href="https://example.com">Official Link:</a>'
    );
    expect(result.outputHtml).toContain(
      '<a href="https://example.org">Wrapped Link</a>'
    );
    expect(result.outputHtml).toContain(
      "<p>The ratio is 2:1 and starts at 10:30 AM.</p>"
    );
    expect(result.outputHtml).toContain(
      "<li><strong>List heading:</strong> Explanation text here.</li>"
    );
    expect(result.outputHtml).toContain(
      "<li><strong>List heading:</strong> Colon outside strong tag.</li>"
    );
    expect(result.outputHtml).toContain(
      "<li>Just a bold word in a list item.</li>"
    );
    expect(result.outputHtml).toContain("<td>Cell text</td>");
    expect(result.outputHtml).toContain("<h2>Heading text</h2>");
    // No <strong> anywhere inside an <a>
    expect(result.outputHtml).not.toMatch(/<a\b[^>]*>[^<]*<strong>/i);
    expect(result.outputHtml).not.toMatch(/<strong>\s*<a\b/i);
  });
});
