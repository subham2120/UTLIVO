"use client";

import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  Binary,
  UploadCloud,
  Copy,
  Download,
  Trash2,
  ShieldCheck,
  CheckCircle2,
  ArrowRightLeft,
  Lock,
  Unlock,
} from "lucide-react";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const CHUNK_SIZE = 0x8000;

type Mode = "encode" | "decode";

function encodeBase64(value: string, urlSafe: boolean): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";

  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    const chunk = bytes.subarray(i, i + CHUNK_SIZE);
    binary += String.fromCharCode(...chunk);
  }

  let result = btoa(binary);

  if (urlSafe) {
    result = result.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  return result;
}

function decodeBase64(value: string): string {
  let normalized = value
    .replace(/\s/g, "")
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  if (!normalized) {
    throw new Error("Please enter Base64 data first.");
  }

  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(normalized)) {
    throw new Error("Invalid Base64 characters or padding.");
  }

  if (normalized.includes("=") && normalized.length % 4 !== 0) {
    throw new Error("Invalid Base64 padding.");
  }

  const withoutPadding = normalized.replace(/=+$/g, "");

  if (withoutPadding.length % 4 === 1) {
    throw new Error("Invalid Base64 length.");
  }

  normalized =
    withoutPadding + "=".repeat((4 - (withoutPadding.length % 4)) % 4);

  let binary: string;

  try {
    binary = atob(normalized);
  } catch {
    throw new Error("Unable to decode this Base64 input.");
  }

  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error(
      "Decoded data is not valid UTF-8 text. This tool supports UTF-8 text decoding."
    );
  }
}

function formatNumber(value: number): string {
  return value.toLocaleString();
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function Base64Workspace() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<Mode>("encode");
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [urlSafe, setUrlSafe] = useState(false);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const inputBytes = new TextEncoder().encode(input).length;
  const outputBytes = new TextEncoder().encode(output).length;

  const handleInputChange = (value: string) => {
    setInput(value);
    setOutput("");
    setError("");
    setSuccess("");
  };

  const switchMode = (nextMode: Mode) => {
    setMode(nextMode);
    setInput("");
    setOutput("");
    setFileName("");
    setError("");
    setSuccess("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError("");
    setSuccess("");

    if (!/\.(txt|md|csv|json)$/i.test(file.name)) {
      setError("Please upload a TXT, MD, CSV or JSON text file.");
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
      setInput(content);
      setOutput("");
      setFileName(file.name);
      setSuccess("Text file loaded.");
    } catch {
      setError("Unable to read this file.");
    }

    event.target.value = "";
  };

  const processInput = () => {
    if (!input.trim()) {
      setError(
        mode === "encode"
          ? "Please enter text to encode."
          : "Please enter Base64 data to decode."
      );
      setSuccess("");
      return;
    }

    try {
      const result =
        mode === "encode"
          ? encodeBase64(input, urlSafe)
          : decodeBase64(input);

      setOutput(result);
      setError("");
      setSuccess(
        mode === "encode" ? "Encoded successfully." : "Decoded successfully."
      );
    } catch (err) {
      setOutput("");
      setSuccess("");
      setError(
        err instanceof Error ? err.message : "Unable to process this input."
      );
    }
  };

  const copyOutput = async () => {
    if (!output) {
      setError("Please process your input first.");
      return;
    }

    try {
      await navigator.clipboard.writeText(output);
      setError("");
      setSuccess("Output copied.");
    } catch {
      setError("Clipboard access failed. Please copy manually.");
    }
  };

  const downloadOutput = () => {
    if (!output) {
      setError("Please generate output before downloading.");
      return;
    }

    try {
      const blob = new Blob(["\uFEFF", output], {
        type: "text/plain;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      const safeName = fileName
        ? fileName.replace(/\.[^.]+$/, "").replace(/[\\/:*?"<>|]/g, "-")
        : mode === "encode"
          ? "encoded-base64"
          : "decoded-text";

      anchor.href = url;
      anchor.download = `${safeName}.txt`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      setError("");
      setSuccess("Output downloaded.");
    } catch {
      setError("Unable to download the output.");
    }
  };

  const clearWorkspace = () => {
    setInput("");
    setOutput("");
    setFileName("");
    setError("");
    setSuccess("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <input
        ref={fileInputRef}
        type="file"
        accept=".txt,.md,.csv,.json,text/plain,application/json"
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
                {fileName || "Base64 Workspace"}
              </h2>
              <p className="text-xs text-slate-500">
                Encode UTF-8 text to Base64 or decode Base64 (max 5 MB)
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
                disabled={!input && !output}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
              >
                <Trash2 size={14} />
                Clear
              </button>
            </div>
          </div>

          {/* Side-by-side Editors */}
          <div className="grid flex-1 grid-cols-1 gap-3 overflow-hidden md:grid-cols-2">
            {/* INPUT */}
            <div className="flex min-h-[180px] flex-col">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label className="text-[11px] font-bold text-slate-700">
                  {mode === "encode" ? "Original Text" : "Base64 Input"}
                </label>
                <span className="text-[10px] text-slate-400">
                  {formatNumber(input.length)} chars · {formatSize(inputBytes)}
                </span>
              </div>

              <textarea
                value={input}
                onChange={(event) => handleInputChange(event.target.value)}
                placeholder={
                  mode === "encode"
                    ? "Type or paste your text here...\n\nHello EZLIVO! नमस्ते दुनिया"
                    : "Paste your Base64 string here...\n\nSGVsbG8gVVRMSVZP"
                }
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
                className="w-full flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 font-mono text-sm leading-6 text-slate-700 outline-none transition-colors placeholder:text-slate-400 focus:border-teal-400 focus:bg-white focus:ring-2 focus:ring-teal-50"
              />
            </div>

            {/* OUTPUT */}
            <div className="flex min-h-[180px] flex-col">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label className="text-[11px] font-bold text-slate-700">
                  {mode === "encode" ? "Base64 Output" : "Decoded Text"}
                </label>
                <span className="text-[10px] text-teal-600">
                  {formatNumber(output.length)} chars ·{" "}
                  {formatSize(outputBytes)}
                </span>
              </div>

              <textarea
                value={output}
                readOnly
                placeholder={
                  mode === "encode"
                    ? "Your Base64 result will appear here..."
                    : "Your decoded text will appear here..."
                }
                spellCheck={false}
                className="w-full flex-1 resize-none rounded-xl border border-teal-200 bg-teal-50/30 p-3.5 font-mono text-sm leading-6 text-slate-700 outline-none placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Bottom Toolbar */}
          <div className="mt-3 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck size={14} className="text-teal-600" />
              <span>Data is processed locally in your browser.</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={copyOutput}
                disabled={!output}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 disabled:opacity-40"
              >
                <Copy size={13} />
                Copy
              </button>

              <button
                type="button"
                onClick={downloadOutput}
                disabled={!output}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600 disabled:opacity-40"
              >
                <Download size={13} />
                Download TXT
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT BOX: Zero-Scroll Compact Settings */}
        <aside className="flex flex-col justify-between overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div className="space-y-3">
            <div className="border-b border-slate-100 pb-2">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <Binary size={17} className="text-teal-600" />
                Base64 Tool
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Encode or decode UTF-8 text.
              </p>
            </div>

            {/* Mode Switch */}
            <div>
              <p className="mb-1.5 text-[11px] font-semibold text-slate-700">
                Operation
              </p>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => switchMode("encode")}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-bold transition-colors ${
                    mode === "encode"
                      ? "border-teal-300 bg-teal-50 text-teal-700"
                      : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                  }`}
                >
                  <Lock size={13} />
                  Encode
                </button>

                <button
                  type="button"
                  onClick={() => switchMode("decode")}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-bold transition-colors ${
                    mode === "decode"
                      ? "border-teal-300 bg-teal-50 text-teal-700"
                      : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                  }`}
                >
                  <Unlock size={13} />
                  Decode
                </button>
              </div>
            </div>

            {/* URL-Safe Option */}
            {mode === "encode" && (
              <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
                <input
                  type="checkbox"
                  checked={urlSafe}
                  onChange={(event) => {
                    setUrlSafe(event.target.checked);
                    setOutput("");
                    setSuccess("");
                    setError("");
                  }}
                  className="mt-0.5 h-3.5 w-3.5 accent-teal-600"
                />
                <span>
                  <span className="block text-[11px] font-semibold text-slate-700">
                    URL-safe Base64
                  </span>
                  <span className="block text-[10px] text-slate-500">
                    Uses - and _ instead of + and /, no padding.
                  </span>
                </span>
              </label>
            )}

            {/* Compact 3-Column Summary */}
            <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 py-1.5 text-center">
              <div>
                <p className="text-[10px] text-slate-500">Chars</p>
                <p className="text-[11px] font-bold text-slate-800">
                  {formatNumber(input.length)}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Size</p>
                <p className="text-[11px] font-bold text-slate-800">
                  {formatSize(inputBytes)}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Mode</p>
                <p className="text-[11px] font-bold text-teal-700">
                  {mode === "encode" ? "Enc" : "Dec"}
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
                <CheckCircle2 size={13} className="shrink-0" />
                {success}
              </p>
            )}
          </div>

          {/* Process Button */}
          <div className="mt-3 space-y-1.5">
            <button
              type="button"
              onClick={processInput}
              disabled={!input.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              <ArrowRightLeft size={16} />
              {mode === "encode" ? "Encode to Base64" : "Decode Base64"}
            </button>

            <p className="text-center text-[10px] text-slate-400">
              Supports UTF-8, multilingual text & emoji
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
