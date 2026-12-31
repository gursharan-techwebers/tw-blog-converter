"use client";

import * as React from "react";
import { ConversionPreview } from "@/components/conversion-preview";
import {
  ConversionSettings,
  H1Segmented,
} from "@/components/conversion-settings";
import { ConversionWarnings } from "@/components/conversion-warnings";
import { CssOutput } from "@/components/css-output";
import { HtmlInput } from "@/components/html-input";
import { HtmlOutput } from "@/components/html-output";
import { PreviewToolbar } from "@/components/preview-toolbar";
import {
  DEFAULT_PRESET_ID,
  getFormattingPreset,
} from "@/config/formatting-presets";
import { SAMPLE_NEURONWRITER_HTML } from "@/config/sample-html";
import { runConversionPipeline } from "@/lib/conversion-pipeline";
import type {
  ConversionOptions,
  ConversionResult,
  OutputTab,
  PreviewViewport,
} from "@/types/conversion";

const DEFAULT_OPTIONS: ConversionOptions = {
  firstH1Mode: "remove-first",
  presetId: DEFAULT_PRESET_ID,
};

async function writeClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function ConverterWorkbench() {
  const [sourceHtml, setSourceHtml] = React.useState("");
  const [convertedSourceHtml, setConvertedSourceHtml] = React.useState("");
  const [mode, setMode] = React.useState<"edit" | "marked">("edit");
  const [options, setOptions] = React.useState<ConversionOptions>(DEFAULT_OPTIONS);
  const [result, setResult] = React.useState<ConversionResult | null>(null);
  const [activeTab, setActiveTab] = React.useState<OutputTab>("preview");
  const [viewport, setViewport] = React.useState<PreviewViewport>("desktop");
  const [copied, setCopied] = React.useState<"" | "html" | "css">("");
  const [copyMessage, setCopyMessage] = React.useState("");
  const emptyTextareaRef = React.useRef<HTMLTextAreaElement>(null);
  const timerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const preset = getFormattingPreset(options.presetId);

  const runConvert = React.useCallback(
    (htmlToConvert: string, nextOptions: ConversionOptions) => {
      if (!htmlToConvert.trim()) return;
      const conversion = runConversionPipeline(htmlToConvert, nextOptions);
      setResult(conversion);
      setConvertedSourceHtml(htmlToConvert);
      setMode("marked");
      setCopyMessage("");
      setCopied("");
    },
    []
  );

  const handleConvert = () => {
    runConvert(sourceHtml, options);
  };

  const handleOptionsChange = (nextOptions: ConversionOptions) => {
    setOptions(nextOptions);
    if (convertedSourceHtml) {
      const updated = runConversionPipeline(convertedSourceHtml, nextOptions);
      setResult(updated);
    }
  };

  const handlePasteEmpty = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setSourceHtml(text);
        emptyTextareaRef.current?.focus();
      }
    } catch {
      emptyTextareaRef.current?.focus();
    }
  };

  const handleTrySample = () => {
    setSourceHtml(SAMPLE_NEURONWRITER_HTML);
    runConvert(SAMPLE_NEURONWRITER_HTML, options);
    setActiveTab("preview");
  };

  const handleCopy = async (text: string, target: "html" | "css") => {
    const ok = await writeClipboard(text);
    if (ok) {
      setCopied(target);
      setCopyMessage("");
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => setCopied(""), 2500);
    } else {
      setActiveTab(target);
      setCopyMessage(
        "The browser blocked copying. Select the code below and press Ctrl+C or ⌘C."
      );
    }
  };

  const handleReset = () => {
    setSourceHtml("");
    setConvertedSourceHtml("");
    setMode("edit");
    setOptions(DEFAULT_OPTIONS);
    setResult(null);
    setActiveTab("preview");
    setViewport("desktop");
    setCopied("");
    setCopyMessage("");
  };

  const isEditing = mode === "edit";
  const isStale = Boolean(result && isEditing);
  const hasSource = Boolean(sourceHtml.trim());

  return (
    <div className="app-shell flex flex-col bg-white font-sans text-[14px] leading-[1.5] text-[#16161A]">
      {/* Minimal Header */}
      <header className="box-border flex min-h-[64px] flex-none items-center justify-between gap-3 border-b border-[#E6E6EB] px-[clamp(14px,1.6vw,24px)] py-2">
        <div className="flex items-center gap-2.5">
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="28" height="28" rx="7" fill="#16161A" />
            <path
              d="M10 8.5 L5 14 L10 19.5 M18 8.5 L23 14 L18 19.5"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="14" cy="14" r="2" fill="#3DDC97" />
          </svg>
          <h1 className="m-0 whitespace-nowrap text-[16px] font-semibold tracking-[-0.015em] text-[#16161A]">
            Neuron to WP
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <p className="desktop-only m-0 mr-3 text-[#62626C]">
            Runs in your browser. Nothing is uploaded.
          </p>
          {result && (
            <>
              <button
                type="button"
                onClick={handleReset}
                className="ghost-btn min-h-[44px] whitespace-nowrap rounded-[10px] border-0 bg-transparent px-2.5 font-medium text-[#16161A]"
              >
                Start over
              </button>
              <button
                type="button"
                onClick={() => handleCopy(result.outputHtml, "html")}
                className="ink-btn min-h-[44px] min-w-[108px] whitespace-nowrap rounded-[10px] border-0 bg-[#16161A] px-3.5 font-medium text-white"
              >
                {copied === "html" ? "HTML copied" : "Copy HTML"}
              </button>
            </>
          )}
        </div>
      </header>

      {/* Empty State: Centered Composer */}
      {!result ? (
        <main className="box-border flex flex-1 flex-col items-center bg-[#FAFAFB] px-4 pb-10 pt-[clamp(40px,8vh,88px)]">
          <h2 className="m-0 text-balance text-center text-[clamp(34px,4vw,54px)] font-semibold leading-[1.04] tracking-[-0.045em] text-[#16161A]">
            Paste messy HTML. Copy clean HTML.
          </h2>
          <p className="mt-[18px] max-w-[54ch] text-balance text-center text-[17px] text-[#55555F]">
            Removes what NeuronWriter leaves behind. Keeps every word, link,
            list and table, ready for WordPress.
          </p>

          <div className="composer-box mt-9 w-full max-w-[820px] overflow-hidden rounded-[18px] border border-[#D9D9E0] bg-white shadow-[0_24px_60px_-28px_rgba(22,22,26,0.22)]">
            <textarea
              ref={emptyTextareaRef}
              aria-label="NeuronWriter HTML"
              value={sourceHtml}
              onChange={(e) => setSourceHtml(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                  e.preventDefault();
                  handleConvert();
                }
              }}
              spellCheck={false}
              placeholder="Paste your NeuronWriter export here"
              className="code-text box-border block h-[250px] w-full resize-none border-0 bg-transparent px-6 py-[22px] text-[#16161A]"
            />
            <div className="flex flex-wrap items-center justify-between gap-2.5 p-2.5">
              <div className="pl-3.5">
                <H1Segmented
                  labelId="h1-composer-label"
                  value={options.firstH1Mode}
                  onChange={(firstH1Mode) =>
                    setOptions({ ...options, firstH1Mode })
                  }
                  trackColor="#F0F0F3"
                />
              </div>

              <div className="ml-auto flex gap-1.5">
                <button
                  type="button"
                  onClick={handlePasteEmpty}
                  className="ghost-btn min-h-[44px] rounded-[10px] border-0 bg-transparent px-4 font-medium text-[#16161A]"
                >
                  Paste
                </button>
                {hasSource ? (
                  <button
                    type="button"
                    onClick={handleConvert}
                    className="ink-btn min-h-[44px] rounded-[10px] border-0 bg-[#16161A] px-[22px] font-medium text-white"
                  >
                    Convert
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="min-h-[44px] cursor-default rounded-[10px] border-0 bg-[#E9E9ED] px-[22px] font-medium text-[#5C5C66]"
                  >
                    Convert
                  </button>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleTrySample}
            className="ghost-btn mt-3.5 min-h-[44px] rounded-[10px] border-0 bg-transparent px-4 font-medium text-[#067A57]"
          >
            Try a sample article
          </button>

          <div className="code-text mt-auto flex flex-wrap items-center justify-center gap-x-[18px] gap-y-2 pt-7">
            <span className="text-[#9A4A5C]">
              <s>&lt;p data-pm-slice=&quot;1&quot;&gt;&lt;span style=&quot;color:#222&quot;&gt;</s>
              <span className="text-[#16161A]">Hello</span>
              <s>&lt;/span&gt;</s>
            </span>
            <span className="font-sans text-[#62626C]">becomes</span>
            <span className="rounded-[8px] bg-[#E2F6EC] px-2.5 py-[3px] text-[#16161A]">
              <span className="text-[#067A57]">&lt;p&gt;</span>Hello
              <span className="text-[#067A57]">&lt;/p&gt;</span>
            </span>
          </div>
        </main>
      ) : (
        /* Converted State: Full-Height Split Workbench */
        <main className="app-panes">
          {/* Source Pane */}
          <section
            aria-label="Source"
            className="source-pane flex min-h-0 min-w-0 flex-col border-r border-[#E6E6EB] bg-[#FAFAFB]"
          >
            <HtmlInput
              sourceHtml={sourceHtml}
              convertedSourceHtml={convertedSourceHtml}
              mode={mode}
              firstH1Mode={options.firstH1Mode}
              onChange={setSourceHtml}
              onEdit={() => setMode("edit")}
              onConvert={handleConvert}
            />
            <ConversionSettings
              options={options}
              onChange={handleOptionsChange}
            />
          </section>

          {/* Result Pane */}
          <section
            aria-label="Result"
            className="result-pane flex min-h-0 min-w-0 flex-col bg-white"
          >
            <PreviewToolbar
              activeTab={activeTab}
              onTabChange={(tab) => {
                setActiveTab(tab);
                setCopyMessage("");
              }}
              viewport={viewport}
              onViewportChange={setViewport}
            />

            {isStale && (
              <p
                role="status"
                className="m-0 flex-none bg-[#FFF6DF] px-6 py-[9px] text-[#6B4700]"
              >
                Convert again to update this result.
              </p>
            )}

            {copyMessage && (
              <p
                role="status"
                className="m-0 flex-none bg-[#FFF6DF] px-6 py-[9px] text-[#6B4700]"
              >
                {copyMessage}
              </p>
            )}

            {activeTab === "preview" && (
              <ConversionPreview
                previewHtml={result.previewHtml}
                sharedCss={result.sharedCss}
                viewport={viewport}
              />
            )}

            {activeTab === "html" && <HtmlOutput html={result.outputHtml} />}

            {activeTab === "css" && (
              <CssOutput
                css={result.sharedCss ?? preset.sharedCss}
                copied={copied === "css"}
                onCopy={() =>
                  handleCopy(result.sharedCss ?? preset.sharedCss, "css")
                }
              />
            )}

            <ConversionWarnings
              warnings={result.warnings}
              stats={result.stats}
            />
          </section>
        </main>
      )}
    </div>
  );
}
