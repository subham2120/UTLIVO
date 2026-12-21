"use client";

import { useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  Type,
  Copy,
  Download,
  Trash2,
  ShieldCheck,
  CheckCircle2,
  UploadCloud,
  Clock3,
  BookOpen,
} from "lucide-react";

const WORD_TARGET_DEFAULT = 500;

const STOP_WORDS = new Set([
  "the", "and", "for", "are", "but", "not", "you", "your",
  "this", "that", "with", "from", "have", "has", "was", "were",
  "will", "would", "can", "could", "should", "into", "about",
  "there", "their", "they", "them", "then", "than", "when",
  "what", "where", "which", "while", "who", "how", "why",
  "all", "any", "our", "out", "its", "it's", "his", "her",
  "she", "him", "been", "being", "also", "just", "more",
  "some", "such", "only", "very", "like", "get", "got",
  "use", "used", "using", "each", "other", "over", "under",
  "after", "before", "because", "between", "through", "these",
  "those", "is", "am", "an", "a", "of", "to", "in", "on",
  "at", "by", "as", "it", "or", "if", "i", "we", "he",
  "do", "does", "did", "be", "up", "down",
]);

interface TextStats {
  words: string[];
  wordCount: number;
  characters: number;
  charactersWithoutSpaces: number;
  sentences: number;
  paragraphs: number;
  lines: number;
  uniqueWords: number;
  averageWordLength: number;
  longestWord: string;
  readingTime: number;
  speakingTime: number;
  topWords: { word: string; count: number }[];
}

function calculateStats(value: string): TextStats {
  const trimmed = value.trim();

  const words = trimmed
    ? trimmed.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu) ?? []
    : [];

  const characters = Array.from(value).length;
  const charactersWithoutSpaces = Array.from(value.replace(/\s/g, "")).length;

  const sentences = trimmed
    ? (trimmed.match(/[.!?]+(?=\s|$|["'”’)\]])/g) ?? []).length
    : 0;

  const paragraphs = trimmed
    ? trimmed.split(/\n\s*\n/).filter((item) => item.trim()).length
    : 0;

  const lines = trimmed ? value.split(/\r\n|\r|\n/).length : 0;

  const frequency = new Map<string, number>();

  words.forEach((word) => {
    const normalized = word.toLocaleLowerCase();
    if (normalized.length < 3 || STOP_WORDS.has(normalized)) return;
    frequency.set(normalized, (frequency.get(normalized) ?? 0) + 1);
  });

  const topWords = Array.from(frequency.entries())
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const uniqueWords = new Set(words.map((word) => word.toLocaleLowerCase()))
    .size;

  const totalWordLength = words.reduce(
    (total, word) => total + Array.from(word).length,
    0
  );

  const longestWord = words.reduce(
    (longest, word) =>
      Array.from(word).length > Array.from(longest).length ? word : longest,
    ""
  );

  return {
    words,
    wordCount: words.length,
    characters,
    charactersWithoutSpaces,
    sentences,
    paragraphs,
    lines,
    uniqueWords,
    averageWordLength: words.length ? totalWordLength / words.length : 0,
    longestWord,
    readingTime: words.length / 200,
    speakingTime: words.length / 130,
    topWords,
  };
}

function formatTime(minutes: number): string {
  if (minutes <= 0) return "0 min";
  if (minutes < 1) return "< 1 min";
  return `${Math.ceil(minutes)} min`;
}

export default function WordCounterWorkspace() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [text, setText] = useState("");
  const [wordGoal, setWordGoal] = useState(WORD_TARGET_DEFAULT);
  const [fileName, setFileName] = useState("");
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const stats = useMemo(() => calculateStats(text), [text]);
  const progress = Math.min(
    (stats.wordCount / Math.max(wordGoal, 1)) * 100,
    100
  );

  const handleTextChange = (value: string) => {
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
      setError("Please upload a TXT, MD or CSV file.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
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
      setError("Unable to read this file. Please try another file.");
    }

    event.target.value = "";
  };

  const clearText = () => {
    setText("");
    setFileName("");
    setSuccess("");
    setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const copyText = async () => {
    if (!text.trim()) {
      setError("Please enter some text first.");
      return;
    }
    setError("");
    setSuccess("");

    try {
      await navigator.clipboard.writeText(text);
      setSuccess("Text copied to clipboard.");
    } catch {
      setError("Clipboard access failed. Please copy the text manually.");
    }
  };

  const downloadText = () => {
    if (!text.trim()) {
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
        : "word-count-text";

      anchor.href = url;
      anchor.download = `${safeName}.txt`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      setSuccess("TXT file downloaded successfully.");
      setError("");
    } catch {
      setError("Unable to create the TXT file.");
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
            onChange={(event) => handleTextChange(event.target.value)}
            placeholder="Start typing or paste your text here...

Your word count and other statistics will update automatically."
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
                disabled={!text.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 disabled:opacity-40"
              >
                <Copy size={13} />
                Copy
              </button>

              <button
                type="button"
                onClick={downloadText}
                disabled={!text.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600 disabled:opacity-40"
              >
                <Download size={13} />
                Download TXT
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT BOX: Zero-Scroll Compact Live Statistics */}
        <aside className="flex flex-col justify-between overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div className="space-y-2.5">
            {/* Title */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <Type size={17} className="text-teal-600" />
                Word Counter
              </h1>
              <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700">
                Live
              </span>
            </div>

            {/* Primary Word Count Card */}
            <div className="flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50/60 px-3.5 py-2.5">
              <div>
                <p className="text-[11px] font-semibold text-teal-700">
                  Total Words
                </p>
                <p className="text-[10px] text-slate-500">
                  {stats.uniqueWords.toLocaleString()} unique
                </p>
              </div>
              <p className="text-3xl font-extrabold tracking-tight text-slate-800">
                {stats.wordCount.toLocaleString()}
              </p>
            </div>

            {/* Compact 3x2 Stats Grid */}
            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5">
                <p className="text-[10px] text-slate-500">Chars</p>
                <p className="text-sm font-bold text-slate-800">
                  {stats.characters.toLocaleString()}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5">
                <p className="text-[10px] text-slate-500">No Space</p>
                <p className="text-sm font-bold text-slate-800">
                  {stats.charactersWithoutSpaces.toLocaleString()}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5">
                <p className="text-[10px] text-slate-500">Sentences</p>
                <p className="text-sm font-bold text-slate-800">
                  {stats.sentences.toLocaleString()}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5">
                <p className="text-[10px] text-slate-500">Paragraphs</p>
                <p className="text-sm font-bold text-slate-800">
                  {stats.paragraphs.toLocaleString()}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5">
                <p className="text-[10px] text-slate-500">Lines</p>
                <p className="text-sm font-bold text-slate-800">
                  {stats.lines.toLocaleString()}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5">
                <p className="text-[10px] text-slate-500">Avg Len</p>
                <p className="text-sm font-bold text-slate-800">
                  {stats.averageWordLength.toFixed(1)}
                </p>
              </div>
            </div>

            {/* Reading / Speaking / Longest Word */}
            <div className="space-y-1.5 rounded-xl border border-slate-200 px-3 py-2 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-600">
                  <BookOpen size={13} className="text-teal-600" />
                  Reading Time
                </span>
                <span className="font-bold text-slate-800">
                  {formatTime(stats.readingTime)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-600">
                  <Clock3 size={13} className="text-teal-600" />
                  Speaking Time
                </span>
                <span className="font-bold text-slate-800">
                  {formatTime(stats.speakingTime)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">Longest Word</span>
                <span className="max-w-[120px] truncate font-bold text-slate-800">
                  {stats.longestWord || "—"}
                </span>
              </div>
            </div>

            {/* Word Goal */}
            <div className="rounded-xl border border-slate-200 px-3 py-2">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-700">
                  Word Goal
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min="1"
                    max="100000"
                    value={wordGoal}
                    onChange={(event) => {
                      const value = Number(event.target.value);
                      setWordGoal(
                        Number.isFinite(value) && value > 0
                          ? Math.min(Math.floor(value), 100000)
                          : 1
                      );
                    }}
                    className="w-16 rounded-md border border-slate-200 px-1.5 py-0.5 text-right text-[11px] font-semibold text-slate-700 outline-none focus:border-teal-500"
                  />
                  <span className="text-[11px] font-bold text-teal-700">
                    {Math.round(progress)}%
                  </span>
                </div>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-teal-600 transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {/* Top Words (Compact Pills) */}
            <div className="rounded-xl border border-slate-200 px-3 py-2">
              <p className="mb-1.5 text-[11px] font-semibold text-slate-700">
                Top Words
              </p>
              {stats.topWords.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {stats.topWords.map((item) => (
                    <span
                      key={item.word}
                      className="inline-flex items-center gap-1 rounded-md border border-teal-100 bg-teal-50/70 px-1.5 py-0.5 text-[10px] font-medium text-slate-700"
                    >
                      <span className="max-w-[80px] truncate">{item.word}</span>
                      <span className="font-bold text-teal-700">
                        {item.count}
                      </span>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-[10px] text-slate-400">
                  Frequent words appear here.
                </p>
              )}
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
            Est. ~200 wpm reading · ~130 wpm speaking
          </p>
        </aside>
      </div>
    </div>
  );
}
