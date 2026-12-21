"use client";

import { useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import {
  UploadCloud,
  Download,
  ShieldCheck,
  Info,
  Trash2,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { renderAsync } from "docx-preview";

type PageSize = "a4" | "letter";
type Orientation = "portrait" | "landscape";

const MAX_FILE_SIZE = 25 * 1024 * 1024;

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function WordToPDFWorkspace() {
  const inputRef = useRef<HTMLInputElement>(null);
  const styleRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [pageSize, setPageSize] = useState<PageSize>("a4");
  const [orientation, setOrientation] = useState<Orientation>("portrait");

  const [isDragging, setIsDragging] = useState(false);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [previewReady, setPreviewReady] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadDocument = async (selectedFile: File) => {
    setError("");
    setSuccess("");
    setPreviewReady(false);

    if (!selectedFile.name.toLowerCase().endsWith(".docx")) {
      setError("Please upload a valid DOCX file.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("File size must be less than 25 MB.");
      return;
    }

    if (!bodyRef.current || !styleRef.current) {
      setError("Preview area is not ready. Please try again.");
      return;
    }

    setFile(selectedFile);
    setIsPreviewLoading(true);

    bodyRef.current.innerHTML = "";
    styleRef.current.innerHTML = "";

    try {
      await renderAsync(selectedFile, bodyRef.current, styleRef.current, {
        className: "docx",
        inWrapper: false, // Extra gray wrapper & box-shadow hatane ke liye
        ignoreWidth: false,
        ignoreHeight: false,
        ignoreFonts: false,
        breakPages: true,
        ignoreLastRenderedPageBreak: true,
        useBase64URL: true,
      });

      setPreviewReady(true);
    } catch (err) {
      console.error("DOCX preview error:", err);
      setError("Unable to read this DOCX file. Please try another document.");
      setFile(null);
    } finally {
      setIsPreviewLoading(false);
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

    const selectedFile = event.dataTransfer.files?.[0];
    if (selectedFile) {
      await loadDocument(selectedFile);
    }
  };

  const resetWorkspace = () => {
    setFile(null);
    setError("");
    setSuccess("");
    setPreviewReady(false);

    if (bodyRef.current) bodyRef.current.innerHTML = "";
    if (styleRef.current) styleRef.current.innerHTML = "";
    if (inputRef.current) inputRef.current.value = "";
  };

  const convertToPDF = async () => {
    if (!file || !bodyRef.current || !previewReady) {
      setError("Please upload a valid DOCX document first.");
      return;
    }

    setError("");
    setSuccess("");
    setIsConverting(true);

    try {
      // @ts-ignore - Some html2pdf.js versions do not include TypeScript declarations.
      const html2pdfModule = await import("html2pdf.js");
      const html2pdf = html2pdfModule.default ?? html2pdfModule;

      const pdfFileName = file.name.replace(/\.docx$/i, "") + ".pdf";

      const options = {
        margin: 8,
        filename: pdfFileName,
        image: { type: "jpeg" as const, quality: 0.98 },
        html2canvas: {
          scale: 1.5,
          useCORS: true,
          backgroundColor: "#ffffff",
          logging: false,
        },
        jsPDF: {
          unit: "mm" as const,
          format: pageSize,
          orientation,
        },
        pagebreak: {
          mode: ["css", "legacy"],
          avoid: ["tr", "img"],
        },
      };

      await html2pdf().set(options).from(bodyRef.current).save();
      setSuccess("Your PDF has been generated successfully.");
    } catch (err) {
      console.error("PDF conversion error:", err);
      setError(
        "PDF conversion failed. Please try again with another DOCX file."
      );
    } finally {
      setIsConverting(false);
    }
  };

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
        {/* LEFT BOX: Upload Area & Scrollable DOCX Preview */}
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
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
          <div className="mb-4 flex shrink-0 items-center justify-between border-b border-slate-100 pb-3">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                {file ? file.name : "Upload DOCX Document"}
              </h2>
              <p className="text-xs text-slate-500">
                {file
                  ? `${formatFileSize(file.size)} · Review your document before converting`
                  : "DOCX format only · Maximum size 25 MB"}
              </p>
            </div>

            {file && (
              <button
                type="button"
                onClick={resetWorkspace}
                disabled={isConverting || isPreviewLoading}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
              >
                <Trash2 size={14} />
                Remove
              </button>
            )}
          </div>

          {/* Empty Upload State */}
          {!file && !isPreviewLoading && (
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
                Convert your Word document into PDF directly in your browser
              </p>

              <button
                type="button"
                className="mt-5 rounded-xl bg-slate-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600"
              >
                Choose DOCX File
              </button>
            </div>
          )}

          {/* Loading Preview Spinner */}
          {isPreviewLoading && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 size={24} className="animate-spin text-teal-600" />
              <p>Loading document preview...</p>
            </div>
          )}

          {/* Clean white always-mounted DOCX preview container */}
          <div
            className={`flex-1 overflow-auto rounded-xl border border-slate-200 bg-white ${
              file && !isPreviewLoading ? "block" : "hidden"
            }`}
          >
            <div ref={styleRef} />
            <div ref={bodyRef} className="mx-auto w-full bg-white" />
          </div>

          {/* Privacy Footer */}
          <div className="mt-4 flex shrink-0 items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <ShieldCheck size={14} className="text-teal-600" />
            Your Word document is processed locally in your browser.
          </div>
        </div>

        {/* RIGHT BOX: Locked Height PDF Settings & Action Button */}
        <aside className="flex flex-col justify-between overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div>
            <h1 className="border-b border-slate-100 pb-3 text-lg font-bold text-slate-800">
              Word to PDF
            </h1>

            <div className="mt-4 space-y-4">
              {/* Page Size */}
              <div>
                <p className="mb-1.5 text-xs font-semibold text-slate-700">
                  Page Size
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPageSize("a4")}
                    disabled={isConverting}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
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
                    className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                      pageSize === "letter"
                        ? "border-teal-500 bg-teal-50 text-teal-800"
                        : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                    }`}
                  >
                    Letter
                  </button>
                </div>
              </div>

              {/* Orientation */}
              <div>
                <p className="mb-1.5 text-xs font-semibold text-slate-700">
                  Page Orientation
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setOrientation("portrait")}
                    disabled={isConverting}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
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
                    className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                      orientation === "landscape"
                        ? "border-teal-500 bg-teal-50 text-teal-800"
                        : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                    }`}
                  >
                    Landscape
                  </button>
                </div>
              </div>

              {/* Info Box */}
              <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] leading-4 text-slate-500">
                <Info size={14} className="mt-0.5 shrink-0 text-teal-600" />
                <ul className="space-y-1">
                  <li>Only DOCX files (max 25 MB).</li>
                  <li>Complex layouts may render slightly differently.</li>
                  <li>Output uses page images for layout accuracy.</li>
                </ul>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-600"
              >
                {error}
              </p>
            )}

            {success && (
              <p
                role="status"
                className="mt-4 flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 p-2.5 text-xs text-teal-700"
              >
                <CheckCircle2 size={15} className="shrink-0" />
                {success}
              </p>
            )}
          </div>

          <div className="mt-6 space-y-2">
            <button
              type="button"
              onClick={convertToPDF}
              disabled={!previewReady || isPreviewLoading || isConverting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {isConverting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Converting...
                </>
              ) : (
                <>
                  <Download size={16} />
                  Convert to PDF
                </>
              )}
            </button>

            {file && (
              <button
                type="button"
                onClick={resetWorkspace}
                disabled={isConverting || isPreviewLoading}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:text-teal-600 disabled:opacity-50"
              >
                Convert Another DOCX
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
