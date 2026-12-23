"use client";

import { useEffect, useRef, useState } from "react";
import {
  UploadCloud,
  FileText,
  Download,
  ShieldCheck,
  CheckCircle2,
  Loader2,
  Trash2,
} from "lucide-react";

type PaperSize = "A4" | "Letter" | "Original";
type Orientation = "auto" | "portrait" | "landscape";

interface SvgDimensions {
  width: number;
  height: number;
}

function parseSvgLength(value: string | null): number | null {
  if (!value) return null;

  const match = value
    .trim()
    .match(/^([0-9]*\.?[0-9]+)\s*(px|pt|pc|mm|cm|in)?$/i);

  if (!match) return null;

  const number = Number(match[1]);
  const unit = (match[2] || "px").toLowerCase();

  if (!Number.isFinite(number) || number <= 0) return null;

  const multipliers: Record<string, number> = {
    px: 1,
    pt: 96 / 72,
    pc: 16,
    mm: 96 / 25.4,
    cm: 96 / 2.54,
    in: 96,
  };

  return number * multipliers[unit];
}

function inspectAndPrepareSvg(source: string): {
  svg: string;
  dimensions: SvgDimensions;
} {
  const parser = new DOMParser();
  const document = parser.parseFromString(source, "image/svg+xml");

  if (document.querySelector("parsererror")) {
    throw new Error("Invalid SVG file. Please upload a valid SVG.");
  }

  const root = document.documentElement;

  if (root.localName.toLowerCase() !== "svg") {
    throw new Error("The uploaded file does not contain an SVG element.");
  }

  // Remove executable or embedded HTML content.
  root
    .querySelectorAll(
      "script, foreignObject, iframe, object, embed, audio, video"
    )
    .forEach((element) => element.remove());

  // Remove event handlers and unsafe external references.
  const elements = [root, ...Array.from(root.querySelectorAll("*"))];

  for (const element of elements) {
    for (const attribute of Array.from(element.attributes)) {
      const name = attribute.name.toLowerCase();
      const value = attribute.value.trim();

      if (name.startsWith("on")) {
        element.removeAttribute(attribute.name);
        continue;
      }

      if (name === "href" || name === "xlink:href") {
        const isLocalReference = value.startsWith("#");
        const isSafeRasterData =
          /^data:image\/(png|jpeg|webp);base64,/i.test(value);

        if (!isLocalReference && !isSafeRasterData) {
          element.removeAttribute(attribute.name);
        }
      }

      if (/javascript:|vbscript:/i.test(value)) {
        element.removeAttribute(attribute.name);
        continue;
      }

      if (
        name === "style" &&
        /@import|url\(\s*(['"]?)(?!#|data:image\/(?:png|jpeg|webp);base64,)/i.test(
          value
        )
      ) {
        element.removeAttribute(attribute.name);
      }
    }
  }

  // Remove stylesheets that attempt to load external resources.
  root.querySelectorAll("style").forEach((styleElement) => {
    const css = styleElement.textContent || "";

    if (
      /@import|url\(\s*(['"]?)(?!#|data:image\/(?:png|jpeg|webp);base64,)/i.test(
        css
      )
    ) {
      styleElement.remove();
    }
  });

  const viewBox = root
    .getAttribute("viewBox")
    ?.trim()
    .split(/[\s,]+/)
    .map(Number);

  const hasValidViewBox =
    viewBox?.length === 4 &&
    viewBox.every(Number.isFinite) &&
    viewBox[2] > 0 &&
    viewBox[3] > 0;

  let width = parseSvgLength(root.getAttribute("width"));
  let height = parseSvgLength(root.getAttribute("height"));

  if (hasValidViewBox && (!width || !height)) {
    const [, , viewWidth, viewHeight] = viewBox;

    if (!width && !height) {
      width = viewWidth;
      height = viewHeight;
    } else if (!width) {
      width = (height! * viewWidth) / viewHeight;
    } else {
      height = (width * viewHeight) / viewWidth;
    }
  }

  if (!width || !height) {
    throw new Error(
      "SVG dimensions are missing. Add width and height or a valid viewBox."
    );
  }

  if (width > 50000 || height > 50000 || width * height > 500000000) {
    throw new Error(
      "SVG dimensions are too large. Please upload a smaller SVG."
    );
  }

  root.setAttribute("width", `${width}px`);
  root.setAttribute("height", `${height}px`);

  if (!root.hasAttribute("xmlns")) {
    root.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  }

  return {
    svg: new XMLSerializer().serializeToString(document),
    dimensions: { width, height },
  };
}

function loadSvgImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(new Error("The SVG preview could not be rendered."));
    image.src = url;
  });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function SVGToPDFWorkspace() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [fileSize, setFileSize] = useState(0);
  const [dimensions, setDimensions] = useState<SvgDimensions | null>(null);

  const [paperSize, setPaperSize] = useState<PaperSize>("A4");
  const [orientation, setOrientation] = useState<Orientation>("auto");
  const [margin, setMargin] = useState(24);

  const [isDragging, setIsDragging] = useState(false);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputSize, setOutputSize] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    };
  }, [sourceUrl]);

  useEffect(() => {
    return () => {
      if (outputUrl) URL.revokeObjectURL(outputUrl);
    };
  }, [outputUrl]);

  const clearOutput = () => {
    setOutputUrl(null);
    setOutputSize(0);
  };

  const handleFile = async (file?: File) => {
    if (!file) return;

    setError("");
    clearOutput();

    if (!file.name.toLowerCase().endsWith(".svg")) {
      setError("Please upload a file with the .svg extension.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("SVG file size must be less than 10 MB.");
      return;
    }

    try {
      const source = await file.text();
      const prepared = inspectAndPrepareSvg(source);

      const blob = new Blob([prepared.svg], {
        type: "image/svg+xml;charset=utf-8",
      });

      const url = URL.createObjectURL(blob);

      setSourceUrl(url);
      setFileName(file.name.replace(/\.svg$/i, ""));
      setFileSize(file.size);
      setDimensions(prepared.dimensions);
      setPaperSize("A4");
      setOrientation("auto");
      setMargin(24);
    } catch (err) {
      setSourceUrl(null);
      setDimensions(null);
      setError(
        err instanceof Error ? err.message : "Could not read this SVG file."
      );
    }
  };

  const convertToPdf = async () => {
    if (!sourceUrl || !dimensions) {
      setError("Please upload an SVG file first.");
      return;
    }

    setIsProcessing(true);
    setError("");
    clearOutput();

    try {
      const { PDFDocument } = await import("pdf-lib");
      const image = await loadSvgImage(sourceUrl);

      const maxPixels = 18000000;
      const maxDimension = 6000;

      const scale = Math.min(
        2,
        Math.sqrt(maxPixels / (dimensions.width * dimensions.height)),
        maxDimension / dimensions.width,
        maxDimension / dimensions.height
      );

      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(dimensions.width * scale));
      canvas.height = Math.max(1, Math.round(dimensions.height * scale));

      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Your browser could not create an image canvas.");
      }

      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      const pngBlob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, "image/png");
      });

      if (!pngBlob) {
        throw new Error("Could not render the SVG as an image.");
      }

      const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());

      const pdf = await PDFDocument.create();
      pdf.setTitle(`${fileName || "SVG"} - UTLIVO`);
      pdf.setCreator("UTLIVO SVG to PDF Converter");

      const embeddedImage = await pdf.embedPng(pngBytes);
      const aspectRatio = dimensions.width / dimensions.height;

      let pageWidth: number;
      let pageHeight: number;

      if (paperSize === "Original") {
        const pointScale = Math.min(
          0.75,
          14400 / dimensions.width,
          14400 / dimensions.height
        );

        pageWidth = dimensions.width * pointScale;
        pageHeight = dimensions.height * pointScale;
      } else {
        const baseWidth = paperSize === "A4" ? 595.28 : 612;
        const baseHeight = paperSize === "A4" ? 841.89 : 792;

        const landscape =
          orientation === "landscape" ||
          (orientation === "auto" && aspectRatio > 1);

        pageWidth = landscape ? baseHeight : baseWidth;
        pageHeight = landscape ? baseWidth : baseHeight;
      }

      const safeMargin =
        paperSize === "Original"
          ? Math.min(margin, pageWidth / 5, pageHeight / 5)
          : Math.min(margin, 100);

      const availableWidth = pageWidth - safeMargin * 2;
      const availableHeight = pageHeight - safeMargin * 2;

      const fitScale = Math.min(
        availableWidth / embeddedImage.width,
        availableHeight / embeddedImage.height
      );

      const drawWidth = embeddedImage.width * fitScale;
      const drawHeight = embeddedImage.height * fitScale;

      const page = pdf.addPage([pageWidth, pageHeight]);

      page.drawImage(embeddedImage, {
        x: (pageWidth - drawWidth) / 2,
        y: (pageHeight - drawHeight) / 2,
        width: drawWidth,
        height: drawHeight,
      });

      const pdfBytes = await pdf.save();
      const pdfBuffer = pdfBytes.buffer.slice(
        pdfBytes.byteOffset,
        pdfBytes.byteOffset + pdfBytes.byteLength
      ) as ArrayBuffer;

      const blob = new Blob([pdfBuffer], {
        type: "application/pdf",
      });

      const url = URL.createObjectURL(blob);
      setOutputUrl(url);
      setOutputSize(blob.size);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "SVG to PDF conversion failed. Please try another file."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadPdf = () => {
    if (!outputUrl) return;
    const link = document.createElement("a");
    link.href = outputUrl;
    link.download = `${fileName || "converted"}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const resetWorkspace = () => {
    setSourceUrl(null);
    setFileName("");
    setFileSize(0);
    setDimensions(null);
    setOutputUrl(null);
    setOutputSize(0);
    setError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <input
        ref={fileInputRef}
        type="file"
        accept=".svg,image/svg+xml"
        className="hidden"
        onChange={(event) => void handleFile(event.target.files?.[0])}
      />

      {/* Fixed height 2-box grid so page never stretches or scrolls */}
      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-11rem)] lg:grid-cols-12">
        {/* LEFT BOX: Upload Area & SVG Preview */}
        <div
          onDragOver={(event) => {
            event.preventDefault();
            if (!isProcessing) setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setIsDragging(false);
            if (!isProcessing) {
              void handleFile(event.dataTransfer.files?.[0]);
            }
          }}
          className={`flex min-h-[420px] flex-col overflow-hidden rounded-2xl border p-4 shadow-sm transition-colors lg:col-span-8 lg:h-full xl:col-span-9 ${
            isDragging
              ? "border-teal-400 bg-teal-50/40"
              : "border-slate-200 bg-white"
          }`}
        >
          {/* Header */}
          <div className="mb-3 flex shrink-0 items-center justify-between border-b border-slate-100 pb-3">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                {sourceUrl ? `${fileName}.svg` : "Upload SVG File"}
              </h2>
              <p className="text-xs text-slate-500">
                {sourceUrl && dimensions
                  ? `${formatBytes(fileSize)} · ${Math.round(
                      dimensions.width
                    )} × ${Math.round(dimensions.height)} px`
                  : "SVG format only · Maximum size 10 MB"}
              </p>
            </div>

            {sourceUrl && (
              <button
                type="button"
                onClick={resetWorkspace}
                disabled={isProcessing}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
              >
                <Trash2 size={14} />
                Remove
              </button>
            )}
          </div>

          {/* Empty Upload State */}
          {!sourceUrl ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="flex flex-1 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-8 text-center transition-colors hover:border-teal-400 hover:bg-teal-50/30"
            >
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                <UploadCloud size={26} />
              </div>

              <h3 className="text-sm font-bold text-slate-800">
                Click to upload or drag & drop SVG file
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Convert vector SVG artwork into a crisp downloadable PDF
              </p>

              <button
                type="button"
                className="mt-5 rounded-xl bg-slate-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600"
              >
                Choose SVG File
              </button>
            </div>
          ) : (
            <div className="flex flex-1 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <img
                src={sourceUrl}
                alt="SVG file preview"
                className="max-h-full max-w-full rounded-md object-contain shadow-sm"
              />
            </div>
          )}

          {/* Privacy Footer */}
          <div className="mt-3 flex shrink-0 items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <ShieldCheck size={14} className="text-teal-600" />
            SVG parsing and PDF generation run locally in your browser.
          </div>
        </div>

        {/* RIGHT BOX: Zero-Scroll Compact Settings & Action Button */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div className="space-y-3">
            <h1 className="border-b border-slate-100 pb-2 text-base font-bold text-slate-800">
              SVG to PDF
            </h1>

            {/* Page Size */}
            <div>
              <label
                htmlFor="svg-paper-size"
                className="mb-1 block text-[11px] font-semibold text-slate-700"
              >
                Page Size
              </label>
              <select
                id="svg-paper-size"
                value={paperSize}
                onChange={(event) => {
                  setPaperSize(event.target.value as PaperSize);
                  clearOutput();
                }}
                disabled={!sourceUrl || isProcessing}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-50"
              >
                <option value="A4">A4</option>
                <option value="Letter">US Letter</option>
                <option value="Original">Original SVG Size</option>
              </select>
            </div>

            {/* Orientation */}
            <div>
              <label
                htmlFor="svg-orientation"
                className="mb-1 block text-[11px] font-semibold text-slate-700"
              >
                Orientation
              </label>
              <select
                id="svg-orientation"
                value={orientation}
                onChange={(event) => {
                  setOrientation(event.target.value as Orientation);
                  clearOutput();
                }}
                disabled={
                  !sourceUrl || paperSize === "Original" || isProcessing
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-50"
              >
                <option value="auto">Auto Detect</option>
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </div>

            {/* Page Margin */}
            <div>
              <label
                htmlFor="svg-margin"
                className="mb-1 block text-[11px] font-semibold text-slate-700"
              >
                Page Margin
              </label>
              <select
                id="svg-margin"
                value={margin}
                onChange={(event) => {
                  setMargin(Number(event.target.value));
                  clearOutput();
                }}
                disabled={!sourceUrl || isProcessing}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-50"
              >
                <option value={0}>No Margin</option>
                <option value={16}>Small (16 pt)</option>
                <option value={24}>Normal (24 pt)</option>
                <option value={40}>Large (40 pt)</option>
              </select>
            </div>

            {/* Compact 3-Column Summary Stats */}
            <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 py-1.5 text-center">
              <div>
                <p className="text-[10px] text-slate-500">SVG</p>
                <p className="text-[11px] font-bold text-slate-800">
                  {sourceUrl ? formatBytes(fileSize) : "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Size</p>
                <p className="text-[11px] font-bold text-slate-800">
                  {dimensions
                    ? `${Math.round(dimensions.width)}×${Math.round(
                        dimensions.height
                      )}`
                    : "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">PDF</p>
                <p className="text-[11px] font-bold text-teal-700">
                  {outputUrl ? formatBytes(outputSize) : "—"}
                </p>
              </div>
            </div>

            {/* Alerts */}
            {error && (
              <p
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 p-2 text-[11px] text-rose-600"
              >
                {error}
              </p>
            )}

            {outputUrl && (
              <div className="flex items-center justify-between rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-2 text-[11px] text-teal-700">
                <span className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 size={14} className="shrink-0" />
                  PDF Ready
                </span>
                <a
                  href={outputUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold underline hover:text-teal-800"
                >
                  Preview
                </a>
              </div>
            )}
          </div>

          {/* Bottom Actions */}
          <div className="mt-3 space-y-1.5">
            <button
              type="button"
              onClick={convertToPdf}
              disabled={!sourceUrl || isProcessing}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {isProcessing ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Converting...
                </>
              ) : (
                <>
                  <FileText size={16} />
                  Convert to PDF
                </>
              )}
            </button>

            {outputUrl && (
              <button
                type="button"
                onClick={downloadPdf}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2 text-xs font-bold text-teal-700 transition-colors hover:bg-teal-100"
              >
                <Download size={15} />
                Download PDF
              </button>
            )}

            {sourceUrl && !outputUrl && (
              <button
                type="button"
                onClick={resetWorkspace}
                disabled={isProcessing}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:text-teal-600 disabled:opacity-50"
              >
                Upload Another SVG
              </button>
            )}

            <p className="text-center text-[10px] leading-tight text-slate-400">
              SVG → high-res PNG in PDF · Max 10 MB
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
