"use client";

import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  Type,
  Copy,
  Download,
  Trash2,
  UploadCloud,
  ShieldCheck,
  CheckCircle2,
  RotateCcw,
} from "lucide-react";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

type CaseType =
  | "uppercase"
  | "lowercase"
  | "title"
  | "sentence"
  | "capitalized"
  | "alternating"
  | "inverse";

const CASE_OPTIONS: { value: CaseType; label: string; example: string }[] = [
  { value: "uppercase", label: "UPPERCASE", example: "HELLO WORLD" },
  { value: "lowercase", label: "lowercase", example: "hello world" },
  { value: "title", label: "Title Case", example: "Hello World" },
  { value: "sentence", label: "Sentence case", example: "Hello world." },
  { value: "capitalized", label: "Capitalized Case", example: "Hello World" },
  { value: "alternating", label: "aLtErNaTiNg", example: "HeLlO wOrLd" },
  { value: "inverse", label: "InVeRsE CaSe", example: "hELLO wORLD" },
];

function toTitleCase(value: string): string {
  return value
    .toLocaleLowerCase()
    .replace(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu, (word) => {
      const characters = Array.from(word);
      if (!characters.length) return word;
      return characters[0].toLocaleUpperCase() + characters.slice(1).join("");
    });
}

function toSentenceCase(value: string): string {
  let capitalizeNext = true;
  let result = "";

  for (const character of Array.from(value)) {
    if (capitalizeNext && /\p{L}/u.test(character)) {
      result += character.toLocaleUpperCase();
      capitalizeNext = false;
      continue;
    }

    result += character;

    if (/[.!?]/u.test(character)) {
      capitalizeNext = true;
    }
  }

  return result;
}

function toCapitalizedCase(value: string): string {
  return value.replace(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu, (word) => {
    const characters = Array.from(word);
    if (!characters.length) return word;
    return (
      characters[0].toLocaleUpperCase() +
      characters.slice(1).join("").toLocaleLowerCase()
    );
  });
}

function toAlternatingCase(value: string): string {
  let letterIndex = 0;

  return Array.from(value)
    .map((character) => {
      if (!/\p{L}/u.test(character)) return character;

      const converted =
        letterIndex % 2 === 0
          ? character.toLocaleLowerCase()
          : character.toLocaleUpperCase();

      letterIndex += 1;
      return converted;
    })
    .join("");
}

function toInverseCase(value: string): string {
  return Array.from(value)
    .map((character) => {
      const upper = character.toLocaleUpperCase();
      const lower = character.toLocaleLowerCase();

      if (upper === lower) return character;
      return character === upper ? lower : upper;
    })
    .join("");
}

function convertText(value: string, caseType: CaseType): string {
  switch (caseType) {
    case "uppercase":
      return value.toLocaleUpperCase();
    case "lowercase":
      return value.toLocaleLowerCase();
    case "title":
      return toTitleCase(value);
    case "sentence":
      return toSentenceCase(value);
    case "capitalized":
      return toCapitalizedCase(value);
    case "alternating":
      return toAlternatingCase(value);
    case "inverse":
      return toInverseCase(value);
    default:
      return value;
  }
}

export default function CaseConverterWorkspace() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [inputText, setInputText] = useState("");
  const [outputText, setOutputText] = useState("");
  const [activeCase, setActiveCase] = useState<CaseType>("uppercase");
  const [fileName, setFileName] = useState("");
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const inputCharacters = Array.from(inputText).length;
  const outputCharacters = Array.from(outputText).length;

  const wordCount = inputText.trim()
    ? inputText.trim().split(/\s+/u).length
    : 0;

  const handleInputChange = (value: string) => {
    setInputText(value);
    setOutputText("");
    setSuccess("");
    setError("");
  };

  const handleConvert = (caseType: CaseType) => {
    if (!inputText.trim()) {
      setError("Please enter or upload some text first.");
      setSuccess("");
      return;
    }

    setActiveCase(caseType);
    setOutputText(convertText(inputText, caseType));
    setError("");
    setSuccess(
      `${CASE_OPTIONS.find((item) => item.value === caseType)?.label} applied.`
    );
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
      setOutputText("");
      setFileName(file.name);
      setSuccess("Text file loaded successfully.");
    } catch {
      setError("Unable to read this file. Please try another file.");
    }

    event.target.value = "";
  };

  const resetWorkspace = () => {
    setInputText("");
    setOutputText("");
    setActiveCase("uppercase");
    setFileName("");
    setSuccess("");
    setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const copyOutput = async () => {
    if (!outputText) {
      setError("Please convert your text before copying.");
      return;
    }

    try {
      await navigator.clipboard.writeText(outputText);
      setError("");
      setSuccess("Converted text copied to clipboard.");
    } catch {
      setError("Clipboard access failed. Please copy manually.");
    }
  };

  const downloadOutput = () => {
    if (!outputText) {
      setError("Please convert your text before downloading.");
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
        : "converted-text";

      anchor.href = url;
      anchor.download = `${safeName}.txt`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      setError("");
      setSuccess("Converted TXT file downloaded.");
    } catch {
      setError("Unable to download the converted text.");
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
        {/* LEFT BOX: Input & Output Text Editors */}
        <section className="flex min-h-[440px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-8 lg:h-full xl:col-span-9">
          {/* Header */}
          <div className="mb-3 flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                {fileName || "Your Text"}
              </h2>
              <p className="text-xs text-slate-500">
                Enter, paste or upload TXT, MD, or CSV (max 5 MB)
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
                onClick={resetWorkspace}
                disabled={!inputText && !outputText}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
              >
                <Trash2 size={14} />
                Clear
              </button>
            </div>
          </div>

          {/* Stacked Original & Converted Textareas */}
          <div className="grid flex-1 grid-cols-1 gap-3 overflow-hidden md:grid-cols-2">
            {/* ORIGINAL TEXT */}
            <div className="flex min-h-[180px] flex-col">
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-[11px] font-bold text-slate-700">
                  Original Text
                </label>
                <span className="text-[10px] text-slate-400">
                  {inputCharacters.toLocaleString()} chars ·{" "}
                  {wordCount.toLocaleString()} words
                </span>
              </div>

              <textarea
                value={inputText}
                onChange={(event) => handleInputChange(event.target.value)}
                placeholder="Type or paste your text here..."
                spellCheck
                className="w-full flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 text-sm leading-6 text-slate-700 outline-none transition-colors placeholder:text-slate-400 focus:border-teal-400 focus:bg-white focus:ring-2 focus:ring-teal-50"
              />
            </div>

            {/* CONVERTED TEXT */}
            <div className="flex min-h-[180px] flex-col">
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-[11px] font-bold text-slate-700">
                  Converted Text
                </label>
                <span className="text-[10px] text-teal-600">
                  {outputCharacters.toLocaleString()} chars
                </span>
              </div>

              <textarea
                value={outputText}
                readOnly
                placeholder="Your converted text will appear here..."
                className="w-full flex-1 resize-none rounded-xl border border-teal-200 bg-teal-50/30 p-3.5 text-sm leading-6 text-slate-700 outline-none placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Bottom Toolbar */}
          <div className="mt-3 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck size={14} className="text-teal-600" />
              <span>Converted locally in your browser.</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={copyOutput}
                disabled={!outputText}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 disabled:opacity-40"
              >
                <Copy size={13} />
                Copy
              </button>

              <button
                type="button"
                onClick={downloadOutput}
                disabled={!outputText}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600 disabled:opacity-40"
              >
                <Download size={13} />
                Download TXT
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT BOX: Zero-Scroll Compact Case Options */}
        <aside className="flex flex-col justify-between overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <Type size={17} className="text-teal-600" />
                Case Converter
              </h1>
              <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700">
                7 Modes
              </span>
            </div>

            {/* Compact Case Selection Buttons */}
            <div className="space-y-1.5">
              {CASE_OPTIONS.map((option) => {
                const isActive = activeCase === option.value && !!outputText;

                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleConvert(option.value)}
                    disabled={!inputText.trim()}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                      isActive
                        ? "border-teal-300 bg-teal-50"
                        : "border-slate-200 bg-white hover:border-teal-300 hover:bg-teal-50/40"
                    }`}
                  >
                    <span className="min-w-0">
                      <span
                        className={`block text-xs font-bold leading-tight ${
                          isActive ? "text-teal-700" : "text-slate-700"
                        }`}
                      >
                        {option.label}
                      </span>
                      <span className="block truncate text-[10px] text-slate-400">
                        {option.example}
                      </span>
                    </span>

                    {isActive && (
                      <CheckCircle2
                        size={15}
                        className="shrink-0 text-teal-600"
                      />
                    )}
                  </button>
                );
              })}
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

          <div className="mt-2.5 space-y-1.5">
            <button
              type="button"
              onClick={() => {
                setOutputText("");
                setActiveCase("uppercase");
                setSuccess("");
                setError("");
              }}
              disabled={!outputText}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 disabled:opacity-40"
            >
              <RotateCcw size={13} />
              Reset Conversion
            </button>

            <p className="text-center text-[10px] text-slate-400">
              Original text stays unchanged · Local processing
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
