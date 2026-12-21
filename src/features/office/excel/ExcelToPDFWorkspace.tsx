"use client";

import { useMemo, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import {
  FileSpreadsheet,
  UploadCloud,
  Download,
  ShieldCheck,
  Info,
  Trash2,
  Loader2,
  CheckCircle2,
} from "lucide-react";

type PageSize = "a4" | "letter";
type Orientation = "portrait" | "landscape";

interface SheetData {
  name: string;
  rows: string[][];
  columnCount: number;
}

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const MAX_SHEETS = 20;
const MAX_ROWS = 5000;
const MAX_COLUMNS = 30;

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function cleanFileName(name: string): string {
  return name.replace(/\.xlsx$/i, "").replace(/[\\/:*?"<>|]/g, "-");
}

export default function ExcelToPDFWorkspace() {
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [sheets, setSheets] = useState<SheetData[]>([]);
  const [selectedSheetName, setSelectedSheetName] = useState("");

  const [pageSize, setPageSize] = useState<PageSize>("a4");
  const [orientation, setOrientation] = useState<Orientation>("landscape");
  const [useFirstRowAsHeader, setUseFirstRowAsHeader] = useState(true);

  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isConverting, setIsConverting] = useState(false);

  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const activeSheet = useMemo(
    () =>
      sheets.find((sheet) => sheet.name === selectedSheetName) ??
      sheets[0] ??
      null,
    [sheets, selectedSheetName]
  );

  const totalRows = useMemo(
    () => sheets.reduce((total, sheet) => total + sheet.rows.length, 0),
    [sheets]
  );

  const loadExcelFile = async (selectedFile: File) => {
    setError("");
    setSuccess("");
    setSheets([]);
    setSelectedSheetName("");
    setProgress(0);

    if (!selectedFile.name.toLowerCase().endsWith(".xlsx")) {
      setError("Please select a valid .xlsx Excel file.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("File size must be less than 20 MB.");
      return;
    }

    setFile(selectedFile);
    setIsLoading(true);
    setProgressText("Reading Excel workbook...");

    try {
      const ExcelJS = await import("exceljs");
      const workbook = new ExcelJS.Workbook();
      const arrayBuffer = await selectedFile.arrayBuffer();

      await workbook.xlsx.load(arrayBuffer);

      if (workbook.worksheets.length > MAX_SHEETS) {
        throw new Error(
          `This workbook has ${workbook.worksheets.length} sheets. Maximum supported sheets: ${MAX_SHEETS}.`
        );
      }

      const parsedSheets: SheetData[] = [];
      let totalExtractedRows = 0;

      for (const worksheet of workbook.worksheets) {
        const columnCount = worksheet.columnCount;

        if (columnCount > MAX_COLUMNS) {
          throw new Error(
            `Sheet "${worksheet.name}" has ${columnCount} columns. Maximum supported columns: ${MAX_COLUMNS}.`
          );
        }

        const rows: string[][] = [];

        worksheet.eachRow({ includeEmpty: false }, (row) => {
          const values = Array.from({ length: columnCount }, (_, index) => {
            const cell = row.getCell(index + 1);
            return String(cell.text ?? "").trim();
          });

          while (values.length > 0 && values[values.length - 1] === "") {
            values.pop();
          }

          if (values.some((value) => value !== "")) {
            rows.push(values);
            totalExtractedRows += 1;
          }

          if (totalExtractedRows > MAX_ROWS) {
            throw new Error(
              `This workbook contains more than ${MAX_ROWS} non-empty rows. Please use a smaller workbook.`
            );
          }
        });

        if (rows.length > 0) {
          parsedSheets.push({
            name: worksheet.name,
            rows,
            columnCount: Math.max(...rows.map((row) => row.length)),
          });
        }
      }

      if (parsedSheets.length === 0) {
        throw new Error("No readable cell data was found in this workbook.");
      }

      setSheets(parsedSheets);
      setSelectedSheetName(parsedSheets[0].name);
      setProgress(100);
      setProgressText("Workbook loaded successfully.");
    } catch (err) {
      console.error("Excel reading error:", err);
      setFile(null);
      setSheets([]);
      setSelectedSheetName("");
      setError(
        err instanceof Error ? err.message : "Unable to read this Excel file."
      );
      setProgressText("");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      await loadExcelFile(selectedFile);
    }
    event.target.value = "";
  };

  const handleDrop = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    const selectedFile = event.dataTransfer.files?.[0];
    if (selectedFile) {
      await loadExcelFile(selectedFile);
    }
  };

  const resetWorkspace = () => {
    setFile(null);
    setSheets([]);
    setSelectedSheetName("");
    setError("");
    setSuccess("");
    setProgress(0);
    setProgressText("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const convertToPDF = async () => {
    if (!file || sheets.length === 0) {
      setError("Please upload an Excel workbook first.");
      return;
    }

    setError("");
    setSuccess("");
    setIsConverting(true);
    setProgress(5);
    setProgressText("Preparing PDF document...");

    try {
      const [{ jsPDF }, { autoTable }] = await Promise.all([
        import("jspdf"),
        import("jspdf-autotable"),
      ]);

      const pdf = new jsPDF({
        orientation,
        unit: "mm",
        format: pageSize,
      });

      const margin = 10;
      let renderedSheets = 0;

      for (const sheet of sheets) {
        setProgressText(`Converting sheet: ${sheet.name}`);

        if (renderedSheets > 0) {
          pdf.addPage();
        }

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(13);
        pdf.setTextColor(51, 65, 85);
        pdf.text(sheet.name, margin, 14);

        const hasHeader = useFirstRowAsHeader && sheet.rows.length > 0;
        const head = hasHeader ? [sheet.rows[0]] : [];
        const body = hasHeader ? sheet.rows.slice(1) : sheet.rows;

        autoTable(pdf, {
          head,
          body,
          startY: 19,
          theme: "grid",
          margin: { top: 20, right: margin, bottom: 14, left: margin },
          styles: {
            font: "helvetica",
            fontSize: 7,
            cellPadding: 2,
            overflow: "linebreak",
            valign: "middle",
            textColor: [51, 65, 85],
            lineColor: [226, 232, 240],
            lineWidth: 0.1,
          },
          headStyles: {
            fillColor: [51, 65, 85],
            textColor: [255, 255, 255],
            fontStyle: "bold",
          },
          alternateRowStyles: {
            fillColor: [248, 250, 252],
          },
          tableWidth: "auto",
        });

        renderedSheets += 1;
        setProgress(Math.round((renderedSheets / sheets.length) * 85) + 5);
      }

      const pageCount = pdf.getNumberOfPages();

      for (let page = 1; page <= pageCount; page++) {
        pdf.setPage(page);
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);
        pdf.setTextColor(100, 116, 139);
        pdf.text(
          `Page ${page} of ${pageCount}`,
          pageWidth - margin,
          pageHeight - 6,
          { align: "right" }
        );
      }

      setProgress(95);
      setProgressText("Downloading PDF...");
      pdf.save(`${cleanFileName(file.name)}.pdf`);

      setProgress(100);
      setProgressText("Conversion completed.");
      setSuccess(
        `Successfully exported ${sheets.length} worksheet(s) into one PDF.`
      );
    } catch (err) {
      console.error("Excel to PDF conversion error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to convert this Excel workbook."
      );
      setProgressText("");
    } finally {
      setIsConverting(false);
    }
  };

  const previewRows = activeSheet?.rows.slice(0, 15) ?? [];
  const previewHeader =
    useFirstRowAsHeader && previewRows.length > 0 ? previewRows[0] : null;
  const previewBody = previewHeader ? previewRows.slice(1) : previewRows;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Fixed height 2-box grid so page never stretches or scrolls */}
      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-11rem)] lg:grid-cols-12">
        {/* LEFT BOX: Upload Area / Sheet Tabs / Scrollable Table Preview */}
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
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
          <div className="mb-3 flex shrink-0 items-center justify-between border-b border-slate-100 pb-3">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                {file ? file.name : "Upload Excel Workbook"}
              </h2>
              <p className="text-xs text-slate-500">
                {file
                  ? `${formatFileSize(file.size)} · ${sheets.length} sheet(s) · ${totalRows} rows`
                  : "XLSX format only · Maximum size 20 MB"}
              </p>
            </div>

            {file && (
              <button
                type="button"
                onClick={resetWorkspace}
                disabled={isLoading || isConverting}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
              >
                <Trash2 size={14} />
                Remove
              </button>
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
                Click to upload or drag & drop XLSX
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Convert your Excel worksheets into a clean PDF document
              </p>

              <button
                type="button"
                className="mt-5 rounded-xl bg-slate-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600"
              >
                Choose Excel File
              </button>
            </div>
          )}

          {/* Loading Spinner */}
          {isLoading && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 size={24} className="animate-spin text-teal-600" />
              <p>Reading Excel workbook...</p>
            </div>
          )}

          {/* Loaded Workbook: Sheet Tabs + Scrollable Table */}
          {file && !isLoading && sheets.length > 0 && (
            <div className="flex flex-1 flex-col overflow-hidden gap-3">
              {/* Sheet Selector Tabs */}
              <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                {sheets.map((sheet) => (
                  <button
                    key={sheet.name}
                    type="button"
                    onClick={() => setSelectedSheetName(sheet.name)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      selectedSheetName === sheet.name
                        ? "border-slate-700 bg-slate-700 text-white"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:border-teal-300 hover:bg-teal-50"
                    }`}
                  >
                    {sheet.name}
                  </button>
                ))}
              </div>

              {/* Scrollable Table Preview */}
              {activeSheet && (
                <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-slate-50/70 px-3 py-2">
                    <span className="text-xs font-semibold text-slate-700">
                      {activeSheet.name} · {activeSheet.rows.length} rows ×{" "}
                      {activeSheet.columnCount} cols
                    </span>
                    <FileSpreadsheet size={15} className="text-teal-600" />
                  </div>

                  <div className="flex-1 overflow-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      {previewHeader && (
                        <thead className="sticky top-0 bg-slate-700 text-white">
                          <tr>
                            {previewHeader.map((cell, index) => (
                              <th
                                key={index}
                                className="whitespace-nowrap border border-slate-600 px-3 py-2 font-semibold"
                              >
                                {cell || `Column ${index + 1}`}
                              </th>
                            ))}
                          </tr>
                        </thead>
                      )}

                      <tbody>
                        {previewBody.map((row, rowIndex) => (
                          <tr
                            key={rowIndex}
                            className={
                              rowIndex % 2 === 0 ? "bg-white" : "bg-slate-50"
                            }
                          >
                            {row.map((cell, cellIndex) => (
                              <td
                                key={cellIndex}
                                className="max-w-[200px] border border-slate-200 px-3 py-1.5 text-slate-600"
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

                  {activeSheet.rows.length > 15 && (
                    <p className="shrink-0 border-t border-slate-100 bg-slate-50/50 px-3 py-1.5 text-center text-[11px] text-slate-400">
                      Showing first 15 rows in preview. All rows will be
                      included in the PDF.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Privacy Footer */}
          <div className="mt-3 flex shrink-0 items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <ShieldCheck size={14} className="text-teal-600" />
            Your Excel workbook is processed locally in your browser.
          </div>
        </div>

        {/* RIGHT BOX: Locked Height PDF Settings & Action Button */}
                {/* RIGHT BOX: Zero-Scroll Compact Settings & Action Button */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div className="space-y-3">
            <h1 className="border-b border-slate-100 pb-2.5 text-base font-bold text-slate-800">
              Excel to PDF
            </h1>

            {/* Page Size */}
            <div>
              <p className="mb-1 text-[11px] font-semibold text-slate-700">
                Page Size
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setPageSize("a4")}
                  disabled={isConverting}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    pageSize === "a4"
                      ? "border-teal-500 bg-teal-50 text-teal-800"
                      : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                  }`}
                >
                  A4
                </button>

                <button
                  type="button"
                  onClick={() => setPageSize("letter")}
                  disabled={isConverting}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    pageSize === "letter"
                      ? "border-teal-500 bg-teal-50 text-teal-800"
                      : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                  }`}
                >
                  Letter
                </button>
              </div>
            </div>

            {/* Orientation */}
            <div>
              <p className="mb-1 text-[11px] font-semibold text-slate-700">
                Orientation
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setOrientation("portrait")}
                  disabled={isConverting}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    orientation === "portrait"
                      ? "border-teal-500 bg-teal-50 text-teal-800"
                      : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                  }`}
                >
                  Portrait
                </button>

                <button
                  type="button"
                  onClick={() => setOrientation("landscape")}
                  disabled={isConverting}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    orientation === "landscape"
                      ? "border-teal-500 bg-teal-50 text-teal-800"
                      : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                  }`}
                >
                  Landscape
                </button>
              </div>
            </div>

            {/* First Row Header */}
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
                First row as table header
              </span>
            </label>

            {/* Compact 3-Column Workbook Stats */}
            <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 py-2 text-center">
              <div>
                <p className="text-[10px] text-slate-500">Sheets</p>
                <p className="text-xs font-bold text-slate-800">
                  {sheets.length || "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Rows</p>
                <p className="text-xs font-bold text-slate-800">
                  {totalRows || "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Max Cols</p>
                <p className="text-xs font-bold text-slate-800">
                  {sheets.length
                    ? Math.max(...sheets.map((s) => s.columnCount))
                    : "—"}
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
              onClick={convertToPDF}
              disabled={
                !file || sheets.length === 0 || isConverting || isLoading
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
                  Convert to PDF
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
                Convert Another Excel File
              </button>
            )}

            <p className="text-center text-[10px] leading-tight text-slate-400">
              .xlsx only · Max 20 MB · 20 sheets · 5,000 rows · 30 cols
            </p>
          </div>
        </aside>

      </div>
    </div>
  );
}
