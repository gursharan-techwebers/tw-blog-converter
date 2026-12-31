"use client";

import * as React from "react";
import { ConversionPreview } from "@/components/conversion-preview";
import { ConversionSettings } from "@/components/conversion-settings";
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

  const handleLoadSampleInEditor = () => {
    setSourceHtml(SAMPLE_NEURONWRITER_HTML);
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

  return (
    <div className="min-h-screen box-border bg-[#E6EDEB] font-sans text-[15px] leading-[1.45] text-[#10302F]">
      {/* Deep Teal Header */}
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 bg-[#0E3B3A] px-6 py-3.5 text-white">
        <div className="flex items-center gap-3">
          <svg
            width="36"
            height="36"
            viewBox="0 0 36 36"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="36" height="36" rx="8" fill="#F6B73C" />
            <path
              d="M13 10 L6.5 18 L13 26 M23 10 L29.5 18 L23 26"
              fill="none"
              stroke="#0E3B3A"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M14.5 18 H21.5"
              stroke="#0E3B3A"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
          <div>
            <h1 className="m-0 text-[19px] font-bold leading-[1.2] tracking-[-0.01em] text-white">
              Neuron to WP
            </h1>
            <p className="m-0 mt-0.5 text-[14px] text-[#BFD6D3]">
              Clean NeuronWriter HTML for WordPress
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
          <p className="m-0 flex items-center gap-2 text-[14px] text-[#D6E6E3]">
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="7" width="10" height="7" rx="1.5" />
              <path d="M5 7 V5 a3 3 0 0 1 6 0 V7" />
            </svg>
            Your content stays in this browser
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[44px] cursor-pointer rounded-lg border border-[#6F9793] bg-transparent px-4 font-semibold text-white transition-colors hover:bg-white/10"
          >
            Start over
          </button>
        </div>
      </header>

      {/* Main Two-Column Workbench */}
      <main className="mx-auto box-border flex max-w-[1720px] flex-wrap items-start gap-5 px-[clamp(12px,1.7vw,24px)] pb-8 pt-5">
        {/* Source Panel */}
        <section
          aria-label="Source"
          className="min-w-0 flex-[1_1_340px] overflow-hidden rounded-[10px] border border-[#C5D4D1] bg-white"
        >
          <HtmlInput
            sourceHtml={sourceHtml}
            convertedSourceHtml={convertedSourceHtml}
            mode={mode}
            firstH1Mode={options.firstH1Mode}
            onChange={setSourceHtml}
            onLoadSample={handleLoadSampleInEditor}
            onEdit={() => setMode("edit")}
            onShortcutConvert={handleConvert}
          />
          <ConversionSettings
            options={options}
            onChange={handleOptionsChange}
            editing={isEditing}
            hasSource={Boolean(sourceHtml.trim())}
            sourceLength={sourceHtml.length}
            onConvert={handleConvert}
          />
        </section>

        {/* Result Panel */}
        <section
          aria-label="Result"
          className="min-w-[min(100%,320px)] flex-[1.75_1_480px] overflow-hidden rounded-[10px] border border-[#C5D4D1] bg-white"
        >
          {!result ? (
            <div className="box-border flex min-h-[780px] flex-col justify-center gap-7 p-[clamp(24px,5vw,72px)]">
              <h2 className="m-0 max-w-[18ch] text-[clamp(30px,3.4vw,46px)] font-bold leading-[1.08] tracking-[-0.025em] text-[#10302F]">
                Your article comes out clean and intact
              </h2>

              <div className="max-w-[660px] overflow-hidden rounded-[10px] border border-[#C5D4D1] font-mono text-[14px] leading-[1.8] [overflow-wrap:anywhere]">
                <div className="bg-white px-5 py-4">
                  &lt;p
                  <s className="bg-[#FBE6DA] text-[#8A3410]">
                    {" "}
                    data-pm-slice=&quot;1 1&quot;
                  </s>
                  &gt;
                  <s className="bg-[#FBE6DA] text-[#8A3410]">
                    &lt;span style=&quot;color:#222&quot;&gt;
                  </s>
                  Sensitivity finds true positives.
                  <s className="bg-[#FBE6DA] text-[#8A3410]">&lt;/span&gt;</s>
                  &lt;/p&gt;
                </div>
                <div className="border-t border-[#C5D4D1] bg-[#E3F1EC] px-5 py-4">
                  &lt;p&gt;Sensitivity finds true positives.&lt;/p&gt;
                </div>
              </div>

              <p className="m-0 max-w-[58ch] text-[17px] leading-[1.55] text-[#33504E]">
                Editor leftovers go. Your words, links, lists and tables stay in
                the same order. You will see every removal here before you copy
                anything.
              </p>

              <div>
                <button
                  type="button"
                  onClick={handleTrySample}
                  className="min-h-[48px] cursor-pointer rounded-lg border border-[#0E3B3A] bg-white px-5 text-[16px] font-semibold text-[#10302F] transition-colors hover:bg-[#EFF4F3]"
                >
                  Try it with a sample article
                </button>
              </div>
            </div>
          ) : (
            <>
              <PreviewToolbar
                activeTab={activeTab}
                onTabChange={(tab) => {
                  setActiveTab(tab);
                  setCopyMessage("");
                }}
                copiedHtml={copied === "html"}
                onCopyHtml={() => handleCopy(result.outputHtml, "html")}
              />

              {isStale && (
                <p
                  role="status"
                  className="m-0 bg-[#FFF0CF] px-[18px] py-2.5 text-[14px] text-[#10302F]"
                >
                  You are editing the source. Convert again to update this
                  result.
                </p>
              )}

              {copyMessage && (
                <p
                  role="status"
                  className="m-0 bg-[#E3F1EC] px-[18px] py-2.5 text-[14px] text-[#10302F]"
                >
                  {copyMessage}
                </p>
              )}

              {activeTab === "preview" && (
                <ConversionPreview
                  previewHtml={result.previewHtml}
                  sharedCss={result.sharedCss}
                  viewport={viewport}
                  onViewportChange={setViewport}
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
            </>
          )}
        </section>
      </main>
    </div>
  );
}
