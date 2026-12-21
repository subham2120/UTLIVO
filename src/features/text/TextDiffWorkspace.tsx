"use client";

import { useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  GitCompare,
  UploadCloud,
  Copy,
  Download,
  Trash2,
  ShieldCheck,
  CheckCircle2,
  FileText,
} from "lucide-react";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_LINES = 1500;
const MAX_COMPARISON_CELLS = 1_500_000;

type DiffType = "added" | "removed" | "unchanged";
type TextSide = "original" | "modified";

interface DiffLine {
  type: DiffType;
  text: string;
}

interface DiffStats {
  added: number;
  removed: number;
  unchanged: number;
}

interface DiffOptions {
  caseSensitive: boolean;
  ignoreWhitespace: boolean;
}

function normalizeLine(line: string, options: DiffOptions): string {
  let result = line;

  if (options.ignoreWhitespace) {
    result = result.trim().replace(/\s+/gu, " ");
  }

  if (!options.caseSensitive) {
    result = result.toLocaleLowerCase();
  }

  return result;
}

function createLineDiff(
  originalText: string,
  modifiedText: string,
  options: DiffOptions
): DiffLine[] {
  const originalLines =
    originalText === "" ? [] : originalText.split(/\r\n|\r|\n/);

  const modifiedLines =
    modifiedText === "" ? [] : modifiedText.split(/\r\n|\r|\n/);

  const n = originalLines.length;
  const m = modifiedLines.length;

  if (n > MAX_LINES || m > MAX_LINES) {
    throw new Error(
      `Maximum ${MAX_LINES.toLocaleString()} lines are supported in each text.`
    );
  }

  if ((n + 1) * (m + 1) > MAX_COMPARISON_CELLS) {
    throw new Error(
      "The comparison is too large. Please use smaller texts."
    );
  }

  const originalKeys = originalLines.map((line) =>
    normalizeLine(line, options)
  );

  const modifiedKeys = modifiedLines.map((line) =>
    normalizeLine(line, options)
  );

  const matrix = Array.from(
    { length: n + 1 },
    () => new Uint32Array(m + 1)
  );

  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      if (originalKeys[i] === modifiedKeys[j]) {
        matrix[i][j] = matrix[i + 1][j + 1] + 1;
      } else {
        matrix[i][j] = Math.max(matrix[i + 1][j], matrix[i][j + 1]);
      }
    }
  }

  const result: DiffLine[] = [];
  let i = 0;
  let j = 0;

  while (i < n || j < m) {
    if (i < n && j < m && originalKeys[i] === modifiedKeys[j]) {
      result.push({ type: "unchanged", text: originalLines[i] });
      i++;
      j++;
    } else if (
      j < m &&
      (i === n || matrix[i][j + 1] >= matrix[i + 1][j])
    ) {
      result.push({ type: "added", text: modifiedLines[j] });
      j++;
    } else if (i < n) {
      result.push({ type: "removed", text: originalLines[i] });
      i++;
    }
  }

  return result;
}

function getDiffStats(lines: DiffLine[]): DiffStats {
  return lines.reduce(
    (stats, line) => {
      stats[line.type]++;
      return stats;
    },
    { added: 0, removed: 0, unchanged: 0 }
  );
}

function createDiffReport(lines: DiffLine[]): string {
  return lines
    .map((line) => {
      switch (line.type) {
        case "added":
          return `+ ${line.text}`;
        case "removed":
          return `- ${line.text}`;
        default:
          return `  ${line.text}`;
      }
    })
    .join("\n");
}

export default function TextDiffWorkspace() {
  const originalFileRef = useRef<HTMLInputElement>(null);
  const modifiedFileRef = useRef<HTMLInputElement>(null);

  const [originalText, setOriginalText] = useState("");
  const [modifiedText, setModifiedText] = useState("");

  const [originalFileName, setOriginalFileName] = useState("");
  const [modifiedFileName, setModifiedFileName] = useState("");

  const [caseSensitive, setCaseSensitive] = useState(true);
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);

  const [diffLines, setDiffLines] = useState<DiffLine[] | null>(null);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const stats = useMemo(
    () => (diffLines ? getDiffStats(diffLines) : null),
    [diffLines]
  );

  const invalidateResult = () => {
    setDiffLines(null);
    setSuccess("");
    setError("");
  };

  const handleFileUpload = async (
    side: TextSide,
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError("");
    setSuccess("");

    if (!/\.(txt|md|csv)$/i.test(file.name)) {
      setError("Please upload a TXT, MD or CSV file.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("File size must be less than 5 MB.");
      event.target.value = "";
      return;
    }

    try {
      const content = await file.text();

      if (side === "original") {
        setOriginalText(content);
        setOriginalFileName(file.name);
      } else {
        setModifiedText(content);
        setModifiedFileName(file.name);
      }

      setDiffLines(null);
      setSuccess(`${file.name} loaded.`);
    } catch {
      setError("Unable to read this file. Please try another file.");
    }

    event.target.value = "";
  };

  const compareTexts = () => {
    if (!originalText && !modifiedText) {
      setError("Please enter or upload at least one text.");
      setSuccess("");
      return;
    }

    try {
      const result = createLineDiff(originalText, modifiedText, {
        caseSensitive,
        ignoreWhitespace,
      });

      setDiffLines(result);
      setError("");

      const summary = getDiffStats(result);
      setSuccess(
        summary.added === 0 && summary.removed === 0
          ? "No differences found. Both texts match."
          : "Comparison completed."
      );
    } catch (err) {
      setDiffLines(null);
      setSuccess("");
      setError(
        err instanceof Error
          ? err.message
          : "Unable to compare these texts."
      );
    }
  };

  const clearWorkspace = () => {
    setOriginalText("");
    setModifiedText("");
    setOriginalFileName("");
    setModifiedFileName("");
    setDiffLines(null);
    setSuccess("");
    setError("");

    if (originalFileRef.current) originalFileRef.current.value = "";
    if (modifiedFileRef.current) modifiedFileRef.current.value = "";
  };

  const copyReport = async () => {
    if (!diffLines) {
      setError("Please compare the texts first.");
      return;
    }

    try {
      await navigator.clipboard.writeText(createDiffReport(diffLines));
      setError("");
      setSuccess("Diff report copied.");
    } catch {
      setError("Clipboard access failed. Please copy manually.");
    }
  };

  const downloadReport = () => {
    if (!diffLines) {
      setError("Please compare the texts before downloading.");
      return;
    }

    try {
      const report = [
        "UTLIVO - TEXT DIFF REPORT",
        "=========================",
        "",
        `Added lines: ${stats?.added ?? 0}`,
        `Removed lines: ${stats?.removed ?? 0}`,
        `Unchanged lines: ${stats?.unchanged ?? 0}`,
        "",
        "DIFF",
        "----",
        createDiffReport(diffLines),
      ].join("\n");

      const blob = new Blob(["\uFEFF", report], {
        type: "text/plain;charset=utf-8",
      });

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "utlivo-text-diff-report.txt";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      setError("");
      setSuccess("Diff report downloaded.");
    } catch {
      setError("Unable to download the diff report.");
    }
  };

  const originalLineCount =
    originalText === "" ? 0 : originalText.split(/\r\n|\r|\n/).length;
  const modifiedLineCount =
    modifiedText === "" ? 0 : modifiedText.split(/\r\n|\r|\n/).length;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <input
        ref={originalFileRef}
        type="file"
        accept=".txt,.md,.csv,text/plain,text/markdown,text/csv"
        onChange={(event) => handleFileUpload("original", event)}
        className="hidden"
      />

      <input
        ref={modifiedFileRef}
        type="file"
        accept=".txt,.md,.csv,text/plain,text/markdown,text/csv"
        onChange={(event) => handleFileUpload("modified", event)}
        className="hidden"
      />

      {/* Fixed height 2-box grid so page never stretches or scrolls */}
      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-11rem)] lg:grid-cols-12">
        {/* LEFT BOX: Dual Inputs + Scrollable Diff Report */}
        <section className="flex min-h-[500px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-8 lg:h-full xl:col-span-9">
          {/* Header */}
          <div className="mb-3 flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                Compare Your Texts
              </h2>
              <p className="text-xs text-slate-500">
                Paste or upload two versions (max {MAX_LINES.toLocaleString()}{" "}
                lines each)
              </p>
            </div>

            <button
              type="button"
              onClick={clearWorkspace}
              disabled={!originalText && !modifiedText}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
            >
              <Trash2 size={14} />
              Clear All
            </button>
          </div>

          {/* Original & Modified Inputs */}
          <div className="grid shrink-0 grid-cols-1 gap-3 md:grid-cols-2">
            {/* ORIGINAL */}
            <div className="flex min-w-0 flex-col">
              <div className="mb-1 flex items-center justify-between gap-2">
                <label className="truncate text-[11px] font-bold text-slate-700">
                  {originalFileName || "Original Text"}{" "}
                  <span className="font-normal text-slate-400">
                    ({originalLineCount})
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => originalFileRef.current?.click()}
                  className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-teal-700 hover:text-teal-800"
                >
                  <UploadCloud size={12} />
                  Upload
                </button>
              </div>

              <textarea
                value={originalText}
                onChange={(event) => {
                  setOriginalText(event.target.value);
                  invalidateResult();
                }}
                placeholder="Paste the original version here..."
                spellCheck
                className="h-[150px] w-full resize-none rounded-xl border border-slate-200 bg-slate-50/60 p-3 font-mono text-xs leading-5 text-slate-700 outline-none transition-colors placeholder:text-slate-400 focus:border-teal-400 focus:bg-white focus:ring-2 focus:ring-teal-50"
              />
            </div>

            {/* MODIFIED */}
            <div className="flex min-w-0 flex-col">
              <div className="mb-1 flex items-center justify-between gap-2">
                <label className="truncate text-[11px] font-bold text-slate-700">
                  {modifiedFileName || "Modified Text"}{" "}
                  <span className="font-normal text-slate-400">
                    ({modifiedLineCount})
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => modifiedFileRef.current?.click()}
                  className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-teal-700 hover:text-teal-800"
                >
                  <UploadCloud size={12} />
                  Upload
                </button>
              </div>

              <textarea
                value={modifiedText}
                onChange={(event) => {
                  setModifiedText(event.target.value);
                  invalidateResult();
                }}
                placeholder="Paste the modified version here..."
                spellCheck
                className="h-[150px] w-full resize-none rounded-xl border border-slate-200 bg-slate-50/60 p-3 font-mono text-xs leading-5 text-slate-700 outline-none transition-colors placeholder:text-slate-400 focus:border-teal-400 focus:bg-white focus:ring-2 focus:ring-teal-50"
              />
            </div>
          </div>

          {/* Diff Report Header */}
          <div className="mt-3 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
            <div className="flex items-center gap-3 text-[11px]">
              <span className="font-bold text-slate-800">Difference Report</span>
              <span className="text-slate-400">
                <span className="font-bold text-emerald-700">+ Added</span>
                {" · "}
                <span className="font-bold text-rose-600">− Removed</span>
                {" · "}
                <span className="font-bold text-slate-500">= Same</span>
              </span>
            </div>

            {diffLines && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={copyReport}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
                >
                  <Copy size={12} />
                  Copy
                </button>

                <button
                  type="button"
                  onClick={downloadReport}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-700 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-teal-600"
                >
                  <Download size={12} />
                  Download
                </button>
              </div>
            )}
          </div>

          {/* Diff Output Area (fills remaining height & scrolls internally) */}
          <div className="mt-2 min-h-[140px] flex-1 overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70">
            {diffLines ? (
              <div className="h-full overflow-auto p-2">
                {diffLines.length > 0 ? (
                  <div className="space-y-1">
                    {diffLines.map((line, index) => {
                      const lineStyle =
                        line.type === "added"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                          : line.type === "removed"
                            ? "border-rose-200 bg-rose-50 text-rose-800"
                            : "border-transparent bg-white text-slate-600";

                      const sign =
                        line.type === "added"
                          ? "+"
                          : line.type === "removed"
                            ? "−"
                            : " ";

                      return (
                        <div
                          key={`${index}-${line.type}`}
                          className={`flex min-w-0 items-start gap-2 rounded-md border px-2.5 py-1 font-mono text-xs ${lineStyle}`}
                        >
                          <span className="w-3 shrink-0 select-none font-bold">
                            {sign}
                          </span>
                          <span className="min-w-0 whitespace-pre-wrap break-all">
                            {line.text || " "}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="p-5 text-center text-xs text-slate-500">
                    No lines to display.
                  </p>
                )}
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center p-4 text-center">
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                  <GitCompare size={20} />
                </div>
                <p className="text-xs font-semibold text-slate-700">
                  Your comparison will appear here
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Add both versions and click Compare Texts.
                </p>
              </div>
            )}
          </div>

          {/* Privacy Footer */}
          <div className="mt-2.5 flex shrink-0 items-center justify-center gap-1.5 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
            <ShieldCheck size={14} className="text-teal-600" />
            Comparison runs locally in your browser.
          </div>
        </section>

        {/* RIGHT BOX: Zero-Scroll Compact Settings & Summary */}
        <aside className="flex flex-col justify-between overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div className="space-y-3">
            <div className="border-b border-slate-100 pb-2">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <GitCompare size={17} className="text-teal-600" />
                Text Diff
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Find added, removed & unchanged lines.
              </p>
            </div>

            {/* Comparison Options */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-slate-700">
                Comparison Options
              </p>

              <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
                <input
                  type="checkbox"
                  checked={caseSensitive}
                  onChange={(event) => {
                    setCaseSensitive(event.target.checked);
                    invalidateResult();
                  }}
                  className="mt-0.5 h-3.5 w-3.5 accent-teal-600"
                />
                <span>
                  <span className="block text-[11px] font-semibold text-slate-700">
                    Case-sensitive
                  </span>
                  <span className="block text-[10px] text-slate-500">
                    &quot;Hello&quot; and &quot;hello&quot; count as different.
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
                <input
                  type="checkbox"
                  checked={ignoreWhitespace}
                  onChange={(event) => {
                    setIgnoreWhitespace(event.target.checked);
                    invalidateResult();
                  }}
                  className="mt-0.5 h-3.5 w-3.5 accent-teal-600"
                />
                <span>
                  <span className="block text-[11px] font-semibold text-slate-700">
                    Ignore whitespace
                  </span>
                  <span className="block text-[10px] text-slate-500">
                    Ignore outer and repeated spaces.
                  </span>
                </span>
              </label>
            </div>

            {/* Compact 3-Column Summary Strip */}
            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                <FileText size={13} className="text-teal-600" />
                Summary
              </p>

              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 px-1.5 py-2">
                  <p className="text-[10px] text-emerald-700">Added</p>
                  <p className="text-sm font-bold text-emerald-700">
                    {stats?.added.toLocaleString() ?? "—"}
                  </p>
                </div>

                <div className="rounded-lg border border-rose-200 bg-rose-50/60 px-1.5 py-2">
                  <p className="text-[10px] text-rose-600">Removed</p>
                  <p className="text-sm font-bold text-rose-600">
                    {stats?.removed.toLocaleString() ?? "—"}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-2">
                  <p className="text-[10px] text-slate-500">Same</p>
                  <p className="text-sm font-bold text-slate-800">
                    {stats?.unchanged.toLocaleString() ?? "—"}
                  </p>
                </div>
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
                <CheckCircle2 size={13} className="shrink-0" />
                {success}
              </p>
            )}
          </div>

          {/* Compare Action */}
          <div className="mt-3 space-y-1.5">
            <button
              type="button"
              onClick={compareTexts}
              disabled={!originalText && !modifiedText}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              <GitCompare size={16} />
              Compare Texts
            </button>

            <p className="text-center text-[10px] text-slate-400">
              Line-based LCS diff · Max {MAX_LINES.toLocaleString()} lines
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
