"use client";

import { useMemo, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import Papa from "papaparse";
import {
  FileSpreadsheet,
  UploadCloud,
  Download,
  ShieldCheck,
  Trash2,
  Loader2,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

const MAX_FILE_SIZE = 15 * 1024 * 1024;
const MAX_ROWS = 10000;
const MAX_COLUMNS = 40;
const PREVIEW_ROWS = 15;

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function cleanFileName(name: string): string {
  return name.replace(/\.csv$/i, "").replace(/[\\/:*?"<>|]/g, "-");
}

function getDelimiterName(delimiter: string): string {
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
      return delimiter || "Unknown";
  }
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

export default function CSVToExcelWorkspace() {
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [rows, setRows] = useState<string[][]>([]);
  const [delimiter, setDelimiter] = useState(",");
  const [parseNotice, setParseNotice] = useState("");

  const [useFirstRowAsHeader, setUseFirstRowAsHeader] = useState(true);

  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isConverting, setIsConverting] = useState(false);

  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const columnCount = useMemo(
    () => rows.reduce((maximum, row) => Math.max(maximum, row.length), 0),
    [rows]
  );

  const loadCSV = async (selectedFile: File) => {
    setError("");
    setSuccess("");
    setParseNotice("");
    setRows([]);
    setProgress(0);

    if (!selectedFile.name.toLowerCase().endsWith(".csv")) {
      setError("Please select a valid CSV file.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("File size must be less than 15 MB.");
      return;
    }

    setFile(selectedFile);
    setIsLoading(true);
    setProgressText("Reading CSV file...");

    try {
      const text = await selectedFile.text();
      const cleanText = text.replace(/^\uFEFF/, "");

      const result = Papa.parse<string[]>(cleanText, {
        skipEmptyLines: "greedy",
        dynamicTyping: false,
      });

      if (!result.data || result.data.length === 0) {
        throw new Error("No data was found in this CSV file.");
      }

      if (result.data.length > MAX_ROWS) {
        throw new Error(`Maximum supported rows are ${MAX_ROWS}.`);
      }

      const filteredRows = result.data.filter(
        (row) =>
          Array.isArray(row) &&
          row.some((cell) => String(cell ?? "").trim() !== "")
      );

      if (filteredRows.length === 0) {
        throw new Error("This CSV does not contain usable data.");
      }

      const maximumColumns = filteredRows.reduce(
        (maximum, row) => Math.max(maximum, row.length),
        0
      );

      if (maximumColumns > MAX_COLUMNS) {
        throw new Error(`Maximum supported columns are ${MAX_COLUMNS}.`);
      }

      const normalizedRows = filteredRows.map((row) =>
        Array.from({ length: maximumColumns }, (_, index) =>
          String(row[index] ?? "")
        )
      );

      setRows(normalizedRows);
      setDelimiter(result.meta.delimiter || ",");

      if (result.errors.length > 0) {
        setParseNotice(
          `${result.errors.length} CSV parsing issue(s) detected. Review preview before exporting.`
        );
      }

      setProgress(100);
      setProgressText("CSV loaded successfully.");
    } catch (err) {
      console.error("CSV loading error:", err);
      setFile(null);
      setRows([]);
      setError(
        err instanceof Error ? err.message : "Unable to read this CSV file."
      );
      setProgressText("");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      await loadCSV(selectedFile);
    }
    event.target.value = "";
  };

  const handleDrop = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    if (isLoading || isConverting) return;

    const selectedFile = event.dataTransfer.files?.[0];
    if (selectedFile) {
      await loadCSV(selectedFile);
    }
  };

  const resetWorkspace = () => {
    setFile(null);
    setRows([]);
    setDelimiter(",");
    setParseNotice("");
    setError("");
    setSuccess("");
    setProgress(0);
    setProgressText("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const convertToExcel = async () => {
    if (!file || rows.length === 0) {
      setError("Please upload a CSV file first.");
      return;
    }

    setError("");
    setSuccess("");
    setIsConverting(true);
    setProgress(10);
    setProgressText("Preparing Excel workbook...");

    try {
      const ExcelJS = await import("exceljs");
      const workbook = new ExcelJS.Workbook();

      workbook.creator = "UTLIVO";
      workbook.subject = "CSV to Excel conversion";
      workbook.created = new Date();

      const worksheet = workbook.addWorksheet("CSV Data");

      const widthPerColumn = Array.from(
        { length: columnCount },
        (_, columnIndex) => {
          const maximumLength = Math.max(
            ...rows.map((row) => String(row[columnIndex] ?? "").length),
            10
          );
          return Math.min(40, Math.max(12, maximumLength + 3));
        }
      );

      worksheet.columns = widthPerColumn.map((width, index) => ({
        key: `column${index + 1}`,
        width,
      }));

      worksheet.addRows(rows);

      if (useFirstRowAsHeader && rows.length > 0) {
        const headerRow = worksheet.getRow(1);
        headerRow.height = 24;
        headerRow.font = {
          bold: true,
          color: { argb: "FFFFFFFF" },
          size: 11,
        };
        headerRow.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FF334155" },
        };
        headerRow.alignment = {
          vertical: "middle",
          horizontal: "left",
          wrapText: true,
        };

        worksheet.autoFilter = {
          from: "A1",
          to: `${columnLetter(columnCount)}1`,
        };

        worksheet.views = [{ state: "frozen", ySplit: 1 }];
      } else {
        worksheet.views = [{ state: "frozen", ySplit: 0 }];
      }

      worksheet.eachRow((row, rowNumber) => {
        row.alignment = { vertical: "middle", wrapText: true };
        row.height = 20;

        if (!useFirstRowAsHeader && rowNumber % 2 === 0) {
          row.eachCell((cell) => {
            cell.fill = {
              type: "pattern",
              pattern: "solid",
              fgColor: { argb: "FFF8FAFC" },
            };
          });
        }

        if (useFirstRowAsHeader && rowNumber > 1 && rowNumber % 2 === 0) {
          row.eachCell((cell) => {
            cell.fill = {
              type: "pattern",
              pattern: "solid",
              fgColor: { argb: "FFF8FAFC" },
            };
          });
        }
      });

      setProgress(65);
      setProgressText("Applying Excel formatting...");

      const output = await workbook.xlsx.writeBuffer();
      const outputBytes = new Uint8Array(output);
      const arrayBuffer = outputBytes.buffer.slice(
        outputBytes.byteOffset,
        outputBytes.byteOffset + outputBytes.byteLength
      ) as ArrayBuffer;

      const blob = new Blob([arrayBuffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      setProgress(90);
      setProgressText("Preparing download...");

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
        `Successfully exported ${rows.length} rows into an Excel workbook.`
      );
    } catch (err) {
      console.error("CSV to Excel conversion error:", err);
      setError(
        err instanceof Error ? err.message : "Unable to convert this CSV file."
      );
      setProgressText("");
    } finally {
      setIsConverting(false);
    }
  };

  const previewRows = rows.slice(0, PREVIEW_ROWS);
  const previewHeader =
    useFirstRowAsHeader && previewRows.length > 0 ? previewRows[0] : null;
  const previewBody = previewHeader ? previewRows.slice(1) : previewRows;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Fixed height 2-box grid so page never stretches or scrolls */}
      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-11rem)] lg:grid-cols-12">
        {/* LEFT BOX: Upload Area & Scrollable CSV Table Preview */}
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
                {file ? file.name : "Upload CSV File"}
              </h2>
              <p className="text-xs text-slate-500">
                {file
                  ? `${formatFileSize(file.size)} · ${rows.length} rows · ${columnCount} columns`
                  : "CSV format only · Maximum size 15 MB"}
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
                Click to upload or drag & drop CSV
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Convert CSV files into formatted Excel (.xlsx) workbooks
              </p>

              <button
                type="button"
                className="mt-5 rounded-xl bg-slate-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600"
              >
                Choose CSV File
              </button>
            </div>
          )}

          {/* Loading Spinner */}
          {isLoading && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 size={24} className="animate-spin text-teal-600" />
              <p>{progressText || "Reading CSV file..."}</p>
            </div>
          )}

          {/* Loaded CSV Table Preview */}
          {file && !isLoading && rows.length > 0 && (
            <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-slate-50/70 px-3 py-2">
                <span className="text-xs font-semibold text-slate-700">
                  Data Preview · Delimiter: {getDelimiterName(delimiter)}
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

              {rows.length > PREVIEW_ROWS && (
                <p className="shrink-0 border-t border-slate-100 bg-slate-50/50 px-3 py-1.5 text-center text-[11px] text-slate-400">
                  Showing first {PREVIEW_ROWS} rows. All rows will be exported.
                </p>
              )}
            </div>
          )}

          {/* Privacy Footer */}
          <div className="mt-3 flex shrink-0 items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <ShieldCheck size={14} className="text-teal-600" />
            Your CSV file is parsed and converted locally in your browser.
          </div>
        </div>

        {/* RIGHT BOX: Zero-Scroll Compact Settings & Action Button */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div className="space-y-3">
            <h1 className="border-b border-slate-100 pb-2.5 text-base font-bold text-slate-800">
              CSV to Excel
            </h1>

            {/* Header Toggle */}
            <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
              <input
                type="checkbox"
                checked={useFirstRowAsHeader}
                onChange={(event) =>
                  setUseFirstRowAsHeader(event.target.checked)
                }
                disabled={isConverting}
                className="mt-0.5 h-3.5 w-3.5 accent-teal-600"
              />
              <span>
                <span className="block text-xs font-medium text-slate-700">
                  First row as header
                </span>
                <span className="block text-[10px] text-slate-500">
                  Style, freeze row 1 & add filters.
                </span>
              </span>
            </label>

            {/* Compact 3-Column CSV Stats */}
            <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 py-2 text-center">
              <div>
                <p className="text-[10px] text-slate-500">Rows</p>
                <p className="text-xs font-bold text-slate-800">
                  {rows.length || "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Cols</p>
                <p className="text-xs font-bold text-slate-800">
                  {columnCount || "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Delimiter</p>
                <p className="text-xs font-bold text-slate-800">
                  {file ? getDelimiterName(delimiter) : "—"}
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
            {parseNotice && (
              <p className="flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-800">
                <AlertTriangle size={13} className="mt-0.5 shrink-0" />
                <span>{parseNotice}</span>
              </p>
            )}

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
                !file || rows.length === 0 || isLoading || isConverting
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
                Convert Another CSV
              </button>
            )}

            <p className="text-center text-[10px] leading-tight text-slate-400">
              .csv only · Max 15 MB · 10,000 rows · 40 cols
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
