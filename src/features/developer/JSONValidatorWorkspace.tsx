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
  XCircle,
  FileJson,
  Code2,
  ListChecks,
} from "lucide-react";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

interface ValidationResult {
  valid: boolean;
  parsedValue: unknown;
  error: string;
  rootType: string;
  keys: number;
  items: number;
  depth: number;
}

function getRootType(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  if (typeof value === "object") return "object";
  return typeof value;
}

function analyzeJSON(value: unknown) {
  let keys = 0;
  let items = 0;
  let maxDepth = 0;

  function visit(current: unknown, depth: number) {
    maxDepth = Math.max(maxDepth, depth);

    if (Array.isArray(current)) {
      items += current.length;
      current.forEach((item) => visit(item, depth + 1));
      return;
    }

    if (current !== null && typeof current === "object") {
      const entries = Object.entries(current as Record<string, unknown>);
      keys += entries.length;
      entries.forEach(([, child]) => visit(child, depth + 1));
    }
  }

  visit(value, 0);
  return { keys, items, depth: maxDepth };
}

function validateJSON(input: string): ValidationResult {
  try {
    const parsedValue: unknown = JSON.parse(input);
    const analysis = analyzeJSON(parsedValue);

    return {
      valid: true,
      parsedValue,
      error: "",
      rootType: getRootType(parsedValue),
      ...analysis,
    };
  } catch (error) {
    return {
      valid: false,
      parsedValue: null,
      error:
        error instanceof Error ? error.message : "Invalid JSON syntax.",
      rootType: "—",
      keys: 0,
      items: 0,
      depth: 0,
    };
  }
}

export default function JSONValidatorWorkspace() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [inputJSON, setInputJSON] = useState("");
  const [hasValidated, setHasValidated] = useState(false);
  const [indentation, setIndentation] = useState<2 | 4>(2);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const validation = useMemo(() => validateJSON(inputJSON), [inputJSON]);

  const formattedJSON = useMemo(() => {
    if (!validation.valid || !hasValidated) return "";
    return JSON.stringify(validation.parsedValue, null, indentation);
  }, [validation, hasValidated, indentation]);

  const inputLines = inputJSON ? inputJSON.split(/\r\n|\r|\n/).length : 0;

  const invalidateResult = (value: string) => {
    setInputJSON(value);
    setHasValidated(false);
    setError("");
    setSuccess("");
  };

  const handleFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError("");
    setSuccess("");

    if (!file.name.toLowerCase().endsWith(".json")) {
      setError("Please select a valid .json file.");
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
      setFileName(file.name);
      setHasValidated(false);
      setSuccess("JSON file loaded.");
    } catch {
      setError("Unable to read this JSON file.");
    }

    event.target.value = "";
  };

  const validateInput = () => {
    if (!inputJSON.trim()) {
      setError("Please enter or upload JSON data first.");
      setSuccess("");
      setHasValidated(false);
      return;
    }

    const result = validateJSON(inputJSON);
    setHasValidated(true);

    if (result.valid) {
      setError("");
      setSuccess("Valid JSON! No syntax errors found.");
    } else {
      setError(result.error);
      setSuccess("");
    }
  };

  const copyFormattedJSON = async () => {
    if (!formattedJSON) {
      setError("Please validate valid JSON before copying.");
      return;
    }

    try {
      await navigator.clipboard.writeText(formattedJSON);
      setError("");
      setSuccess("Formatted JSON copied.");
    } catch {
      setError("Clipboard access failed. Please copy manually.");
    }
  };

  const downloadJSON = () => {
    if (!formattedJSON) {
      setError("Please validate valid JSON before downloading.");
      return;
    }

    try {
      const blob = new Blob(["\uFEFF", formattedJSON], {
        type: "application/json;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      const safeName = fileName
        ? fileName.replace(/\.json$/i, "").replace(/[\\/:*?"<>|]/g, "-")
        : "validated-json";

      anchor.href = url;
      anchor.download = `${safeName}-validated.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      setError("");
      setSuccess("Validated JSON downloaded.");
    } catch {
      setError("Unable to download the JSON file.");
    }
  };

  const clearWorkspace = () => {
    setInputJSON("");
    setFileName("");
    setHasValidated(false);
    setIndentation(2);
    setError("");
    setSuccess("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const statItems = [
    { label: "Root Type", value: validation.rootType },
    { label: "Keys", value: validation.keys },
    { label: "Items", value: validation.items },
    { label: "Depth", value: validation.depth },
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

      {/* Fixed height 2-box grid so page never stretches or scrolls */}
      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-11rem)] lg:grid-cols-12">
        {/* LEFT BOX: Side-by-side Input & Validation Output */}
        <section className="flex min-h-[440px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-8 lg:h-full xl:col-span-9">
          {/* Header */}
          <div className="mb-3 flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                {fileName || "JSON Input"}
              </h2>
              <p className="text-xs text-slate-500">
                Paste JSON data or upload a .json file (max 5 MB)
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
                disabled={!inputJSON}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
              >
                <Trash2 size={14} />
                Clear
              </button>
            </div>
          </div>

          {/* Side-by-side Input & Output */}
          <div className="grid flex-1 grid-cols-1 gap-3 overflow-hidden md:grid-cols-2">
            {/* INPUT EDITOR */}
            <div className="flex min-h-[180px] flex-col">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label className="text-[11px] font-bold text-slate-700">
                  Enter JSON
                </label>

                <div className="flex items-center gap-2">
                  {inputJSON.trim() && hasValidated && (
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                        validation.valid
                          ? "bg-teal-50 text-teal-700"
                          : "bg-rose-50 text-rose-600"
                      }`}
                    >
                      {validation.valid ? "VALID" : "INVALID"}
                    </span>
                  )}
                  <span className="text-[10px] text-slate-400">
                    {inputLines} lines
                  </span>
                </div>
              </div>

              <textarea
                value={inputJSON}
                onChange={(event) => invalidateResult(event.target.value)}
                placeholder={
                  'Paste JSON data here...\n\n{\n  "name": "UTLIVO",\n  "active": true,\n  "tools": ["PDF", "Image", "Text"]\n}'
                }
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
                className="w-full flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 font-mono text-xs leading-6 text-slate-700 outline-none transition-colors placeholder:text-slate-400 focus:border-teal-400 focus:bg-white focus:ring-2 focus:ring-teal-50"
              />
            </div>

            {/* VALIDATION OUTPUT */}
            <div className="flex min-h-[180px] flex-col overflow-hidden">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label className="text-[11px] font-bold text-slate-700">
                  Validation Output
                </label>
                <span className="text-[10px] text-teal-600">
                  {formattedJSON ? `${indentation} spaces` : "Pending"}
                </span>
              </div>

              <div className="flex-1 overflow-hidden rounded-xl border border-teal-200 bg-teal-50/30">
                {formattedJSON ? (
                  <pre className="h-full overflow-auto whitespace-pre-wrap break-words p-3.5 font-mono text-xs leading-6 text-slate-700">
                    {formattedJSON}
                  </pre>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center p-4 text-center">
                    <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                      <FileJson size={20} />
                    </div>
                    <p className="text-xs font-semibold text-slate-700">
                      No formatted output yet
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Enter JSON and click Validate JSON.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Bottom Toolbar */}
          <div className="mt-3 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck size={14} className="text-teal-600" />
              <span>JSON validation happens locally in your browser.</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={copyFormattedJSON}
                disabled={!formattedJSON}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 disabled:opacity-40"
              >
                <Copy size={13} />
                Copy
              </button>

              <button
                type="button"
                onClick={downloadJSON}
                disabled={!formattedJSON}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600 disabled:opacity-40"
              >
                <Download size={13} />
                Download
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT BOX: Zero-Scroll Compact Validation Panel */}
        <aside className="flex flex-col justify-between overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div className="space-y-3">
            <div className="border-b border-slate-100 pb-2">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <Braces size={17} className="text-teal-600" />
                JSON Validator
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Check JSON syntax and structure.
              </p>
            </div>

            {/* Validation Status */}
            <div
              className={`rounded-xl border px-3 py-2.5 ${
                hasValidated && validation.valid
                  ? "border-teal-200 bg-teal-50/60"
                  : hasValidated
                    ? "border-rose-200 bg-rose-50/60"
                    : "border-slate-200 bg-slate-50"
              }`}
            >
              {hasValidated && validation.valid ? (
                <>
                  <div className="flex items-center gap-1.5 text-teal-700">
                    <CheckCircle2 size={17} />
                    <span className="text-xs font-bold">Valid JSON</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-600">
                    No syntax errors found.
                  </p>
                </>
              ) : hasValidated ? (
                <>
                  <div className="flex items-center gap-1.5 text-rose-600">
                    <XCircle size={17} />
                    <span className="text-xs font-bold">Invalid JSON</span>
                  </div>
                  <p className="mt-1 line-clamp-3 break-words text-[10px] leading-relaxed text-rose-600">
                    {validation.error}
                  </p>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <ListChecks size={17} />
                    <span className="text-xs font-bold">Waiting for input</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Status will appear here after validation.
                  </p>
                </>
              )}
            </div>

            {/* Output Indentation */}
            <div>
              <label
                htmlFor="validator-indentation"
                className="mb-1 block text-[11px] font-semibold text-slate-700"
              >
                Output Indentation
              </label>
              <select
                id="validator-indentation"
                value={indentation}
                onChange={(event) =>
                  setIndentation(Number(event.target.value) as 2 | 4)
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 outline-none focus:border-teal-500"
              >
                <option value={2}>2 Spaces</option>
                <option value={4}>4 Spaces</option>
              </select>
            </div>

            {/* Compact 2x2 Structure Grid */}
            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                <Code2 size={13} className="text-teal-600" />
                JSON Structure
              </p>

              <div className="grid grid-cols-2 gap-1.5 text-center">
                {statItems.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5"
                  >
                    <p className="text-[10px] text-slate-500">{item.label}</p>
                    <p className="truncate text-sm font-bold text-slate-800">
                      {hasValidated && validation.valid ? item.value : "—"}
                    </p>
                  </div>
                ))}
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

          {/* Validate Action */}
          <div className="mt-3 space-y-1.5">
            <button
              type="button"
              onClick={validateInput}
              disabled={!inputJSON.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              <ListChecks size={16} />
              Validate JSON
            </button>

            <p className="text-center text-[10px] text-slate-400">
              Objects, arrays, strings, numbers, booleans & null
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
