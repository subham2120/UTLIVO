"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import {
  FileSpreadsheet,
  FileText,
  UploadCloud,
  Download,
  ShieldCheck,
  Trash2,
  Loader2,
  CheckCircle2,
} from "lucide-react";

interface ExtractedItem {
  str: string;
  x: number;
  y: number;
  width: number;
}

interface ExtractedPage {
  pageNumber: number;
  rows: string[][];
}

const MAX_FILE_SIZE = 25 * 1024 * 1024;
const MAX_PAGES = 100;
const PREVIEW_ROWS = 15;
const COLUMN_GAP_THRESHOLD = 20;

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function cleanFileName(name: string): string {
  return name.replace(/\.pdf$/i, "").replace(/[\\/:*?"<>|]/g, "-");
}

function columnLetter(columnNumber: number): string {
  let result = "";
  let number = columnNumber;

  while (number > 0) {
    const remainder = (number - 1) % 26;
    result = String.fromCharCode(65 + remainder) + result;
    number = Math.floor((number - 1) / 26);
  }

  return result;
}

function extractRows(items: ExtractedItem[]): string[][] {
  const sortedItems = [...items].sort((a, b) => {
    if (Math.abs(a.y - b.y) > 3) {
      return b.y - a.y;
    }
    return a.x - b.x;
  });

  const lines: { y: number; items: ExtractedItem[] }[] = [];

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
      const cells: string[] = [];
      let currentCell = "";
      let previousEndX: number | null = null;

      for (const item of orderedItems) {
        const text = item.str.trim();
        if (!text) continue;

        if (currentCell === "") {
          currentCell = text;
        } else {
          const gap = previousEndX === null ? 0 : item.x - previousEndX;

          if (gap > COLUMN_GAP_THRESHOLD) {
            cells.push(currentCell.trim());
            currentCell = text;
          } else {
            currentCell += ` ${text}`;
          }
        }

        previousEndX = item.x + item.width;
      }

      if (currentCell.trim()) {
        cells.push(currentCell.trim());
      }

      return cells;
    })
    .filter((row) => row.length > 0);
}

export default function PDFToExcelWorkspace() {
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [pages, setPages] = useState<ExtractedPage[]>([]);
  const [selectedPage, setSelectedPage] = useState(0);
  const [activeTab, setActiveTab] = useState<"data" | "pdf">("data");

  const [useFirstRowAsHeader, setUseFirstRowAsHeader] = useState(false);

  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isConverting, setIsConverting] = useState(false);

  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const totalRows = useMemo(
    () => pages.reduce((total, page) => total + page.rows.length, 0),
    [pages]
  );

  const activePage = pages[selectedPage] ?? null;

  const activeColumnCount = useMemo(() => {
    if (!activePage) return 0;
    return activePage.rows.reduce(
      (maximum, row) => Math.max(maximum, row.length),
      0
    );
  }, [activePage]);

  const loadPDF = async (selectedFile: File) => {
    setError("");
    setSuccess("");
    setPages([]);
    setSelectedPage(0);
    setActiveTab("data");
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
          `This PDF contains ${pdf.numPages} pages. Maximum supported pages: ${MAX_PAGES}.`
        );
      }

      const extractedPages: ExtractedPage[] = [];
      let extractedRowCount = 0;

      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        setProgressText(
          `Extracting data from page ${pageNumber} of ${pdf.numPages}...`
        );

        const page = await pdf.getPage(pageNumber);
        const textContent = await page.getTextContent();
        const items: ExtractedItem[] = [];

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

        const rows = extractRows(items);
        extractedRowCount += rows.length;
        extractedPages.push({ pageNumber, rows });

        page.cleanup();
        setProgress(Math.round((pageNumber / pdf.numPages) * 75));

        if (extractedRowCount > 20000) {
          throw new Error(
            "This PDF contains too much extracted text. Please use a smaller document."
          );
        }
      }

      if (extractedRowCount === 0) {
        throw new Error("NO_TEXT_FOUND");
      }

      setPages(extractedPages);
      setSelectedPage(0);
      setProgress(100);
      setProgressText("PDF data extracted successfully.");
    } catch (err) {
      console.error("PDF extraction error:", err);
      setFile(null);
      setPages([]);
      setPreviewUrl(null);

      if (err instanceof Error && err.message === "NO_TEXT_FOUND") {
        setError(
          "No selectable text was found. This may be a scanned PDF. OCR is not included in this version."
        );
      } else {
        setError(
          err instanceof Error ? err.message : "Unable to read this PDF file."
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

    if (isLoading || isConverting) return;

    const selectedFile = event.dataTransfer.files?.[0];
    if (selectedFile) {
      await loadPDF(selectedFile);
    }
  };

  const resetWorkspace = () => {
    setFile(null);
    setPreviewUrl(null);
    setPages([]);
    setSelectedPage(0);
    setActiveTab("data");
    setError("");
    setSuccess("");
    setProgress(0);
    setProgressText("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const convertToExcel = async () => {
    if (!file || pages.length === 0) {
      setError("Please upload a PDF file first.");
      return;
    }

    setError("");
    setSuccess("");
    setIsConverting(true);
    setProgress(5);
    setProgressText("Preparing Excel workbook...");

    try {
      const ExcelJS = await import("exceljs");
      const workbook = new ExcelJS.Workbook();

      workbook.creator = "EZLIVO";
      workbook.subject = "PDF to Excel conversion";
      workbook.created = new Date();

      for (let pageIndex = 0; pageIndex < pages.length; pageIndex++) {
        const page = pages[pageIndex];

        setProgressText(
          `Creating Excel sheet for PDF page ${page.pageNumber}...`
        );

        const worksheet = workbook.addWorksheet(`Page ${page.pageNumber}`);
        const columnCount = Math.max(1, ...page.rows.map((row) => row.length));

        const normalizedRows = page.rows.map((row) =>
          Array.from({ length: columnCount }, (_, index) => row[index] ?? "")
        );

        worksheet.addRows(normalizedRows);

        worksheet.columns = Array.from({ length: columnCount }, (_, index) => ({
          key: `column${index + 1}`,
          width: Math.min(
            32,
            Math.max(
              14,
              ...normalizedRows.map(
                (row) => String(row[index] ?? "").length + 2
              )
            )
          ),
        }));

        worksheet.views = [
          {
            state: "frozen",
            ySplit: useFirstRowAsHeader ? 1 : 0,
          },
        ];

        if (useFirstRowAsHeader && normalizedRows.length > 0) {
          const header = worksheet.getRow(1);
          header.font = { bold: true, color: { argb: "FFFFFFFF" } };
          header.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FF334155" },
          };
          header.alignment = { vertical: "middle", wrapText: true };

          if (columnCount > 0) {
            const lastColumn = columnLetter(columnCount);
            worksheet.autoFilter = {
              from: "A1",
              to: `${lastColumn}1`,
            };
          }
        }

        worksheet.eachRow((row) => {
          row.alignment = { vertical: "top", wrapText: true };
        });

        setProgress(Math.round(((pageIndex + 1) / pages.length) * 75) + 10);
      }

      setProgressText("Generating Excel workbook...");
      const output = await workbook.xlsx.writeBuffer();
      const outputBytes = new Uint8Array(output);
      const arrayBuffer = outputBytes.buffer.slice(
        outputBytes.byteOffset,
        outputBytes.byteOffset + outputBytes.byteLength
      ) as ArrayBuffer;

      const blob = new Blob([arrayBuffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      const downloadUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = downloadUrl;
      anchor.download = `${cleanFileName(file.name)}.xlsx`;

      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1500);

      setProgress(100);
      setProgressText("Conversion completed.");
      setSuccess(
        `Successfully converted ${pages.length} PDF page(s) into Excel.`
      );
    } catch (err) {
      console.error("PDF to Excel conversion error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to convert this PDF into Excel."
      );
      setProgressText("");
    } finally {
      setIsConverting(false);
    }
  };

  const previewRows = activePage?.rows.slice(0, PREVIEW_ROWS) ?? [];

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
        {/* LEFT BOX: Upload Area / Tabbed Extracted Data & PDF Preview */}
        <div
          onDragOver={(event) => {
            event.preventDefault();
            if (!isLoading && !isConverting) {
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
                  ? `${formatFileSize(file.size)} · ${pages.length} page(s) · ${totalRows} rows`
                  : "PDF format only · Maximum size 25 MB"}
              </p>
            </div>

            {file && !isLoading && (
              <div className="flex shrink-0 items-center gap-2">
                {/* View Switcher */}
                <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab("data")}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                      activeTab === "data"
                        ? "bg-white text-teal-700 shadow-sm"
                        : "text-slate-600 hover:text-slate-800"
                    }`}
                  >
                    <FileSpreadsheet size={13} />
                    Data
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("pdf")}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                      activeTab === "pdf"
                        ? "bg-white text-teal-700 shadow-sm"
                        : "text-slate-600 hover:text-slate-800"
                    }`}
                  >
                    <FileText size={13} />
                    PDF
                  </button>
                </div>

                <button
                  type="button"
                  onClick={resetWorkspace}
                  disabled={isConverting}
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
                Extract text and tables from PDF pages into an Excel workbook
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
              <p>{progressText || "Extracting PDF data..."}</p>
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

          {/* Loaded File: Tabbed View (Data Table OR Original PDF) */}
          {file && !isLoading && pages.length > 0 && (
            <div className="flex flex-1 flex-col overflow-hidden gap-3">
              {activeTab === "data" ? (
                <>
                  {/* Page Selector Pills */}
                  {pages.length > 1 && (
                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      {pages.map((page, index) => (
                        <button
                          key={page.pageNumber}
                          type="button"
                          onClick={() => setSelectedPage(index)}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                            selectedPage === index
                              ? "border-slate-700 bg-slate-700 text-white"
                              : "border-slate-200 bg-slate-50 text-slate-600 hover:border-teal-300 hover:bg-teal-50"
                          }`}
                        >
                          Page {page.pageNumber}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Scrollable Table Preview */}
                  {activePage && (
                    <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
                      <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-slate-50/70 px-3 py-2">
                        <span className="text-xs font-semibold text-slate-700">
                          Page {activePage.pageNumber} · {activePage.rows.length}{" "}
                          rows × {activeColumnCount} cols
                        </span>
                        <FileSpreadsheet size={15} className="text-teal-600" />
                      </div>

                      <div className="flex-1 overflow-auto">
                        <table className="w-full border-collapse text-left text-xs">
                          <tbody>
                            {previewRows.map((row, rowIndex) => (
                              <tr
                                key={rowIndex}
                                className={
                                  useFirstRowAsHeader && rowIndex === 0
                                    ? "sticky top-0 bg-slate-700 font-semibold text-white"
                                    : rowIndex % 2 === 0
                                      ? "bg-white text-slate-600"
                                      : "bg-slate-50 text-slate-600"
                                }
                              >
                                {row.map((cell, cellIndex) => (
                                  <td
                                    key={cellIndex}
                                    className="max-w-[200px] border border-slate-200 px-3 py-1.5"
                                  >
                                    <span className="block truncate">
                                      {cell || "—"}
                                    </span>
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {activePage.rows.length > PREVIEW_ROWS && (
                        <p className="shrink-0 border-t border-slate-100 bg-slate-50/50 px-3 py-1.5 text-center text-[11px] text-slate-400">
                          Showing first {PREVIEW_ROWS} rows. All extracted rows
                          will be exported.
                        </p>
                      )}
                    </div>
                  )}
                </>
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
              PDF to Excel
            </h1>

            {/* Sheet Info */}
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-[11px] leading-4 text-slate-600">
              Each PDF page is exported into a separate Excel worksheet (.xlsx).
            </div>

            {/* Header Toggle */}
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
              <input
                type="checkbox"
                checked={useFirstRowAsHeader}
                onChange={(event) =>
                  setUseFirstRowAsHeader(event.target.checked)
                }
                disabled={isConverting}
                className="h-3.5 w-3.5 accent-teal-600"
              />
              <span className="text-xs font-medium text-slate-700">
                Format first row as header
              </span>
            </label>

            {/* Compact 3-Column Stats */}
            <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 py-2 text-center">
              <div>
                <p className="text-[10px] text-slate-500">Pages</p>
                <p className="text-xs font-bold text-slate-800">
                  {pages.length || "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Rows</p>
                <p className="text-xs font-bold text-slate-800">
                  {totalRows || "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Cols</p>
                <p className="text-xs font-bold text-slate-800">
                  {activeColumnCount || "—"}
                </p>
              </div>
            </div>

            {/* Progress Bar */}
            {isConverting && (
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-medium text-slate-600">
                  <span className="truncate pr-2">{progressText}</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-teal-600 transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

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
              onClick={convertToExcel}
              disabled={
                !file || pages.length === 0 || isLoading || isConverting
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {isConverting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Converting...
                </>
              ) : (
                <>
                  <Download size={16} />
                  Convert to Excel
                </>
              )}
            </button>

            {file && (
              <button
                type="button"
                onClick={resetWorkspace}
                disabled={isConverting || isLoading}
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
