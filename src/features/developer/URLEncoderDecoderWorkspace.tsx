"use client";

import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  Link2,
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

type Mode = "encode" | "decode";
type EncodingType = "component" | "uri" | "form";

const ENCODING_OPTIONS: {
  value: EncodingType;
  label: string;
  description: string;
}[] = [
  {
    value: "component",
    label: "URL Component",
    description: "Encode individual text, query values or URL parameters.",
  },
  {
    value: "uri",
    label: "Full URL",
    description: "Preserve URL structure such as /, ?, &, and =.",
  },
  {
    value: "form",
    label: "Form Encoding",
    description: "Encode form data and represent spaces with +.",
  },
];

function encodeValue(value: string, type: EncodingType): string {
  switch (type) {
    case "component":
      return encodeURIComponent(value);
    case "uri":
      return encodeURI(value);
    case "form":
      return encodeURIComponent(value)
        .replace(/%20/g, "+")
        .replace(/[!'()*]/g, (character) =>
          `%${character.charCodeAt(0).toString(16).toUpperCase()}`
        );
    default:
      return encodeURIComponent(value);
  }
}

function decodeValue(value: string, type: EncodingType): string {
  switch (type) {
    case "component":
      return decodeURIComponent(value);
    case "uri":
      return decodeURI(value);
    case "form":
      return decodeURIComponent(value.replace(/\+/g, " "));
    default:
      return decodeURIComponent(value);
  }
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function URLEncoderDecoderWorkspace() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<Mode>("encode");
  const [encodingType, setEncodingType] =
    useState<EncodingType>("component");

  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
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

    if (!/\.(txt|md|csv|json|html|xml)$/i.test(file.name)) {
      setError("Please upload a TXT, MD, CSV, JSON, HTML or XML file.");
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
      setError("Unable to read this file. Please try another file.");
    }

    event.target.value = "";
  };

  const processInput = () => {
    if (!input.trim()) {
      setError(
        mode === "encode"
          ? "Please enter text or a URL to encode."
          : "Please enter encoded text to decode."
      );
      setSuccess("");
      return;
    }

    try {
      const result =
        mode === "encode"
          ? encodeValue(input, encodingType)
          : decodeValue(input, encodingType);

      setOutput(result);
      setError("");
      setSuccess(
        mode === "encode" ? "Encoded successfully." : "Decoded successfully."
      );
    } catch (err) {
      setOutput("");
      setSuccess("");
      setError(
        err instanceof URIError
          ? "Invalid URL encoding. Check % symbols and hex characters."
          : err instanceof Error
            ? err.message
            : "Unable to process this input."
      );
    }
  };

  const copyOutput = async () => {
    if (!output) {
      setError("Please process your input before copying.");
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
          ? "encoded-url"
          : "decoded-url";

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
        accept=".txt,.md,.csv,.json,.html,.xml,text/plain,application/json"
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
                {fileName || "URL Encoder / Decoder"}
              </h2>
              <p className="text-xs text-slate-500">
                Encode or decode URLs, text and query parameters (max 5 MB)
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
                  {mode === "encode" ? "Original Text / URL" : "Encoded Input"}
                </label>
                <span className="text-[10px] text-slate-400">
                  {input.length.toLocaleString()} chars · {formatSize(inputBytes)}
                </span>
              </div>

              <textarea
                value={input}
                onChange={(event) => handleInputChange(event.target.value)}
                placeholder={
                  mode === "encode"
                    ? "Enter a URL or text...\n\nhttps://example.com/search?q=hello world&city=Kolkata"
                    : "Paste encoded URL or text...\n\nhttps%3A%2F%2Fexample.com%2Fsearch%3Fq%3Dhello"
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
                  {mode === "encode" ? "Encoded Output" : "Decoded Output"}
                </label>
                <span className="text-[10px] text-teal-600">
                  {output.length.toLocaleString()} chars ·{" "}
                  {formatSize(outputBytes)}
                </span>
              </div>

              <textarea
                value={output}
                readOnly
                placeholder="Your result will appear here..."
                spellCheck={false}
                className="w-full flex-1 resize-none rounded-xl border border-teal-200 bg-teal-50/30 p-3.5 font-mono text-sm leading-6 text-slate-700 outline-none placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Bottom Toolbar */}
          <div className="mt-3 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck size={14} className="text-teal-600" />
              <span>URL processing happens locally in your browser.</span>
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
                <Link2 size={17} className="text-teal-600" />
                URL Tool
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Convert special characters safely.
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

            {/* Encoding Type */}
            <div>
              <label
                htmlFor="url-encoding-type"
                className="mb-1 block text-[11px] font-semibold text-slate-700"
              >
                Encoding Type
              </label>
              <select
                id="url-encoding-type"
                value={encodingType}
                onChange={(event) => {
                  setEncodingType(event.target.value as EncodingType);
                  setOutput("");
                  setError("");
                  setSuccess("");
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 outline-none focus:border-teal-500"
              >
                {ENCODING_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                {
                  ENCODING_OPTIONS.find(
                    (option) => option.value === encodingType
                  )?.description
                }
              </p>
            </div>

            {/* Compact 3-Column Summary */}
            <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 py-1.5 text-center">
              <div>
                <p className="text-[10px] text-slate-500">Input</p>
                <p className="text-[11px] font-bold text-slate-800">
                  {formatSize(inputBytes)}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Output</p>
                <p className="text-[11px] font-bold text-slate-800">
                  {formatSize(outputBytes)}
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
              {mode === "encode" ? "Encode URL" : "Decode URL"}
            </button>

            <p className="text-center text-[10px] text-slate-400">
              Supports URI, component & form encoding
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
