
"use client";

import { useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  Braces,
  UploadCloud,
  Copy,
  Download,
  Trash2,
  ShieldCheck,
  CheckCircle2,
  Code2,
  Minimize2,
  AlignLeft,
  FileText,
} from "lucide-react";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

type FormatMode = "pretty" | "minified";

interface JSONStats {
  objects: number;
  arrays: number;
  keys: number;
  strings: number;
  numbers: number;
  booleans: number;
  nulls: number;
  maxDepth: number;
}

function sortJsonKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortJsonKeys);
  }

  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .sort(([keyA], [keyB]) => keyA.localeCompare(keyB))
      .map(([key, item]) => [key, sortJsonKeys(item)] as const);

    return Object.fromEntries(entries);
  }

  return value;
}

function calculateJSONStats(value: unknown): JSONStats {
  const stats: JSONStats = {
    objects: 0,
    arrays: 0,
    keys: 0,
    strings: 0,
    numbers: 0,
    booleans: 0,
    nulls: 0,
    maxDepth: 0,
  };

  function visit(item: unknown, depth: number) {
    stats.maxDepth = Math.max(stats.maxDepth, depth);

    if (item === null) {
      stats.nulls++;
      return;
    }

    if (Array.isArray(item)) {
      stats.arrays++;
      item.forEach((child) => visit(child, depth + 1));
      return;
    }

    if (typeof item === "object") {
      stats.objects++;

      const entries = Object.entries(
        item as Record<string, unknown>
      );

      stats.keys += entries.length;

      entries.forEach(([, child]) => visit(child, depth + 1));
      return;
    }

    if (typeof item === "string") {
      stats.strings++;
    } else if (typeof item === "number") {
      stats.numbers++;
    } else if (typeof item === "boolean") {
      stats.booleans++;
    }
  }

  visit(value, 0);

  return stats;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function JSONFormatterWorkspace() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [inputJSON, setInputJSON] = useState("");
  const [outputJSON, setOutputJSON] = useState("");
  const [mode, setMode] = useState<FormatMode>("pretty");
  const [indentation, setIndentation] = useState<2 | 4>(2);
  const [sortKeys, setSortKeys] = useState(false);

  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const parsedResult = useMemo(() => {
    if (!inputJSON.trim()) {
      return {
        valid: false,
        value: null as unknown,
        error: "",
      };
    }

    try {
      return {
        valid: true,
        value: JSON.parse(inputJSON) as unknown,
        error: "",
      };
    } catch (err) {
      return {
        valid: false,
        value: null as unknown,
        error:
          err instanceof Error
            ? err.message
            : "Invalid JSON syntax.",
      };
    }
  }, [inputJSON]);

  const stats = useMemo(
    () =>
      parsedResult.valid
        ? calculateJSONStats(parsedResult.value)
        : null,
    [parsedResult]
  );

  const inputLines = inputJSON
    ? inputJSON.split(/\r\n|\r|\n/).length
    : 0;

  const outputLines = outputJSON
    ? outputJSON.split(/\r\n|\r|\n/).length
    : 0;

  const handleInputChange = (value: string) => {
    setInputJSON(value);
    setOutputJSON("");
    setError("");
    setSuccess("");
  };

  const handleFileUpload = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setSuccess("");

    if (!file.name.toLowerCase().endsWith(".json")) {
      setError("Please select a valid JSON file.");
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

      setInputJSON(content);
      setOutputJSON("");
      setFileName(file.name);
      setSuccess("JSON file loaded successfully.");
    } catch {
      setError("Unable to read this file. Please try another file.");
    }

    event.target.value = "";
  };

  const processJSON = (selectedMode: FormatMode) => {
    if (!inputJSON.trim()) {
      setError("Please enter or upload JSON data first.");
      setSuccess("");
      return;
    }

    try {
      const parsed: unknown = JSON.parse(inputJSON);

      const value = sortKeys ? sortJsonKeys(parsed) : parsed;

      const result = JSON.stringify(
        value,
        null,
        selectedMode === "pretty" ? indentation : 0
      );

      if (typeof result !== "string") {
        throw new Error("Unable to generate the JSON output.");
      }

      setOutputJSON(result);
      setMode(selectedMode);
      setError("");
      setSuccess(
        selectedMode === "pretty"
          ? "JSON formatted successfully."
          : "JSON minified successfully."
      );
    } catch (err) {
      setOutputJSON("");
      setError(
        err instanceof Error
          ? err.message
          : "Invalid JSON. Please check your input."
      );
      setSuccess("");
    }
  };

  const copyOutput = async () => {
    if (!outputJSON) {
      setError("Please format or minify JSON first.");
      return;
    }

    try {
      await navigator.clipboard.writeText(outputJSON);
      setError("");
      setSuccess("Formatted JSON copied to clipboard.");
    } catch {
      setError("Clipboard access failed. Please copy manually.");
    }
  };

  const downloadJSON = () => {
    if (!outputJSON) {
      setError("Please generate JSON output before downloading.");
      return;
    }

    try {
      const blob = new Blob(["\uFEFF", outputJSON], {
        type: "application/json;charset=utf-8",
      });

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");

      const safeName = fileName
        ? fileName.replace(/\.json$/i, "").replace(/[\\/:*?"<>|]/g, "-")
        : "formatted-json";

      anchor.href = url;
      anchor.download = `${safeName}.json`;

      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      setError("");
      setSuccess("JSON file downloaded successfully.");
    } catch {
      setError("Unable to download the JSON file.");
    }
  };

  const clearWorkspace = () => {
    setInputJSON("");
    setOutputJSON("");
    setFileName("");
    setError("");
    setSuccess("");
    setMode("pretty");
    setSortKeys(false);
    setIndentation(2);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const statItems = [
    { label: "Objects", value: stats?.objects ?? 0 },
    { label: "Arrays", value: stats?.arrays ?? 0 },
    { label: "Keys", value: stats?.keys ?? 0 },
    { label: "Strings", value: stats?.strings ?? 0 },
    { label: "Numbers", value: stats?.numbers ?? 0 },
    { label: "Booleans", value: stats?.booleans ?? 0 },
    { label: "Null Values", value: stats?.nulls ?? 0 },
    { label: "Max Depth", value: stats?.maxDepth ?? 0 },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleFileUpload}
        className="hidden"
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* LEFT PANEL: JSON EDITOR */}

        <section className="flex min-h-[560px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-8 xl:col-span-9">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                {fileName || "JSON Editor"}
              </h2>
              <p className="text-xs text-slate-500">
                Paste JSON data or upload a .json file.
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
              >
                <UploadCloud size={14} />
                Upload JSON
              </button>

              <button
                type="button"
                onClick={clearWorkspace}
                disabled={!inputJSON && !outputJSON}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
              >
                <Trash2 size={14} />
                Clear
              </button>
            </div>
          </div>

          {/* INPUT JSON */}

          <div className="flex flex-1 flex-col">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-700">
                Input JSON
              </label>

              <div className="flex items-center gap-2">
                {inputJSON.trim() && (
                  <span
                    className={`rounded-md px-2 py-1 text-[10px] font-bold ${
                      parsedResult.valid
                        ? "bg-teal-50 text-teal-700"
                        : "bg-rose-50 text-rose-600"
                    }`}
                  >
                    {parsedResult.valid ? "Valid JSON" : "Invalid JSON"}
                  </span>
                )}

                <span className="text-[10px] text-slate-400">
                  {inputLines} lines
                </span>
              </div>
            </div>

            <textarea
              value={inputJSON}
              onChange={(event) => handleInputChange(event.target.value)}
              placeholder={'Paste your JSON here...\n\n{\n  "name": "EZLIVO",\n  "active": true,\n  "tools": ["PDF", "Image", "Text"]\n}'}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              className="min-h-[220px] w-full flex-1 resize-y rounded-xl border border-slate-200 bg-slate-50/50 p-4 font-mono text-xs leading-6 text-slate-700 outline-none transition-colors placeholder:text-slate-400 focus:border-teal-400 focus:bg-white focus:ring-2 focus:ring-teal-50"
            />
          </div>

          {/* OUTPUT JSON */}

          <div className="mt-4 flex flex-1 flex-col">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-700">
                Output JSON
              </label>

              <span className="text-[10px] text-slate-400">
                {outputLines} lines
              </span>
            </div>

            <textarea
              value={outputJSON}
              readOnly
              placeholder="Formatted JSON will appear here..."
              spellCheck={false}
              className="min-h-[220px] w-full flex-1 resize-y rounded-xl border border-teal-200 bg-teal-50/30 p-4 font-mono text-xs leading-6 text-slate-700 outline-none placeholder:text-slate-400"
            />
          </div>

          {/* OUTPUT ACTIONS */}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-400">
              {formatFileSize(new Blob([outputJSON]).size)} output size
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={copyOutput}
                disabled={!outputJSON}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 disabled:opacity-40"
              >
                <Copy size={14} />
                Copy
              </button>

              <button
                type="button"
                onClick={downloadJSON}
                disabled={!outputJSON}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-700 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-600 disabled:opacity-40"
              >
                <Download size={14} />
                Download JSON
              </button>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <ShieldCheck size={14} className="text-teal-600" />
            JSON is processed locally in your browser.
          </div>
        </section>

        {/* RIGHT PANEL: SETTINGS AND STATISTICS */}

        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 xl:col-span-3">
          <div className="space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h1 className="flex items-center gap-2 text-base font-bold text-slate-800">
                <Braces size={19} className="text-teal-600" />
                JSON Formatter
              </h1>
              <p className="mt-1 text-xs text-slate-500">
                Format, minify and inspect JSON.
              </p>
            </div>

            {/* FORMAT SETTINGS */}

            <div>
              <p className="mb-2 text-xs font-semibold text-slate-700">
                Output Format
              </p>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => processJSON("pretty")}
                  disabled={!inputJSON.trim()}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 disabled:opacity-40"
                >
                  <AlignLeft size={14} />
                  Beautify
                </button>

                <button
                  type="button"
                  onClick={() => processJSON("minified")}
                  disabled={!inputJSON.trim()}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 disabled:opacity-40"
                >
                  <Minimize2 size={14} />
                  Minify
                </button>
              </div>
            </div>

            {/* INDENTATION */}

            <div>
              <label
                htmlFor="json-indentation"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Indentation
              </label>

              <select
                id="json-indentation"
                value={indentation}
                onChange={(event) =>
                  setIndentation(Number(event.target.value) as 2 | 4)
                }
                disabled={mode === "minified"}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-teal-500 disabled:bg-slate-50 disabled:text-slate-400"
              >
                <option value={2}>2 Spaces</option>
                <option value={4}>4 Spaces</option>
              </select>

              <p className="mt-1 text-[10px] text-slate-400">
                Used when you click Beautify.
              </p>
            </div>

            {/* SORT KEYS */}

            <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <input
                type="checkbox"
                checked={sortKeys}
                onChange={(event) => {
                  setSortKeys(event.target.checked);
                  setOutputJSON("");
                  setSuccess("");
                }}
                className="mt-0.5 h-3.5 w-3.5 accent-teal-600"
              />

              <span>
                <span className="block text-xs font-semibold text-slate-700">
                  Sort object keys
                </span>
                <span className="mt-0.5 block text-[10px] text-slate-500">
                  Sort keys alphabetically at every object level.
                </span>
              </span>
            </label>

            {/* JSON VALIDATION */}

            <div className="rounded-xl border border-slate-200 p-3">
              <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-700">
                <Code2 size={15} className="text-teal-600" />
                JSON Validation
              </p>

              {!inputJSON.trim() ? (
                <p className="text-xs text-slate-400">
                  Enter JSON to check its syntax.
                </p>
              ) : parsedResult.valid ? (
                <p className="flex items-center gap-1.5 text-xs font-semibold text-teal-700">
                  <CheckCircle2 size={15} />
                  Valid JSON syntax
                </p>
              ) : (
                <div>
                  <p className="text-xs font-semibold text-rose-600">
                    Invalid JSON
                  </p>
                  <p className="mt-1 break-words text-[10px] leading-relaxed text-rose-500">
                    {parsedResult.error}
                  </p>
                </div>
              )}
            </div>

            {/* JSON STATISTICS */}

            <div>
              <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-700">
                <FileText size={15} className="text-teal-600" />
                JSON Statistics
              </p>

              <div className="grid grid-cols-2 gap-2">
                {statItems.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-2.5"
                  >
                    <p className="text-[10px] text-slate-500">
                      {item.label}
                    </p>
                    <p className="mt-1 text-lg font-bold text-slate-800">
                      {item.value.toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>

              {!parsedResult.valid && inputJSON.trim() && (
                <p className="mt-2 text-[10px] text-slate-400">
                  Statistics appear after valid JSON is entered.
                </p>
              )}
            </div>

            {/* ALERTS */}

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

          <div className="mt-4 rounded-lg bg-slate-50 p-3 text-[10px] leading-relaxed text-slate-500">
            Supports standard JSON values: objects, arrays, strings,
            numbers, booleans and null.
          </div>
        </aside>
      </div>
    </div>
  );
}
