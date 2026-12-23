"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import {
  UploadCloud,
  FileText,
  Scissors,
  Trash2,
  ShieldCheck,
  Download,
  Loader2,
  Files,
  ExternalLink,
  Info,
} from "lucide-react";

interface OutputFile {
  name: string;
  url: string;
  pagesCount: number;
  label: string;
  size: number;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function SplitPDFWorkspace() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pageCount, setPageCount] = useState(0);

  const [mode, setMode] = useState<"ranges" | "each-page">("ranges");
  const [rangeInput, setRangeInput] = useState("1-2, 3-4");

  const [outputFiles, setOutputFiles] = useState<OutputFile[]>([]);
  const [isReading, setIsReading] = useState(false);
  const [isSplitting, setIsSplitting] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const outputUrlsRef = useRef<string[]>([]);

  function clearOutputs() {
    outputUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    outputUrlsRef.current = [];
    setOutputFiles([]);
    setMessage("");
  }

  function clearPreview() {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreviewUrl(null);
  }

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
      outputUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      outputUrlsRef.current = [];
    };
  }, []);

  async function processSelectedFile(selectedFile: File) {
    clearOutputs();
    clearPreview();
    setFile(null);
    setPageCount(0);
    setError("");
    setIsReading(true);

    const isPDF =
      selectedFile.type === "application/pdf" ||
      selectedFile.name.toLowerCase().endsWith(".pdf");

    if (!isPDF) {
      setError("Please select a valid PDF file.");
      setIsReading(false);
      return;
    }

    try {
      const { PDFDocument } = await import("pdf-lib");
      const pdf = await PDFDocument.load(await selectedFile.arrayBuffer());
      const count = pdf.getPageCount();
      const url = URL.createObjectURL(selectedFile);

      previewUrlRef.current = url;
      setPreviewUrl(url);
      setFile(selectedFile);
      setPageCount(count);
      setRangeInput(
        count >= 2
          ? `1-${Math.ceil(count / 2)}, ${Math.ceil(count / 2) + 1}-${count}`
          : "1"
      );
      setMessage("PDF loaded successfully.");
    } catch {
      setError(
        "Unable to read this PDF. It may be damaged or password protected."
      );
    } finally {
      setIsReading(false);
    }
  }

  async function handleFileSelection(event: ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.target.files?.[0];
    event.target.value = "";
    if (!selectedFile) return;
    await processSelectedFile(selectedFile);
  }

  async function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const droppedFile = event.dataTransfer.files?.[0];
    if (!droppedFile) return;
    await processSelectedFile(droppedFile);
  }

  function resetWorkspace() {
    clearOutputs();
    clearPreview();
    setFile(null);
    setPageCount(0);
    setRangeInput("1-2, 3-4");
    setError("");
    setMessage("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  function createPageGroups(): number[][] {
    if (mode === "each-page") {
      return Array.from({ length: pageCount }, (_, index) => [index]);
    }

    if (!rangeInput.trim()) {
      throw new Error("Please enter page ranges.");
    }

    const ranges = rangeInput.split(",");
    const usedPages = new Set<number>();

    return ranges.map((range) => {
      const match = range.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);

      if (!match) {
        throw new Error("Invalid range. Example: 1-3, 4-6");
      }

      const start = Number(match[1]);
      const end = Number(match[2] || match[1]);

      if (start < 1 || end < start || end > pageCount) {
        throw new Error(
          `Invalid page range: ${range.trim()}. PDF has ${pageCount} pages.`
        );
      }

      const pages = Array.from(
        { length: end - start + 1 },
        (_, index) => start - 1 + index
      );

      for (const page of pages) {
        if (usedPages.has(page)) {
          throw new Error(
            "Page ranges cannot overlap. Please check your ranges."
          );
        }
        usedPages.add(page);
      }

      return pages;
    });
  }

  async function splitPDF() {
    if (!file) {
      setError("Please select a PDF file first.");
      return;
    }

    if (pageCount < 2 && mode === "each-page") {
      setError("This PDF must have at least two pages.");
      return;
    }

    setIsSplitting(true);
    setError("");
    clearOutputs();

    const generatedFiles: OutputFile[] = [];
    const generatedUrls: string[] = [];

    try {
      const { PDFDocument } = await import("pdf-lib");
      const originalPDF = await PDFDocument.load(await file.arrayBuffer());
      const pageGroups = createPageGroups();

      if (pageGroups.length === 0) {
        throw new Error("No pages selected.");
      }

      const baseName =
        file.name.replace(/\.pdf$/i, "").replace(/[^\w.-]+/g, "-") ||
        "document";

      for (const pages of pageGroups) {
        const newPDF = await PDFDocument.create();
        const copiedPages = await newPDF.copyPages(originalPDF, pages);
        copiedPages.forEach((page) => newPDF.addPage(page));

        const pdfBytes = await newPDF.save();
        const blob = new Blob([new Uint8Array(pdfBytes)], {
          type: "application/pdf",
        });

        const firstPage = pages[0] + 1;
        const lastPage = pages[pages.length - 1] + 1;
        const suffix =
          pages.length === 1
            ? `page-${firstPage}`
            : `pages-${firstPage}-${lastPage}`;
        const label =
          pages.length === 1
            ? `Page ${firstPage}`
            : `Pages ${firstPage}-${lastPage}`;

        const url = URL.createObjectURL(blob);
        generatedUrls.push(url);

        generatedFiles.push({
          name: `${baseName}-${suffix}.pdf`,
          url,
          pagesCount: pages.length,
          label,
          size: blob.size,
        });
      }

      outputUrlsRef.current = generatedUrls;
      setOutputFiles(generatedFiles);
      setMessage(
        `Successfully created ${generatedFiles.length} PDF file(s).`
      );
    } catch (err) {
      generatedUrls.forEach((url) => URL.revokeObjectURL(url));
      setError(
        err instanceof Error ? err.message : "Unable to split this PDF."
      );
    } finally {
      setIsSplitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        onChange={handleFileSelection}
        className="hidden"
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* LEFT BOX: Upload Area / PDF Preview / Split Output Cards */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="flex min-h-[420px] flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-8 xl:col-span-9"
        >
          {/* Header */}
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-800">
                {outputFiles.length > 0
                  ? `Split Results (${outputFiles.length})`
                  : file
                  ? "Selected PDF"
                  : "Upload PDF"}
              </h2>
              <p className="text-xs text-slate-500">
                {outputFiles.length > 0
                  ? "Click any card to preview or use Download button"
                  : file
                  ? `${pageCount} pages · ${formatFileSize(file.size)}`
                  : "Upload a PDF file to split it into multiple files"}
              </p>
            </div>

            {file && (
              <button
                type="button"
                onClick={resetWorkspace}
                disabled={isSplitting}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
              >
                <Trash2 size={14} />
                Remove
              </button>
            )}
          </div>

          {/* Empty Upload State */}
          {!file && !isReading && (
            <div
              onClick={() => inputRef.current?.click()}
              className="flex flex-1 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-8 text-center transition-colors hover:border-teal-400 hover:bg-teal-50/30"
            >
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                <UploadCloud size={26} />
              </div>

              <h3 className="text-sm font-bold text-slate-800">
                Click to upload or drag & drop PDF
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Select the PDF file you want to split
              </p>

              <button
                type="button"
                className="mt-5 rounded-xl bg-slate-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600"
              >
                Choose PDF File
              </button>
            </div>
          )}

          {/* Reading Spinner */}
          {isReading && (
            <div className="flex flex-1 items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 size={18} className="animate-spin text-teal-600" />
              Reading PDF...
            </div>
          )}

          {/* Centered PDF Preview OR Centered Split Output Cards */}
          {file && !isReading && (
            <div className="flex flex-1 flex-wrap items-center justify-center gap-4 py-2">
              {outputFiles.length === 0 ? (
                <div
                  onClick={() =>
                    previewUrl &&
                    window.open(previewUrl, "_blank", "noopener,noreferrer")
                  }
                  title="Click to open PDF"
                  className="group flex h-64 w-52 cursor-pointer flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3 transition-all hover:border-teal-300 hover:bg-white hover:shadow-md"
                >
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="rounded bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600 ring-1 ring-slate-200">
                      {pageCount} pages
                    </span>
                    <ExternalLink
                      size={13}
                      className="text-slate-400 opacity-0 transition-opacity group-hover:opacity-100"
                    />
                  </div>

                  <div className="relative flex flex-1 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white">
                    {previewUrl && (
                      <iframe
                        src={`${previewUrl}#page=1&toolbar=0&navpanes=0&scrollbar=0&view=Fit`}
                        title={file.name}
                        className="pointer-events-none h-full w-full border-0"
                      />
                    )}
                    <div className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center bg-slate-50">
                      <FileText size={28} className="text-rose-500" />
                    </div>
                  </div>

                  <div className="mt-2 text-center">
                    <p
                      title={file.name}
                      className="truncate text-[11px] font-semibold text-slate-700 group-hover:text-teal-700"
                    >
                      {file.name}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {formatFileSize(file.size)}
                    </p>
                  </div>
                </div>
              ) : (
                outputFiles.map((output, index) => (
                  <div
                    key={output.name}
                    onClick={() =>
                      window.open(output.url, "_blank", "noopener,noreferrer")
                    }
                    title="Click to preview split PDF"
                    className="group flex h-64 w-48 cursor-pointer flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 transition-all hover:border-teal-300 hover:bg-white hover:shadow-md"
                  >
                    {/* Card Top Info */}
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-600 ring-1 ring-slate-200">
                        #{index + 1} · {output.label}
                      </span>
                      <ExternalLink
                        size={12}
                        className="text-slate-400 opacity-0 transition-opacity group-hover:opacity-100"
                      />
                    </div>

                    {/* Real Split PDF First-Page Preview */}
                    <div className="relative flex flex-1 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white">
                      <iframe
                        src={`${output.url}#page=1&toolbar=0&navpanes=0&scrollbar=0&view=Fit`}
                        title={output.name}
                        className="pointer-events-none h-full w-full border-0"
                      />
                      <div className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center bg-slate-50">
                        <FileText size={24} className="text-teal-600" />
                      </div>
                    </div>

                    {/* File Name, Size & Download */}
                    <div className="mt-2 space-y-1.5">
                      <div className="text-center">
                        <p
                          title={output.name}
                          className="truncate text-[11px] font-semibold text-slate-700 group-hover:text-teal-700"
                        >
                          {output.name}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {output.pagesCount}{" "}
                          {output.pagesCount === 1 ? "page" : "pages"} ·{" "}
                          {formatFileSize(output.size)}
                        </p>
                      </div>

                      <a
                        href={output.url}
                        download={output.name}
                        onClick={(e) => e.stopPropagation()}
                        className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-700 px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-teal-600"
                      >
                        <Download size={12} />
                        Download
                      </a>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Privacy Footer */}
          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <ShieldCheck size={14} className="text-teal-600" />
            Your PDF is processed locally in your browser.
          </div>
        </div>

        {/* RIGHT BOX: Split Options & Action Button */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4 xl:col-span-3">
          <div>
            <h1 className="border-b border-slate-100 pb-3 text-lg font-bold text-slate-800">
              Split PDF
            </h1>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setMode("ranges");
                  clearOutputs();
                  setError("");
                }}
                disabled={isSplitting}
                className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                  mode === "ranges"
                    ? "border-teal-500 bg-teal-50/70"
                    : "border-slate-200 bg-white hover:border-teal-300"
                }`}
              >
                <Files size={18} className="mt-0.5 shrink-0 text-teal-600" />
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    Custom Page Ranges
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Split by ranges like 1-3, 4-6.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode("each-page");
                  clearOutputs();
                  setError("");
                }}
                disabled={isSplitting}
                className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                  mode === "each-page"
                    ? "border-teal-500 bg-teal-50/70"
                    : "border-slate-200 bg-white hover:border-teal-300"
                }`}
              >
                <Scissors size={18} className="mt-0.5 shrink-0 text-teal-600" />
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    Split Every Page
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    One PDF file per page.
                  </p>
                </div>
              </button>
            </div>

            {mode === "ranges" && file && (
              <div className="mt-4">
                <label
                  htmlFor="page-ranges"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Enter Page Ranges
                </label>
                <input
                  id="page-ranges"
                  type="text"
                  value={rangeInput}
                  onChange={(event) => {
                    setRangeInput(event.target.value);
                    setError("");
                    clearOutputs();
                  }}
                  placeholder="Example: 1-3, 4-6"
                  disabled={isSplitting}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-800 outline-none placeholder:text-slate-400 focus:border-teal-400 focus:ring-2 focus:ring-teal-50"
                />
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Total {pageCount} pages. Separate ranges with commas.
                </p>
              </div>
            )}

            {mode === "each-page" && file && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-teal-200 bg-teal-50/70 p-3 text-[11px] text-slate-600">
                <Info size={14} className="mt-0.5 shrink-0 text-teal-600" />
                <p>Every page will become a separate PDF ({pageCount} files).</p>
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-600"
              >
                {error}
              </p>
            )}

            {message && !error && (
              <p
                role="status"
                className="mt-4 rounded-xl border border-teal-200 bg-teal-50 p-2.5 text-xs text-teal-700"
              >
                {message}
              </p>
            )}
          </div>

          <div className="mt-6">
            <button
              type="button"
              onClick={splitPDF}
              disabled={!file || isSplitting || isReading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {isSplitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Splitting PDF...
                </>
              ) : (
                <>
                  <Scissors size={16} />
                  Split PDF
                </>
              )}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
