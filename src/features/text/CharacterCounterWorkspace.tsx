"use client";

import { useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  Type,
  UploadCloud,
  Copy,
  Download,
  Trash2,
  ShieldCheck,
  CheckCircle2,
  LetterText,
} from "lucide-react";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const DEFAULT_LIMIT = 280;

interface CharacterStats {
  characters: number;
  charactersWithoutSpaces: number;
  letters: number;
  uppercase: number;
  lowercase: number;
  numbers: number;
  whitespace: number;
  punctuation: number;
  symbols: number;
  words: number;
  sentences: number;
  paragraphs: number;
  lines: number;
}

function countMatches(value: string, pattern: RegExp): number {
  return Array.from(value.matchAll(pattern)).length;
}

function calculateStats(value: string): CharacterStats {
  const characters = Array.from(value).length;
  const whitespace = countMatches(value, /\s/gu);
  const letters = countMatches(value, /\p{L}/gu);
  const uppercase = countMatches(value, /\p{Lu}/gu);
  const lowercase = countMatches(value, /\p{Ll}/gu);
  const numbers = countMatches(value, /\p{N}/gu);
  const punctuation = countMatches(value, /\p{P}/gu);
  const symbols = countMatches(value, /\p{S}/gu);

  const trimmed = value.trim();

  const words = trimmed
    ? (trimmed.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu) ?? []).length
    : 0;

  const sentences = trimmed
    ? countMatches(trimmed, /[.!?]+(?=\s|$|["'”’)\]])/gu)
    : 0;

  const paragraphs = trimmed
    ? trimmed.split(/\n\s*\n/).filter((item) => item.trim()).length
    : 0;

  const lines = trimmed ? value.split(/\r\n|\r|\n/).length : 0;

  return {
    characters,
    charactersWithoutSpaces: characters - whitespace,
    letters,
    uppercase,
    lowercase,
    numbers,
    whitespace,
    punctuation,
    symbols,
    words,
    sentences,
    paragraphs,
    lines,
  };
}

function formatNumber(value: number): string {
  return value.toLocaleString();
}

export default function CharacterCounterWorkspace() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [text, setText] = useState("");
  const [characterLimit, setCharacterLimit] = useState(DEFAULT_LIMIT);
  const [fileName, setFileName] = useState("");
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const stats = useMemo(() => calculateStats(text), [text]);
  const remaining = characterLimit - stats.characters;
  const progress = Math.min(
    (stats.characters / Math.max(characterLimit, 1)) * 100,
    100
  );
  const isOverLimit = remaining < 0;

  const updateText = (value: string) => {
    setText(value);
    setSuccess("");
    setError("");
  };

  const handleFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError("");
    setSuccess("");

    if (!/\.(txt|md|csv)$/i.test(file.name)) {
      setError("Please select a TXT, MD or CSV file.");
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
      setText(content);
      setFileName(file.name);
      setSuccess("Text file loaded successfully.");
    } catch {
      setError("Unable to read this file. Please try again.");
    }

    event.target.value = "";
  };

  const clearText = () => {
    setText("");
    setFileName("");
    setError("");
    setSuccess("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const copyText = async () => {
    if (!text) {
      setError("Please enter some text first.");
      return;
    }

    try {
      await navigator.clipboard.writeText(text);
      setError("");
      setSuccess("Text copied to clipboard.");
    } catch {
      setError("Clipboard access failed. Please copy manually.");
    }
  };

  const downloadText = () => {
    if (!text) {
      setError("Please enter some text before downloading.");
      return;
    }

    try {
      const blob = new Blob(["\uFEFF", text], {
        type: "text/plain;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      const safeName = fileName
        ? fileName.replace(/\.[^.]+$/, "").replace(/[\\/:*?"<>|]/g, "-")
        : "character-counter-text";

      anchor.href = url;
      anchor.download = `${safeName}.txt`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      setError("");
      setSuccess("TXT file downloaded successfully.");
    } catch {
      setError("Unable to create the TXT file.");
    }
  };

  const setLimit = (value: number) => {
    if (!Number.isFinite(value)) return;
    setCharacterLimit(Math.min(Math.max(Math.floor(value), 1), 100000));
  };

  const statCards = [
    { label: "Letters", value: stats.letters },
    { label: "Numbers", value: stats.numbers },
    { label: "Spaces", value: stats.whitespace },
    { label: "Punct.", value: stats.punctuation },
    { label: "Upper", value: stats.uppercase },
    { label: "Lower", value: stats.lowercase },
    { label: "Words", value: stats.words },
    { label: "Sentences", value: stats.sentences },
  ];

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
        {/* LEFT BOX: Full-Height Text Editor */}
        <section className="flex min-h-[420px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-8 lg:h-full xl:col-span-9">
          {/* Header */}
          <div className="mb-3 flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                {fileName || "Your Text"}
              </h2>
              <p className="text-xs text-slate-500">
                Type, paste or upload TXT, MD, or CSV (max 5 MB)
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
                onClick={clearText}
                disabled={!text}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Trash2 size={14} />
                Clear
              </button>
            </div>
          </div>

          {/* Textarea */}
          <textarea
            value={text}
            onChange={(event) => updateText(event.target.value)}
            placeholder="Start typing or paste your text here...

Your character count and text statistics will update automatically."
            spellCheck
            className="min-h-[260px] w-full flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50/50 p-4 text-sm leading-7 text-slate-700 outline-none transition-colors placeholder:text-slate-400 focus:border-teal-400 focus:bg-white focus:ring-2 focus:ring-teal-50"
          />

          {/* Bottom Toolbar */}
          <div className="mt-3 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck size={14} className="text-teal-600" />
              <span>Analyzed locally in your browser.</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={copyText}
                disabled={!text}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 disabled:opacity-40"
              >
                <Copy size={13} />
                Copy
              </button>

              <button
                type="button"
                onClick={downloadText}
                disabled={!text}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600 disabled:opacity-40"
              >
                <Download size={13} />
                Download TXT
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT BOX: Zero-Scroll Compact Character Statistics */}
        <aside className="flex flex-col justify-between overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div className="space-y-2.5">
            {/* Title */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <Type size={17} className="text-teal-600" />
                Character Counter
              </h1>
              <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700">
                Live
              </span>
            </div>

            {/* Total Characters + Without Spaces */}
            <div className="flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50/60 px-3.5 py-2.5">
              <div>
                <p className="text-[11px] font-semibold text-teal-700">
                  Total Characters
                </p>
                <p className="text-[10px] text-slate-500">
                  {formatNumber(stats.charactersWithoutSpaces)} no spaces
                </p>
              </div>
              <p className="text-3xl font-extrabold tracking-tight text-slate-800">
                {formatNumber(stats.characters)}
              </p>
            </div>

            {/* Character Limit Bar */}
            <div className="rounded-xl border border-slate-200 px-3 py-2">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-700">
                  Limit
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min="1"
                    max="100000"
                    value={characterLimit}
                    onChange={(event) => {
                      const value = Number(event.target.value);
                      if (event.target.value !== "") setLimit(value);
                    }}
                    className="w-16 rounded-md border border-slate-200 px-1.5 py-0.5 text-right text-[11px] font-semibold text-slate-700 outline-none focus:border-teal-500"
                  />
                  <span
                    className={`text-[11px] font-bold ${
                      isOverLimit ? "text-rose-600" : "text-teal-700"
                    }`}
                  >
                    {isOverLimit
                      ? `${formatNumber(Math.abs(remaining))} over`
                      : `${formatNumber(remaining)} left`}
                  </span>
                </div>
              </div>

              <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all ${
                    isOverLimit ? "bg-rose-500" : "bg-teal-600"
                  }`}
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="mt-2 flex flex-wrap gap-1">
                {[160, 280, 500, 1000].map((limit) => (
                  <button
                    key={limit}
                    type="button"
                    onClick={() => setLimit(limit)}
                    className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                      characterLimit === limit
                        ? "border-teal-300 bg-teal-50 text-teal-700"
                        : "border-slate-200 bg-white text-slate-500 hover:border-teal-300"
                    }`}
                  >
                    {limit}
                  </button>
                ))}
              </div>
            </div>

            {/* Compact Breakdown Grid */}
            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                <LetterText size={13} className="text-teal-600" />
                Breakdown
              </p>

              <div className="grid grid-cols-4 gap-1.5 text-center">
                {statCards.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-1 py-1.5"
                  >
                    <p className="truncate text-[9px] text-slate-500">
                      {item.label}
                    </p>
                    <p className="text-xs font-bold text-slate-800">
                      {formatNumber(item.value)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Compact 3-Column Extra Details */}
            <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 py-1.5 text-center">
              <div>
                <p className="text-[10px] text-slate-500">Paragraphs</p>
                <p className="text-xs font-bold text-slate-800">
                  {formatNumber(stats.paragraphs)}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Lines</p>
                <p className="text-xs font-bold text-slate-800">
                  {formatNumber(stats.lines)}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Symbols</p>
                <p className="text-xs font-bold text-slate-800">
                  {formatNumber(stats.symbols)}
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

          <p className="mt-2 text-center text-[10px] text-slate-400">
            Unicode code point count · Local processing
          </p>
        </aside>
      </div>
    </div>
  );
}
