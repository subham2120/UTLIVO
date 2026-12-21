"use client";

import { useMemo, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import {
  FileSpreadsheet,
  UploadCloud,
  Download,
  ShieldCheck,
  Trash2,
  Loader2,
  CheckCircle2,
} from "lucide-react";

type Delimiter = "," | ";" | "\t" | "|";

interface SheetData {
  name: string;
  rows: string[][];
  columnCount: number;
}

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const MAX_SHEETS = 20;
const MAX_COLUMNS = 100;
const MAX_TOTAL_ROWS = 20000;
const PREVIEW_ROWS = 15;

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function cleanFileName(name: string): string {
  return name.replace(/[\\/:*?"<>|]/g, "-");
}

function isPotentialFormula(value: string): boolean {
  const trimmed = value.trimStart();
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    return false;
  }
  return /^[=+\-@]/.test(trimmed);
}

function getDelimiterName(delimiter: Delimiter): string {
  switch (delimiter) {
    case ",":
      return "Comma";
    case ";":
      return "Semicolon";
    case "\t":
      return "Tab";
    case "|":
      return "Pipe";
    default:
      return "Comma";
  }
}

function escapeCSVCell(
  value: string,
  delimiter: Delimiter,
  protectFormulaValues: boolean
): string {
  let output = value;

  if (protectFormulaValues && isPotentialFormula(output)) {
    output = `'${output}`;
  }

  const needsQuotes =
    output.includes(delimiter) ||
    output.includes('"') ||
    output.includes("\n") ||
    output.includes("\r") ||
    /^\s|\s$/.test(output);

  if (needsQuotes) {
    return `"${output.replace(/"/g, '""')}"`;
  }

  return output;
}

export default function ExcelToCSVWorkspace() {
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [sheets, setSheets] = useState<SheetData[]>([]);
  const [selectedSheetName, setSelectedSheetName] = useState("");

  const [delimiter, setDelimiter] = useState<Delimiter>(",");
  const [includeBOM, setIncludeBOM] = useState(true);
  const [protectFormulaValues, setProtectFormulaValues] = useState(true);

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
      setError("Please select a valid XLSX Excel file.");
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

      if (workbook.worksheets.length === 0) {
        throw new Error("No worksheets found in this workbook.");
      }

      if (workbook.worksheets.length > MAX_SHEETS) {
        throw new Error(`Maximum supported worksheets are ${MAX_SHEETS}.`);
      }

      const parsedSheets: SheetData[] = [];
      let totalExtractedRows = 0;

      for (const worksheet of workbook.worksheets) {
        setProgressText(`Reading worksheet: ${worksheet.name}...`);
        const columnCount = worksheet.columnCount;

        if (columnCount > MAX_COLUMNS) {
          throw new Error(
            `Worksheet "${worksheet.name}" has too many columns. Maximum supported: ${MAX_COLUMNS}.`
          );
        }

        const rows: string[][] = [];

        worksheet.eachRow({ includeEmpty: false }, (row) => {
          const values = Array.from({ length: columnCount }, (_, index) => {
            const cell = row.getCell(index + 1);
            return String(cell.text ?? "");
          });

          while (values.length > 0 && values[values.length - 1] === "") {
            values.pop();
          }

          if (values.some((value) => value.trim() !== "")) {
            rows.push(values);
            totalExtractedRows++;
          }

          if (totalExtractedRows > MAX_TOTAL_ROWS) {
            throw new Error(
              `Workbook contains more than ${MAX_TOTAL_ROWS} non-empty rows.`
            );
          }
        });

        if (rows.length > 0) {
          const sheetColumnCount = Math.max(...rows.map((row) => row.length));
          parsedSheets.push({
            name: worksheet.name,
            rows,
            columnCount: sheetColumnCount,
          });
        }
      }

      if (parsedSheets.length === 0) {
        throw new Error("No readable worksheet data was found.");
      }

      setSheets(parsedSheets);
      setSelectedSheetName(parsedSheets[0].name);
      setProgress(100);
      setProgressText("Workbook loaded successfully.");
    } catch (err) {
      console.error("Excel loading error:", err);
      setFile(null);
      setSheets([]);
      setSelectedSheetName("");
      setError(
        err instanceof Error
          ? err.message
          : "Unable to read this Excel workbook."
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

    if (isLoading || isConverting) return;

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
    setDelimiter(",");
    setIncludeBOM(true);
    setProtectFormulaValues(true);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const convertToCSV = () => {
    if (!file || !activeSheet) {
      setError("Please upload an Excel workbook first.");
      return;
    }

    setError("");
    setSuccess("");
    setIsConverting(true);
    setProgress(10);
    setProgressText("Preparing CSV data...");

    try {
      const csvContent = activeSheet.rows
        .map((row) =>
          row
            .map((cell) =>
              escapeCSVCell(cell, delimiter, protectFormulaValues)
            )
            .join(delimiter)
        )
        .join("\r\n");

      setProgress(65);
      setProgressText("Generating CSV file...");

      const finalContent = includeBOM ? "\uFEFF" + csvContent : csvContent;
      const blob = new Blob([finalContent], {
        type: "text/csv;charset=utf-8",
      });

      setProgress(85);
      setProgressText("Preparing download...");

      const downloadUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = downloadUrl;
      anchor.download =
        `${cleanFileName(file.name.replace(/\.xlsx$/i, ""))}` +
        `-${cleanFileName(activeSheet.name)}.csv`;

      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1500);

      setProgress(100);
      setProgressText("Conversion completed.");
      setSuccess(
        `Exported "${activeSheet.name}" (${activeSheet.rows.length} rows).`
      );
    } catch (err) {
      console.error("Excel to CSV conversion error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to convert this worksheet to CSV."
      );
      setProgressText("");
    } finally {
      setIsConverting(false);
    }
  };

  const previewRows = activeSheet?.rows.slice(0, PREVIEW_ROWS) ?? [];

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
                Export Excel worksheets into clean CSV files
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
              <p>{progressText || "Reading workbook..."}</p>
            </div>
          )}

          {/* Loaded Workbook: Sheet Selector + Scrollable Table */}
          {file && !isLoading && sheets.length > 0 && (
            <div className="flex flex-1 flex-col gap-3 overflow-hidden">
              {/* Sheet Selector */}
              <div className="flex shrink-0 items-center gap-2">
                <label
                  htmlFor="sheet-select"
                  className="shrink-0 text-xs font-semibold text-slate-600"
                >
                  Worksheet:
                </label>
                <select
                  id="sheet-select"
                  value={selectedSheetName}
                  onChange={(event) => {
                    setSelectedSheetName(event.target.value);
                    setError("");
                    setSuccess("");
                  }}
                  disabled={isConverting}
                  className="w-full max-w-xs rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-100"
                >
                  {sheets.map((sheet) => (
                    <option key={sheet.name} value={sheet.name}>
                      {sheet.name} ({sheet.rows.length} rows)
                    </option>
                  ))}
                </select>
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
                      <tbody>
                        {previewRows.map((row, rowIndex) => (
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

                  {activeSheet.rows.length > PREVIEW_ROWS && (
                    <p className="shrink-0 border-t border-slate-100 bg-slate-50/50 px-3 py-1.5 text-center text-[11px] text-slate-400">
                      Showing first {PREVIEW_ROWS} rows. All worksheet rows will
                      be exported.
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

        {/* RIGHT BOX: Zero-Scroll Compact Settings & Action Button */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div className="space-y-3">
            <h1 className="border-b border-slate-100 pb-2.5 text-base font-bold text-slate-800">
              Excel to CSV
            </h1>

            {/* Delimiter */}
            <div>
              <label
                htmlFor="excel-csv-delimiter"
                className="mb-1 block text-[11px] font-semibold text-slate-700"
              >
                Field Delimiter
              </label>
              <select
                id="excel-csv-delimiter"
                value={delimiter}
                onChange={(event) =>
                  setDelimiter(event.target.value as Delimiter)
                }
                disabled={isConverting}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              >
                <option value=",">Comma (,)</option>
                <option value=";">Semicolon (;)</option>
                <option value="\t">Tab</option>
                <option value="|">Pipe (|)</option>
              </select>
            </div>

            {/* Compact Checkboxes */}
            <div className="space-y-2">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
                <input
                  type="checkbox"
                  checked={includeBOM}
                  onChange={(event) => setIncludeBOM(event.target.checked)}
                  disabled={isConverting}
                  className="h-3.5 w-3.5 accent-teal-600"
                />
                <span className="text-xs font-medium text-slate-700">
                  Add UTF-8 BOM
                </span>
              </label>

              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
                <input
                  type="checkbox"
                  checked={protectFormulaValues}
                  onChange={(event) =>
                    setProtectFormulaValues(event.target.checked)
                  }
                  disabled={isConverting}
                  className="h-3.5 w-3.5 accent-teal-600"
                />
                <span className="text-xs font-medium text-slate-700">
                  Protect formula-like text
                </span>
              </label>
            </div>

            {/* Compact 3-Column Stats */}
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
                <p className="text-[10px] text-slate-500">Delimiter</p>
                <p className="text-xs font-bold text-slate-800">
                  {getDelimiterName(delimiter)}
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
              onClick={convertToCSV}
              disabled={!file || !activeSheet || isLoading || isConverting}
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
                  Download CSV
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
              .xlsx only · Max 20 MB · 20 sheets · 20,000 rows
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
