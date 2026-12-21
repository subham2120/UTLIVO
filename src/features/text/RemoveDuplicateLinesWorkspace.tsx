"use client";

import { useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  Copy,
  Download,
  Trash2,
  UploadCloud,
  ShieldCheck,
  CheckCircle2,
  ListFilter,
  FileText,
} from "lucide-react";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

interface ProcessedResult {
  lines: string[];
  originalCount: number;
  uniqueCount: number;
  duplicatesRemoved: number;
  emptyLinesRemoved: number;
}

function removeDuplicateLines(
  input: string,
  caseSensitive: boolean,
  ignoreWhitespace: boolean,
  removeEmptyLines: boolean
): ProcessedResult {
  if (!input) {
    return {
      lines: [],
      originalCount: 0,
      uniqueCount: 0,
      duplicatesRemoved: 0,
      emptyLinesRemoved: 0,
    };
  }

  const originalLines = input.split(/\r\n|\n|\r/);
  const seen = new Set<string>();
  const uniqueLines: string[] = [];

  let duplicatesRemoved = 0;
  let emptyLinesRemoved = 0;

  for (const line of originalLines) {
    const isEmpty = line.trim().length === 0;

    if (removeEmptyLines && isEmpty) {
      emptyLinesRemoved += 1;
      continue;
    }

    let key = ignoreWhitespace ? line.trim() : line;

    if (!caseSensitive) {
      key = key.toLocaleLowerCase();
    }

    if (seen.has(key)) {
      duplicatesRemoved += 1;
      continue;
    }

    seen.add(key);
    uniqueLines.push(line);
  }

  return {
    lines: uniqueLines,
    originalCount: originalLines.length,
    uniqueCount: uniqueLines.length,
    duplicatesRemoved,
    emptyLinesRemoved,
  };
}

export default function RemoveDuplicateLinesWorkspace() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [inputText, setInputText] = useState("");
  const [fileName, setFileName] = useState("");

  const [caseSensitive, setCaseSensitive] = useState(true);
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const [removeEmptyLines, setRemoveEmptyLines] = useState(false);

  const [hasProcessed, setHasProcessed] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const result = useMemo(
    () =>
      removeDuplicateLines(
        inputText,
        caseSensitive,
        ignoreWhitespace,
        removeEmptyLines
      ),
    [inputText, caseSensitive, ignoreWhitespace, removeEmptyLines]
  );

  const outputText = result.lines.join("\n");

  const updateInput = (value: string) => {
    setInputText(value);
    setHasProcessed(false);
    setSuccess("");
    setError("");
  };

  const handleFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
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
      setInputText(content);
      setFileName(file.name);
      setHasProcessed(false);
      setSuccess("Text file loaded successfully.");
    } catch {
      setError("Unable to read this file. Please try another file.");
    }

    event.target.value = "";
  };

  const processText = () => {
    if (!inputText.trim()) {
      setError("Please enter or upload some text first.");
      setSuccess("");
      return;
    }

    setHasProcessed(true);
    setError("");
    setSuccess(
      result.duplicatesRemoved > 0 || result.emptyLinesRemoved > 0
        ? "Duplicate lines removed successfully."
        : "No duplicate lines found."
    );
  };

  const clearWorkspace = () => {
    setInputText("");
    setFileName("");
    setHasProcessed(false);
    setSuccess("");
    setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const copyOutput = async () => {
    if (!hasProcessed) {
      setError("Please remove duplicate lines first.");
      return;
    }

    try {
      await navigator.clipboard.writeText(outputText);
      setError("");
      setSuccess("Cleaned text copied to clipboard.");
    } catch {
      setError("Clipboard access failed. Please copy manually.");
    }
  };

  const downloadOutput = () => {
    if (!hasProcessed) {
      setError("Please process your text before downloading.");
      return;
    }

    try {
      const blob = new Blob(["\uFEFF", outputText], {
        type: "text/plain;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      const safeName = fileName
        ? fileName.replace(/\.[^.]+$/, "").replace(/[\\/:*?"<>|]/g, "-")
        : "unique-lines";

      anchor.href = url;
      anchor.download = `${safeName}-cleaned.txt`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      setError("");
      setSuccess("Cleaned TXT file downloaded.");
    } catch {
      setError("Unable to download the cleaned text.");
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <input
        ref={fileInputRef}
        type="file"
        accept=".txt,.md,.csv,text/plain,text/markdown,text/csv"
        onChange={handleFileUpload}
        className="hidden"
      />

      {/* Fixed height 2-box grid so page never stretches or scrolls */}
      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-11rem)] lg:grid-cols-12">
        {/* LEFT BOX: Side-by-side Input & Output */}
        <section className="flex min-h-[440px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-8 lg:h-full xl:col-span-9">
          {/* Header */}
          <div className="mb-3 flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                {fileName || "Your Text"}
              </h2>
              <p className="text-xs text-slate-500">
                Paste text or upload TXT, MD, or CSV (max 5 MB)
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
              >
                <UploadCloud size={14} />
                Upload
              </button>

              <button
                type="button"
                onClick={clearWorkspace}
                disabled={!inputText}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
              >
                <Trash2 size={14} />
                Clear
              </button>
            </div>
          </div>

          {/* Side-by-side Textareas */}
          <div className="grid flex-1 grid-cols-1 gap-3 overflow-hidden md:grid-cols-2">
            {/* ORIGINAL TEXT */}
            <div className="flex min-h-[180px] flex-col">
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-[11px] font-bold text-slate-700">
                  Original Text
                </label>
                <span className="text-[10px] text-slate-400">
                  {result.originalCount.toLocaleString()} lines
                </span>
              </div>

              <textarea
                value={inputText}
                onChange={(event) => updateInput(event.target.value)}
                placeholder={
                  "Paste your lines here...\n\nApple\nBanana\nApple\nOrange\nBanana"
                }
                spellCheck
                className="w-full flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 font-mono text-sm leading-6 text-slate-700 outline-none transition-colors placeholder:text-slate-400 focus:border-teal-400 focus:bg-white focus:ring-2 focus:ring-teal-50"
              />
            </div>

            {/* CLEANED OUTPUT */}
            <div className="flex min-h-[180px] flex-col">
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-[11px] font-bold text-slate-700">
                  Unique Lines
                </label>
                <span className="text-[10px] text-teal-600">
                  {hasProcessed
                    ? `${result.uniqueCount.toLocaleString()} lines`
                    : "Pending"}
                </span>
              </div>

              <textarea
                value={hasProcessed ? outputText : ""}
                readOnly
                placeholder="Your cleaned text will appear here after processing..."
                className="w-full flex-1 resize-none rounded-xl border border-teal-200 bg-teal-50/30 p-3.5 font-mono text-sm leading-6 text-slate-700 outline-none placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Bottom Toolbar */}
          <div className="mt-3 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck size={14} className="text-teal-600" />
              <span>Processed locally in your browser.</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={copyOutput}
                disabled={!hasProcessed}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 disabled:opacity-40"
              >
                <Copy size={13} />
                Copy
              </button>

              <button
                type="button"
                onClick={downloadOutput}
                disabled={!hasProcessed}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600 disabled:opacity-40"
              >
                <Download size={13} />
                Download TXT
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT BOX: Zero-Scroll Compact Options & Summary */}
        <aside className="flex flex-col justify-between overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div className="space-y-2.5">
            <div className="border-b border-slate-100 pb-2">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <ListFilter size={17} className="text-teal-600" />
                Remove Duplicates
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Keep the first occurrence of each line.
              </p>
            </div>

            {/* Matching Options */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-slate-700">
                Matching Options
              </p>

              <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
                <input
                  type="checkbox"
                  checked={caseSensitive}
                  onChange={(event) => {
                    setCaseSensitive(event.target.checked);
                    setHasProcessed(false);
                    setSuccess("");
                  }}
                  className="mt-0.5 h-3.5 w-3.5 accent-teal-600"
                />
                <span>
                  <span className="block text-[11px] font-semibold text-slate-700">
                    Case-sensitive matching
                  </span>
                  <span className="block text-[10px] text-slate-500">
                    &quot;Apple&quot; and &quot;apple&quot; stay separate.
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
                <input
                  type="checkbox"
                  checked={ignoreWhitespace}
                  onChange={(event) => {
                    setIgnoreWhitespace(event.target.checked);
                    setHasProcessed(false);
                    setSuccess("");
                  }}
                  className="mt-0.5 h-3.5 w-3.5 accent-teal-600"
                />
                <span>
                  <span className="block text-[11px] font-semibold text-slate-700">
                    Ignore outer spaces
                  </span>
                  <span className="block text-[10px] text-slate-500">
                    Trim leading/trailing spaces when matching.
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
                <input
                  type="checkbox"
                  checked={removeEmptyLines}
                  onChange={(event) => {
                    setRemoveEmptyLines(event.target.checked);
                    setHasProcessed(false);
                    setSuccess("");
                  }}
                  className="mt-0.5 h-3.5 w-3.5 accent-teal-600"
                />
                <span>
                  <span className="block text-[11px] font-semibold text-slate-700">
                    Remove empty lines
                  </span>
                  <span className="block text-[10px] text-slate-500">
                    Exclude blank lines from the result.
                  </span>
                </span>
              </label>
            </div>

            {/* Compact 2x2 Summary Grid */}
            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                <FileText size={13} className="text-teal-600" />
                Summary
              </p>

              <div className="grid grid-cols-2 gap-1.5 text-center">
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5">
                  <p className="text-[10px] text-slate-500">Original</p>
                  <p className="text-sm font-bold text-slate-800">
                    {result.originalCount.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-lg border border-teal-200 bg-teal-50/50 px-2 py-1.5">
                  <p className="text-[10px] text-teal-700">Unique</p>
                  <p className="text-sm font-bold text-teal-700">
                    {result.uniqueCount.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-lg border border-rose-100 bg-rose-50/60 px-2 py-1.5">
                  <p className="text-[10px] text-rose-600">Duplicates</p>
                  <p className="text-sm font-bold text-rose-600">
                    {result.duplicatesRemoved.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5">
                  <p className="text-[10px] text-slate-500">Empty</p>
                  <p className="text-sm font-bold text-slate-800">
                    {result.emptyLinesRemoved.toLocaleString()}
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

          {/* Process Button */}
          <div className="mt-2.5 space-y-1.5">
            <button
              type="button"
              onClick={processText}
              disabled={!inputText.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              <ListFilter size={16} />
              Remove Duplicate Lines
            </button>

            <p className="text-center text-[10px] text-slate-400">
              First occurrence preserved · Original unchanged
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
