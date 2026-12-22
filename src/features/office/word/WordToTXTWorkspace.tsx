"use client";

import { useMemo, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import {
  FileText,
  UploadCloud,
  Download,
  ShieldCheck,
  Trash2,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Copy,
} from "lucide-react";

const MAX_FILE_SIZE = 25 * 1024 * 1024;
const PREVIEW_LENGTH = 12000;

interface MammothBrowser {
  extractRawText: (input: {
    arrayBuffer: ArrayBuffer;
  }) => Promise<{
    value: string;
    messages: Array<{
      type: string;
      message: string;
    }>;
  }>;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function cleanFileName(name: string): string {
  return name.replace(/\.docx$/i, "").replace(/[\\/:*?"<>|]/g, "-");
}

export default function WordToTXTWorkspace() {
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [extractedText, setExtractedText] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  const [preserveParagraphSpacing, setPreserveParagraphSpacing] =
    useState(true);
  const [removeExtraBlankLines, setRemoveExtraBlankLines] = useState(false);

  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [progressText, setProgressText] = useState("");

  const finalText = useMemo(() => {
    let text = extractedText.replace(/\r\n/g, "\n");

    if (!preserveParagraphSpacing) {
      text = text.replace(/\n{2,}/g, "\n");
    }

    if (removeExtraBlankLines) {
      text = text.replace(/[ \t]+$/gm, "");
      text = text.replace(/\n{3,}/g, "\n\n");
    }

    return text;
  }, [extractedText, preserveParagraphSpacing, removeExtraBlankLines]);

  const wordCount = useMemo(() => {
    const trimmed = finalText.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [finalText]);

  const characterCount = finalText.length;
  const lineCount = finalText ? finalText.split("\n").length : 0;

  const loadDocument = async (selectedFile: File) => {
    setError("");
    setSuccess("");
    setExtractedText("");
    setWarnings([]);

    if (!selectedFile.name.toLowerCase().endsWith(".docx")) {
      setError("Please select a valid DOCX Word document.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("File size must be less than 25 MB.");
      return;
    }

    setFile(selectedFile);
    setIsLoading(true);
    setProgressText("Reading Word document...");

    try {
      const arrayBuffer = await selectedFile.arrayBuffer();
      setProgressText("Extracting document text...");

      // Fixed: Single-line import so @ts-expect-error covers the module specifier.
      // @ts-expect-error - Browser subpath may not have separate declarations.
      const mammothModule = await import("mammoth/mammoth.browser");

      const mammoth = (
        mammothModule.default ?? mammothModule
      ) as MammothBrowser;

      const result = await mammoth.extractRawText({ arrayBuffer });
      const extracted = result.value ?? "";

      if (!extracted.trim()) {
        throw new Error(
          "No readable text was found in this Word document."
        );
      }

      setExtractedText(extracted);

      const warningMessages = result.messages
        .filter((message) => message.type === "warning")
        .map((message) => message.message);

      setWarnings(warningMessages);
      setProgressText("Text extraction completed.");
    } catch (err) {
      console.error("Word to TXT extraction error:", err);
      setFile(null);
      setExtractedText("");
      setError(
        err instanceof Error
          ? err.message
          : "Unable to extract text from this document."
      );
      setProgressText("");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      await loadDocument(selectedFile);
    }
    event.target.value = "";
  };

  const handleDrop = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    if (isLoading || isDownloading) return;

    const selectedFile = event.dataTransfer.files?.[0];
    if (selectedFile) {
      await loadDocument(selectedFile);
    }
  };

  const resetWorkspace = () => {
    setFile(null);
    setExtractedText("");
    setWarnings([]);
    setError("");
    setSuccess("");
    setProgressText("");
    setPreserveParagraphSpacing(true);
    setRemoveExtraBlankLines(false);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const downloadTXT = () => {
    if (!file || !finalText.trim()) {
      setError("Please upload a Word document first.");
      return;
    }

    setError("");
    setSuccess("");
    setIsDownloading(true);

    try {
      const blob = new Blob(["\uFEFF", finalText], {
        type: "text/plain;charset=utf-8",
      });

      const downloadUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = downloadUrl;
      anchor.download = `${cleanFileName(file.name)}.txt`;

      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1500);

      setSuccess("TXT file downloaded successfully.");
    } catch (err) {
      console.error("TXT download error:", err);
      setError("Unable to generate the TXT file.");
    } finally {
      setIsDownloading(false);
    }
  };

  const copyText = async () => {
    if (!finalText.trim()) return;

    try {
      await navigator.clipboard.writeText(finalText);
      setSuccess("Extracted text copied to clipboard.");
    } catch {
      setError("Clipboard access failed. Select and copy manually.");
    }
  };

  const previewText =
    finalText.length > PREVIEW_LENGTH
      ? finalText.slice(0, PREVIEW_LENGTH)
      : finalText;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <input
        ref={inputRef}
        type="file"
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Fixed height 2-box grid so page never stretches or scrolls */}
      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-11rem)] lg:grid-cols-12">
        {/* LEFT BOX: Upload Area & Scrollable Plain Text Preview */}
        <div
          onDragOver={(event) => {
            event.preventDefault();
            if (!isLoading && !isDownloading) {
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
          <div className="mb-3 flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                {file ? file.name : "Upload Word Document"}
              </h2>
              <p className="text-xs text-slate-500">
                {file
                  ? `${formatFileSize(file.size)} · ${wordCount.toLocaleString()} words`
                  : "DOCX format only · Maximum size 25 MB"}
              </p>
            </div>

            {file && (
              <div className="flex shrink-0 items-center gap-2">
                {extractedText && (
                  <button
                    type="button"
                    onClick={copyText}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
                  >
                    <Copy size={14} />
                    Copy
                  </button>
                )}
                <button
                  type="button"
                  onClick={resetWorkspace}
                  disabled={isLoading || isDownloading}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                >
                  <Trash2 size={14} />
                  Remove
                </button>
              </div>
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
                Click to upload or drag & drop DOCX
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Extract plain text from Word documents and save as .txt
              </p>

              <button
                type="button"
                className="mt-5 rounded-xl bg-slate-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600"
              >
                Choose DOCX File
              </button>
            </div>
          )}

          {/* Loading Spinner */}
          {isLoading && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 size={24} className="animate-spin text-teal-600" />
              <p>{progressText || "Extracting text..."}</p>
            </div>
          )}

          {/* Scrollable Plain Text Preview */}
          {file && !isLoading && extractedText && (
            <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-slate-50/70 px-3 py-2">
                <span className="text-xs font-semibold text-slate-700">
                  Extracted Plain Text
                </span>
                <FileText size={15} className="text-teal-600" />
              </div>

              <div className="flex-1 overflow-auto p-4">
                <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-6 text-slate-700 sm:text-sm sm:leading-7">
                  {previewText}
                </pre>

                {finalText.length > PREVIEW_LENGTH && (
                  <p className="mt-4 border-t border-slate-200 pt-3 text-center text-[11px] text-slate-400">
                    Preview limited to {PREVIEW_LENGTH.toLocaleString()}{" "}
                    characters. The complete text will be downloaded.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Privacy Footer */}
          <div className="mt-3 flex shrink-0 items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <ShieldCheck size={14} className="text-teal-600" />
            Your Word document is processed locally in your browser.
          </div>
        </div>

        {/* RIGHT BOX: Zero-Scroll Compact Settings & Action Button */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div className="space-y-3">
            <h1 className="border-b border-slate-100 pb-2.5 text-base font-bold text-slate-800">
              Word to TXT
            </h1>

            {/* Compact Checkboxes */}
            <div className="space-y-2">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
                <input
                  type="checkbox"
                  checked={preserveParagraphSpacing}
                  onChange={(event) =>
                    setPreserveParagraphSpacing(event.target.checked)
                  }
                  disabled={isDownloading}
                  className="h-3.5 w-3.5 accent-teal-600"
                />
                <span className="text-xs font-medium text-slate-700">
                  Preserve paragraph spacing
                </span>
              </label>

              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
                <input
                  type="checkbox"
                  checked={removeExtraBlankLines}
                  onChange={(event) =>
                    setRemoveExtraBlankLines(event.target.checked)
                  }
                  disabled={isDownloading}
                  className="h-3.5 w-3.5 accent-teal-600"
                />
                <span className="text-xs font-medium text-slate-700">
                  Clean extra blank lines
                </span>
              </label>
            </div>

            {/* Compact 3-Column Stats */}
            <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 py-2 text-center">
              <div>
                <p className="text-[10px] text-slate-500">Words</p>
                <p className="text-xs font-bold text-slate-800">
                  {wordCount.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Chars</p>
                <p className="text-xs font-bold text-slate-800">
                  {characterCount.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Lines</p>
                <p className="text-xs font-bold text-slate-800">
                  {lineCount.toLocaleString()}
                </p>
              </div>
            </div>

            {/* Warnings */}
            {warnings.length > 0 && (
              <p className="flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-800">
                <AlertTriangle size={13} className="mt-0.5 shrink-0" />
                <span>
                  {warnings.length} warning(s) reported while reading document.
                </span>
              </p>
            )}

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
                <CheckCircle2 size={14} className="shrink-0" />
                {success}
              </p>
            )}
          </div>

          {/* Bottom Actions */}
          <div className="mt-3 space-y-2">
            <button
              type="button"
              onClick={downloadTXT}
              disabled={
                !file || !finalText.trim() || isLoading || isDownloading
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {isDownloading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Preparing...
                </>
              ) : (
                <>
                  <Download size={16} />
                  Download TXT
                </>
              )}
            </button>

            {file && (
              <button
                type="button"
                onClick={resetWorkspace}
                disabled={isDownloading || isLoading}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:text-teal-600 disabled:opacity-50"
              >
                Convert Another Word File
              </button>
            )}

            <p className="text-center text-[10px] leading-tight text-slate-400">
              .docx only · Max 25 MB · Plain text only
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
