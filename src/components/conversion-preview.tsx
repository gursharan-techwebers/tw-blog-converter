"use client";

import * as React from "react";
import { buildPreviewSrcDoc } from "@/lib/conversion-pipeline";
import type { PreviewViewport } from "@/types/conversion";

interface ConversionPreviewProps {
  previewHtml: string;
  sharedCss: string;
  viewport: PreviewViewport;
}

export function ConversionPreview({
  previewHtml,
  sharedCss,
  viewport,
}: ConversionPreviewProps) {
  const srcDoc = React.useMemo(
    () => buildPreviewSrcDoc(previewHtml, sharedCss),
    [previewHtml, sharedCss]
  );

  const isMobile = viewport === "mobile";

  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Article preview"
      className="pane-scroll flex flex-col px-[clamp(14px,3vw,40px)] pb-6 pt-3"
    >
      <div
        className="mx-auto box-border flex min-h-full w-full flex-1 flex-col overflow-hidden rounded-[24px] bg-white transition-[max-width,padding,border-color] duration-200"
        style={{
          maxWidth: isMobile ? "390px" : "700px",
          padding: isMobile ? "24px 18px" : "0",
          border: isMobile ? "1px solid #D9D9E0" : "1px solid transparent",
        }}
      >
        <iframe
          title="Article preview"
          sandbox=""
          srcDoc={srcDoc}
          className="block min-h-[520px] w-full flex-1 border-0 bg-white"
        />
      </div>
    </div>
  );
}
