"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import {
  FileText,
  UploadCloud,
  Download,
  ShieldCheck,
  Trash2,
  Loader2,
  CheckCircle2,
  Copy,
} from "lucide-react";

const MAX_FILE_SIZE = 25 * 1024 * 1024;
const MAX_PAGES = 100;
const PREVIEW_LENGTH = 12000;

interface PositionedText {
  str: string;
  x: number;
  y: number;
  width: number;
}

interface ExtractedPage {
  pageNumber: number;
  text: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function cleanFileName(name: string): string {
  return name.replace(/\.pdf$/i, "").replace(/[\\/:*?"<>|]/g, "-");
}

function extractPageText(items: PositionedText[]): string {
  const sortedItems = [...items].sort((a, b) => {
    if (Math.abs(a.y - b.y) > 3) {
      return b.y - a.y;
    }
    return a.x - b.x;
  });

  const lines: { y: number; items: PositionedText[] }[] = [];

  for (const item of sortedItems) {
    const existingLine = lines.find((line) => Math.abs(line.y - item.y) <= 3);

    if (existingLine) {
      existingLine.items.push(item);
    } else {
      lines.push({ y: item.y, items: [item] });
    }
  }

  return lines
    .sort((a, b) => b.y - a.y)
    .map((line) => {
      const orderedItems = line.items.sort((a, b) => a.x - b.x);
      let lineText = "";
      let previousEndX: number | null = null;

      for (const item of orderedItems) {
        const text = item.str;
        if (!text) continue;

        if (lineText.length > 0) {
          const gap = previousEndX === null ? 0 : item.x - previousEndX;
          if (gap > 1.5 && !lineText.endsWith(" ") && !text.startsWith(" ")) {
            lineText += " ";
          }
        }

        lineText += text;
        previousEndX = item.x + item.width;
      }

      return lineText.replace(/[ \t]+/g, " ").trim();
    })
    .filter(Boolean)
    .join("\n");
}

export default function PDFToTXTWorkspace() {
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pages, setPages] = useState<ExtractedPage[]>([]);
  const [activeTab, setActiveTab] = useState<"text" | "pdf">("text");

  const [preservePageBreaks, setPreservePageBreaks] = useState(true);
  const [includePageNumbers, setIncludePageNumbers] = useState(false);
  const [removeExtraBlankLines, setRemoveExtraBlankLines] = useState(false);

  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const finalText = useMemo(() => {
    const pageTexts = pages.map((page) => {
      if (includePageNumbers) {
        return `--- Page ${page.pageNumber} ---\n${page.text}`;
      }
      return page.text;
    });

    let text = pageTexts.join(preservePageBreaks ? "\n\n" : "\n");

    if (removeExtraBlankLines) {
      text = text.replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n");
    }

    return text;
  }, [pages, preservePageBreaks, includePageNumbers, removeExtraBlankLines]);

  const wordCount = useMemo(() => {
    const trimmed = finalText.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [finalText]);

  const characterCount = finalText.length;
  const totalPages = pages.length;

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const loadPDF = async (selectedFile: File) => {
    setError("");
    setSuccess("");
    setPages([]);
    setActiveTab("text");
    setProgress(0);

    if (!selectedFile.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a valid PDF file.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("File size must be less than 25 MB.");
      return;
    }

    setFile(selectedFile);
    setPreviewUrl(URL.createObjectURL(selectedFile));
    setIsLoading(true);
    setProgressText("Loading PDF processing engine...");

    let cleanup: (() => Promise<void>) | null = null;

    try {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

      const pdfBytes = new Uint8Array(await selectedFile.arrayBuffer());
      const loadingTask = pdfjs.getDocument({ data: pdfBytes });
      cleanup = () => loadingTask.destroy();

      setProgressText("Reading PDF document...");
      const pdf = await loadingTask.promise;

      if (pdf.numPages > MAX_PAGES) {
        throw new Error(
          `This PDF has ${pdf.numPages} pages. Maximum supported pages: ${MAX_PAGES}.`
        );
      }

      const extractedPages: ExtractedPage[] = [];
      let totalCharacters = 0;

      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        setProgressText(
          `Extracting text from page ${pageNumber} of ${pdf.numPages}...`
        );

        const page = await pdf.getPage(pageNumber);
        const textContent = await page.getTextContent();
        const items: PositionedText[] = [];

        for (const rawItem of textContent.items) {
          if (
            "str" in rawItem &&
            "transform" in rawItem &&
            typeof rawItem.str === "string" &&
            Array.isArray(rawItem.transform)
          ) {
            const x = Number(rawItem.transform[4]);
            const y = Number(rawItem.transform[5]);
            const width = Number(rawItem.width ?? 0);

            if (rawItem.str.trim() && Number.isFinite(x) && Number.isFinite(y)) {
              items.push({
                str: rawItem.str,
                x,
                y,
                width: Number.isFinite(width) ? width : 0,
              });
            }
          }
        }

        const pageText = extractPageText(items);
        extractedPages.push({ pageNumber, text: pageText });
        totalCharacters += pageText.length;

        page.cleanup();
        setProgress(Math.round((pageNumber / pdf.numPages) * 90));

        if (totalCharacters > 10_000_000) {
          throw new Error(
            "Extracted text is too large. Please use a smaller PDF."
          );
        }
      }

      if (!extractedPages.some((page) => page.text.trim())) {
        throw new Error("NO_TEXT_FOUND");
      }

      setPages(extractedPages);
      setProgress(100);
      setProgressText("Text extraction completed.");
    } catch (err) {
      console.error("PDF to TXT extraction error:", err);
      setFile(null);
      setPages([]);
      setPreviewUrl(null);

      if (err instanceof Error && err.message === "NO_TEXT_FOUND") {
        setError(
          "No selectable text was found. This may be a scanned PDF. OCR is not included in this version."
        );
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to extract text from this PDF."
        );
      }

      setProgressText("");
    } finally {
      if (cleanup) {
        try {
          await cleanup();
        } catch (cleanupError) {
          console.warn("PDF cleanup warning:", cleanupError);
        }
      }
      setIsLoading(false);
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      await loadPDF(selectedFile);
    }
    event.target.value = "";
  };

  const handleDrop = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    if (isLoading || isDownloading) return;

    const selectedFile = event.dataTransfer.files?.[0];
    if (selectedFile) {
      await loadPDF(selectedFile);
    }
  };

  const resetWorkspace = () => {
    setFile(null);
    setPages([]);
    setPreviewUrl(null);
    setActiveTab("text");
    setError("");
    setSuccess("");
    setProgress(0);
    setProgressText("");
    setPreservePageBreaks(true);
    setIncludePageNumbers(false);
    setRemoveExtraBlankLines(false);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const downloadTXT = () => {
    if (!file || !finalText.trim()) {
      setError("Please upload a text-based PDF first.");
      return;
    }

    setError("");
    setSuccess("");
    setIsDownloading(true);

    try {
      const blob = new Blob(["\uFEFF", finalText], {
        type: "text/plain;charset=utf-8",
      });

      const downloadUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = downloadUrl;
      anchor.download = `${cleanFileName(file.name)}.txt`;

      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1500);

      setSuccess("TXT file downloaded successfully.");
    } catch (err) {
      console.error("TXT download error:", err);
      setError("Unable to generate the TXT file.");
    } finally {
      setIsDownloading(false);
    }
  };

  const copyText = async () => {
    if (!finalText.trim()) return;

    try {
      await navigator.clipboard.writeText(finalText);
      setSuccess("Extracted text copied to clipboard.");
    } catch {
      setError("Clipboard access failed. Select and copy manually.");
    }
  };

  const previewText =
    finalText.length > PREVIEW_LENGTH
      ? finalText.slice(0, PREVIEW_LENGTH)
      : finalText;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Fixed height 2-box grid so page never stretches or scrolls */}
      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-11rem)] lg:grid-cols-12">
        {/* LEFT BOX: Upload Area / Tabbed Extracted Text & Original PDF */}
        <div
          onDragOver={(event) => {
            event.preventDefault();
            if (!isLoading && !isDownloading) {
              setIsDragging(true);
            }
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`flex min-h-[420px] flex-col overflow-hidden rounded-2xl border p-4 shadow-sm transition-colors lg:col-span-8 lg:h-full xl:col-span-9 ${
            isDragging
              ? "border-teal-400 bg-teal-50/40"
              : "border-slate-200 bg-white"
          }`}
        >
          {/* Header */}
          <div className="mb-3 flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                {file ? file.name : "Upload PDF Document"}
              </h2>
              <p className="text-xs text-slate-500">
                {file
                  ? `${formatFileSize(file.size)} · ${totalPages} page(s) · ${wordCount.toLocaleString()} words`
                  : "PDF format only · Maximum size 25 MB"}
              </p>
            </div>

            {file && !isLoading && (
              <div className="flex shrink-0 items-center gap-2">
                {/* View Switcher */}
                <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab("text")}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                      activeTab === "text"
                        ? "bg-white text-teal-700 shadow-sm"
                        : "text-slate-600 hover:text-slate-800"
                    }`}
                  >
                    Text
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("pdf")}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                      activeTab === "pdf"
                        ? "bg-white text-teal-700 shadow-sm"
                        : "text-slate-600 hover:text-slate-800"
                    }`}
                  >
                    PDF
                  </button>
                </div>

                {finalText.trim() && (
                  <button
                    type="button"
                    onClick={copyText}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
                  >
                    <Copy size={14} />
                    Copy
                  </button>
                )}

                <button
                  type="button"
                  onClick={resetWorkspace}
                  disabled={isDownloading}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                >
                  <Trash2 size={14} />
                  Remove
                </button>
              </div>
            )}
          </div>

          {/* Empty Upload State */}
          {!file && !isLoading && (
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
                Extract plain text from PDF documents and save as .txt
              </p>

              <button
                type="button"
                className="mt-5 rounded-xl bg-slate-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600"
              >
                Choose PDF File
              </button>
            </div>
          )}

          {/* Loading Spinner */}
          {isLoading && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 size={24} className="animate-spin text-teal-600" />
              <p>{progressText || "Extracting PDF text..."}</p>
              {progress > 0 && (
                <div className="mt-1 h-1.5 w-48 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-teal-600 transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              )}
            </div>
          )}

          {/* Loaded File: Tabbed View (Text OR Original PDF) */}
          {file && !isLoading && pages.length > 0 && (
            <div className="flex flex-1 flex-col overflow-hidden">
              {activeTab === "text" ? (
                <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-slate-50/70 px-3 py-2">
                    <span className="text-xs font-semibold text-slate-700">
                      Extracted Plain Text · {characterCount.toLocaleString()}{" "}
                      chars
                    </span>
                    <FileText size={15} className="text-teal-600" />
                  </div>

                  <div className="flex-1 overflow-auto p-4">
                    <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-6 text-slate-700 sm:text-sm sm:leading-7">
                      {previewText}
                    </pre>

                    {finalText.length > PREVIEW_LENGTH && (
                      <p className="mt-4 border-t border-slate-200 pt-3 text-center text-[11px] text-slate-400">
                        Preview limited to {PREVIEW_LENGTH.toLocaleString()}{" "}
                        characters. The complete text will be downloaded.
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                previewUrl && (
                  <div className="flex-1 overflow-hidden rounded-xl border border-slate-200 bg-white">
                    <iframe
                      src={`${previewUrl}#toolbar=0&navpanes=0`}
                      title="Original PDF preview"
                      className="h-full w-full border-0"
                    />
                  </div>
                )
              )}
            </div>
          )}

          {/* Privacy Footer */}
          <div className="mt-3 flex shrink-0 items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <ShieldCheck size={14} className="text-teal-600" />
            Your PDF is processed locally in your browser.
          </div>
        </div>

        {/* RIGHT BOX: Zero-Scroll Compact Settings & Action Button */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div className="space-y-3">
            <h1 className="border-b border-slate-100 pb-2.5 text-base font-bold text-slate-800">
              PDF to TXT
            </h1>

            {/* Compact Checkboxes */}
            <div className="space-y-2">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
                <input
                  type="checkbox"
                  checked={preservePageBreaks}
                  onChange={(event) =>
                    setPreservePageBreaks(event.target.checked)
                  }
                  disabled={isDownloading}
                  className="h-3.5 w-3.5 accent-teal-600"
                />
                <span className="text-xs font-medium text-slate-700">
                  Preserve page breaks
                </span>
              </label>

              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
                <input
                  type="checkbox"
                  checked={includePageNumbers}
                  onChange={(event) =>
                    setIncludePageNumbers(event.target.checked)
                  }
                  disabled={isDownloading}
                  className="h-3.5 w-3.5 accent-teal-600"
                />
                <span className="text-xs font-medium text-slate-700">
                  Include page numbers
                </span>
              </label>

              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
                <input
                  type="checkbox"
                  checked={removeExtraBlankLines}
                  onChange={(event) =>
                    setRemoveExtraBlankLines(event.target.checked)
                  }
                  disabled={isDownloading}
                  className="h-3.5 w-3.5 accent-teal-600"
                />
                <span className="text-xs font-medium text-slate-700">
                  Clean extra blank lines
                </span>
              </label>
            </div>

            {/* Compact 3-Column Stats */}
            <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 py-2 text-center">
              <div>
                <p className="text-[10px] text-slate-500">Pages</p>
                <p className="text-xs font-bold text-slate-800">
                  {totalPages || "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Words</p>
                <p className="text-xs font-bold text-slate-800">
                  {wordCount.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Chars</p>
                <p className="text-xs font-bold text-slate-800">
                  {characterCount.toLocaleString()}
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

            {success && (
              <p
                role="status"
                className="flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 p-2 text-[11px] text-teal-700"
              >
                <CheckCircle2 size={14} className="shrink-0" />
                {success}
              </p>
            )}
          </div>

          {/* Bottom Actions */}
          <div className="mt-3 space-y-2">
            <button
              type="button"
              onClick={downloadTXT}
              disabled={
                !file || !finalText.trim() || isLoading || isDownloading
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {isDownloading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Preparing...
                </>
              ) : (
                <>
                  <Download size={16} />
                  Download TXT
                </>
              )}
            </button>

            {file && (
              <button
                type="button"
                onClick={resetWorkspace}
                disabled={isDownloading || isLoading}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:text-teal-600 disabled:opacity-50"
              >
                Convert Another PDF
              </button>
            )}

            <p className="text-center text-[10px] leading-tight text-slate-400">
              .pdf only · Max 25 MB · 100 pages · No OCR
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
