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
} from "lucide-react";

import type { Paragraph } from "docx";

type PageSize = "a4" | "letter";
type Orientation = "portrait" | "landscape";

const MAX_FILE_SIZE = 15 * 1024 * 1024;
const PREVIEW_LENGTH = 12000;

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function cleanFileName(name: string): string {
  return name.replace(/\.txt$/i, "").replace(/[\\/:*?"<>|]/g, "-");
}

export default function TXTToWordWorkspace() {
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [textContent, setTextContent] = useState("");

  const [pageSize, setPageSize] = useState<PageSize>("a4");
  const [orientation, setOrientation] = useState<Orientation>("portrait");
  const [fontSize, setFontSize] = useState("11");
  const [includeTitle, setIncludeTitle] = useState(true);
  const [preserveBlankLines, setPreserveBlankLines] = useState(true);

  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isConverting, setIsConverting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const wordCount = useMemo(() => {
    const trimmed = textContent.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [textContent]);

  const characterCount = textContent.length;

  const lines = useMemo(
    () => (textContent ? textContent.split(/\r\n|\r|\n/) : []),
    [textContent]
  );

  const loadTXTFile = async (selectedFile: File) => {
    setError("");
    setSuccess("");
    setTextContent("");

    if (!selectedFile.name.toLowerCase().endsWith(".txt")) {
      setError("Please select a valid TXT file.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("File size must be less than 15 MB.");
      return;
    }

    setFile(selectedFile);
    setIsLoading(true);

    try {
      const content = await selectedFile.text();
      const cleanContent = content.replace(/^\uFEFF/, "");

      if (!cleanContent.trim()) {
        throw new Error("This TXT file is empty.");
      }

      setTextContent(cleanContent);
    } catch (err) {
      console.error("TXT file reading error:", err);
      setFile(null);
      setTextContent("");
      setError(
        err instanceof Error ? err.message : "Unable to read this TXT file."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      await loadTXTFile(selectedFile);
    }
    event.target.value = "";
  };

  const handleDrop = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    if (isLoading || isConverting) return;

    const selectedFile = event.dataTransfer.files?.[0];
    if (selectedFile) {
      await loadTXTFile(selectedFile);
    }
  };

  const resetWorkspace = () => {
    setFile(null);
    setTextContent("");
    setError("");
    setSuccess("");
    setPageSize("a4");
    setOrientation("portrait");
    setFontSize("11");
    setIncludeTitle(true);
    setPreserveBlankLines(true);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const convertToWord = async () => {
        if (!file || !textContent.trim()) {
      setError("Please upload a TXT file first.");
      return;
    }

    setError("");
    setSuccess("");
    setIsConverting(true);

    try {
        const { Document, Packer, Paragraph: ParagraphConstructor, TextRun } = await import("docx");
      const processedLines = preserveBlankLines
        ? textContent.split(/\r\n|\r|\n/)
        : textContent
            .split(/\r\n|\r|\n/)
            .filter((line) => line.trim() !== "");

      const fontSizeValue = Number(fontSize);
      const children: Paragraph[] = [];

      if (includeTitle) {
        children.push(
          new ParagraphConstructor({
            children: [
              new TextRun({
                text: file.name.replace(/\.txt$/i, ""),
                bold: true,
                font: "Arial",
                size: (fontSizeValue + 4) * 2,
                color: "334155",
              }),
            ],
            spacing: { after: 300 },
          })
        );
      }

      processedLines.forEach((line) => {
        children.push(
          new ParagraphConstructor({
            children: [
              new TextRun({
                text: line || " ",
                font: "Arial",
                size: fontSizeValue * 2,
                color: "334155",
              }),
            ],
            spacing: {
              after: preserveBlankLines ? 100 : 120,
              line: 300,
            },
          })
        );
      });

      const pageDimensions = {
        a4: { width: 11906, height: 16838 },
        letter: { width: 12240, height: 15840 },
      };

      const dimensions = pageDimensions[pageSize];
      const pageWidth =
        orientation === "landscape" ? dimensions.height : dimensions.width;
      const pageHeight =
        orientation === "landscape" ? dimensions.width : dimensions.height;

      const doc = new Document({
        creator: "UTLIVO",
        title: cleanFileName(file.name),
        description: "TXT to Word conversion",
        sections: [
          {
            properties: {
              page: {
                size: { width: pageWidth, height: pageHeight },
                margin: { top: 1000, right: 1000, bottom: 1000, left: 1000 },
              },
            },
            children,
          },
        ],
      });

      const blob = await Packer.toBlob(doc);
      const downloadUrl = URL.createObjectURL(blob);

      const anchor = window.document.createElement("a");
      anchor.href = downloadUrl;
      anchor.download = `${cleanFileName(file.name)}.docx`;

      window.document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1500);

      setSuccess("Word document downloaded successfully.");
    } catch (err) {
      console.error("TXT to Word conversion error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to convert this TXT file into Word."
      );
    } finally {
      setIsConverting(false);
    }
  };

  const previewText =
    textContent.length > PREVIEW_LENGTH
      ? textContent.slice(0, PREVIEW_LENGTH)
      : textContent;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <input
        ref={inputRef}
        type="file"
        accept=".txt,text/plain"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Fixed height 2-box grid so page never stretches or scrolls */}
      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-11rem)] lg:grid-cols-12">
        {/* LEFT BOX: Upload Area & Scrollable Plain Text Preview */}
        <div
          onDragOver={(event) => {
            event.preventDefault();
            if (!isLoading && !isConverting) {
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
                {file ? file.name : "Upload TXT File"}
              </h2>
              <p className="text-xs text-slate-500">
                {file
                  ? `${formatFileSize(file.size)} · ${wordCount.toLocaleString()} words`
                  : "TXT format only · Maximum size 15 MB"}
              </p>
            </div>

            {file && (
              <button
                type="button"
                onClick={resetWorkspace}
                disabled={isLoading || isConverting}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
              >
                <Trash2 size={14} />
                Remove
              </button>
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
                Click to upload or drag & drop TXT
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Convert plain text files into editable Word (.docx) documents
              </p>

              <button
                type="button"
                className="mt-5 rounded-xl bg-slate-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600"
              >
                Choose TXT File
              </button>
            </div>
          )}

          {/* Loading Spinner */}
          {isLoading && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 size={24} className="animate-spin text-teal-600" />
              <p>Reading text file...</p>
            </div>
          )}

          {/* Scrollable Text Preview */}
          {file && !isLoading && (
            <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-slate-50/70 px-3 py-2">
                <span className="text-xs font-semibold text-slate-700">
                  Original Text Preview
                </span>
                <FileText size={15} className="text-teal-600" />
              </div>

              <div className="flex-1 overflow-auto p-4">
                <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-6 text-slate-700 sm:text-sm sm:leading-7">
                  {previewText}
                </pre>

                {textContent.length > PREVIEW_LENGTH && (
                  <p className="mt-4 border-t border-slate-200 pt-3 text-center text-[11px] text-slate-400">
                    Preview limited to {PREVIEW_LENGTH.toLocaleString()}{" "}
                    characters. The complete text will be converted.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Privacy Footer */}
          <div className="mt-3 flex shrink-0 items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <ShieldCheck size={14} className="text-teal-600" />
            Your TXT file is processed locally in your browser.
          </div>
        </div>

        {/* RIGHT BOX: Zero-Scroll Compact Settings & Action Button */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div className="space-y-3">
            <h1 className="border-b border-slate-100 pb-2.5 text-base font-bold text-slate-800">
              TXT to Word
            </h1>

            {/* Page Size & Orientation */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <p className="mb-1 text-[11px] font-semibold text-slate-700">
                  Page Size
                </p>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => setPageSize("a4")}
                    disabled={isConverting}
                    className={`rounded-lg border py-1.5 text-[11px] font-semibold transition-colors ${
                      pageSize === "a4"
                        ? "border-teal-500 bg-teal-50 text-teal-800"
                        : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                    }`}
                  >
                    A4
                  </button>
                  <button
                    type="button"
                    onClick={() => setPageSize("letter")}
                    disabled={isConverting}
                    className={`rounded-lg border py-1.5 text-[11px] font-semibold transition-colors ${
                      pageSize === "letter"
                        ? "border-teal-500 bg-teal-50 text-teal-800"
                        : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                    }`}
                  >
                    Letter
                  </button>
                </div>
              </div>

              <div>
                <p className="mb-1 text-[11px] font-semibold text-slate-700">
                  Font Size
                </p>
                <select
                  value={fontSize}
                  onChange={(event) => setFontSize(event.target.value)}
                  disabled={isConverting}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-700 outline-none focus:border-teal-500"
                >
                  <option value="10">10 pt</option>
                  <option value="11">11 pt</option>
                  <option value="12">12 pt</option>
                  <option value="14">14 pt</option>
                  <option value="16">16 pt</option>
                </select>
              </div>
            </div>

            {/* Orientation */}
            <div>
              <p className="mb-1 text-[11px] font-semibold text-slate-700">
                Orientation
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setOrientation("portrait")}
                  disabled={isConverting}
                  className={`rounded-lg border py-1.5 text-xs font-semibold transition-colors ${
                    orientation === "portrait"
                      ? "border-teal-500 bg-teal-50 text-teal-800"
                      : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                  }`}
                >
                  Portrait
                </button>
                <button
                  type="button"
                  onClick={() => setOrientation("landscape")}
                  disabled={isConverting}
                  className={`rounded-lg border py-1.5 text-xs font-semibold transition-colors ${
                    orientation === "landscape"
                      ? "border-teal-500 bg-teal-50 text-teal-800"
                      : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                  }`}
                >
                  Landscape
                </button>
              </div>
            </div>

            {/* Compact Checkboxes */}
            <div className="space-y-2">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
                <input
                  type="checkbox"
                  checked={includeTitle}
                  onChange={(event) => setIncludeTitle(event.target.checked)}
                  disabled={isConverting}
                  className="h-3.5 w-3.5 accent-teal-600"
                />
                <span className="text-xs font-medium text-slate-700">
                  Include filename as title
                </span>
              </label>

              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
                <input
                  type="checkbox"
                  checked={preserveBlankLines}
                  onChange={(event) =>
                    setPreserveBlankLines(event.target.checked)
                  }
                  disabled={isConverting}
                  className="h-3.5 w-3.5 accent-teal-600"
                />
                <span className="text-xs font-medium text-slate-700">
                  Preserve blank lines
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
                  {lines.length.toLocaleString()}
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
                <CheckCircle2 size={14} className="shrink-0" />
                {success}
              </p>
            )}
          </div>

          {/* Bottom Actions */}
          <div className="mt-3 space-y-2">
            <button
              type="button"
              onClick={convertToWord}
              disabled={
                !file || !textContent.trim() || isLoading || isConverting
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {isConverting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Converting...
                </>
              ) : (
                <>
                  <Download size={16} />
                  Convert to Word
                </>
              )}
            </button>

            {file && (
              <button
                type="button"
                onClick={resetWorkspace}
                disabled={isConverting || isLoading}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:text-teal-600 disabled:opacity-50"
              >
                Convert Another TXT File
              </button>
            )}

            <p className="text-center text-[10px] leading-tight text-slate-400">
              .txt only · Max 15 MB · Output .docx
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
