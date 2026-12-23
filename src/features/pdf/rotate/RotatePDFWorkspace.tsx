"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";

import {
  UploadCloud,
  FileText,
  RotateCw,
  Download,
  Trash2,
  Loader2,
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";

type RotationAngle = 90 | 180 | 270;
type RotateMode = "all" | "selected";

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function RotatePDFWorkspace() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pageCount, setPageCount] = useState(0);

  const [angle, setAngle] = useState<RotationAngle>(90);
  const [mode, setMode] = useState<RotateMode>("all");
  const [selectedPages, setSelectedPages] = useState<number[]>([]);

  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputSize, setOutputSize] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const outputUrlRef = useRef<string | null>(null);

  function clearOutput() {
    if (outputUrlRef.current) {
      URL.revokeObjectURL(outputUrlRef.current);
      outputUrlRef.current = null;
    }
    setOutputUrl(null);
    setOutputSize(0);
    setMessage("");
  }

  function clearPreview() {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreviewUrl(null);
  }

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
      if (outputUrlRef.current) URL.revokeObjectURL(outputUrlRef.current);
    };
  }, []);

  async function processSelectedFile(selectedFile: File) {
    clearOutput();
    clearPreview();
    setFile(null);
    setPageCount(0);
    setSelectedPages([]);
    setError("");
    setMessage("");
    setProgress("Reading PDF...");
    setIsLoading(true);

    const isPDF =
      selectedFile.type === "application/pdf" ||
      selectedFile.name.toLowerCase().endsWith(".pdf");

    if (!isPDF) {
      setError("Please select a valid PDF file.");
      setIsLoading(false);
      setProgress("");
      return;
    }

    if (selectedFile.size > 50 * 1024 * 1024) {
      setError("Maximum supported file size is 50 MB.");
      setIsLoading(false);
      setProgress("");
      return;
    }

    try {
      const { PDFDocument } = await import("pdf-lib");
      const pdf = await PDFDocument.load(await selectedFile.arrayBuffer());
      const totalPages = pdf.getPageCount();
      const url = URL.createObjectURL(selectedFile);

      previewUrlRef.current = url;
      setPreviewUrl(url);
      setFile(selectedFile);
      setPageCount(totalPages);
      setSelectedPages(Array.from({ length: totalPages }, (_, i) => i));
      setMessage("PDF loaded successfully.");
    } catch {
      setError(
        "Unable to read this PDF. It may be damaged or password protected."
      );
    } finally {
      setIsLoading(false);
      setProgress("");
    }
  }

  async function handleFileSelection(event: ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.target.files?.[0];
    event.target.value = "";
    if (!selectedFile) return;
    await processSelectedFile(selectedFile);
  }

  async function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const droppedFile = event.dataTransfer.files?.[0];
    if (!droppedFile) return;
    await processSelectedFile(droppedFile);
  }

  function togglePage(index: number) {
    setSelectedPages((previous) =>
      previous.includes(index)
        ? previous.filter((page) => page !== index)
        : [...previous, index].sort((a, b) => a - b)
    );
    clearOutput();
    setError("");
  }

  function selectAllPages() {
    setSelectedPages(Array.from({ length: pageCount }, (_, i) => i));
    clearOutput();
    setError("");
  }

  function deselectAllPages() {
    setSelectedPages([]);
    clearOutput();
    setError("");
  }

  async function rotatePDF() {
    if (!file) {
      setError("Please select a PDF file first.");
      return;
    }

    if (mode === "selected" && selectedPages.length === 0) {
      setError("Please select at least one page.");
      return;
    }

    setIsLoading(true);
    setError("");
    clearOutput();

    try {
      const { PDFDocument, degrees } = await import("pdf-lib");
      setProgress("Loading PDF...");
      const pdf = await PDFDocument.load(await file.arrayBuffer());
      const pages = pdf.getPages();

      for (let index = 0; index < pages.length; index++) {
        const shouldRotate =
          mode === "all" || selectedPages.includes(index);
        if (!shouldRotate) continue;

        setProgress(`Rotating page ${index + 1} of ${pages.length}...`);
        const currentAngle = pages[index].getRotation().angle;
        const normalizedAngle = (((currentAngle + angle) % 360) + 360) % 360;
        pages[index].setRotation(degrees(normalizedAngle));
      }

      setProgress("Generating rotated PDF...");
      const pdfBytes = await pdf.save();
      const blob = new Blob([new Uint8Array(pdfBytes)], {
        type: "application/pdf",
      });

      const url = URL.createObjectURL(blob);
      outputUrlRef.current = url;
      setOutputUrl(url);
      setOutputSize(blob.size);

      setMessage(
        mode === "all"
          ? "All PDF pages rotated successfully."
          : `${selectedPages.length} selected page(s) rotated successfully.`
      );
    } catch {
      setError("Unable to rotate this PDF. Please try another file.");
    } finally {
      setIsLoading(false);
      setProgress("");
    }
  }

  function downloadPDF() {
    if (!outputUrl || !file) return;
    const link = document.createElement("a");
    link.href = outputUrl;
    link.download = `utlivo-${file.name.replace(/\.pdf$/i, "")}-rotated.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  function resetWorkspace() {
    clearOutput();
    clearPreview();
    setFile(null);
    setPageCount(0);
    setSelectedPages([]);
    setAngle(90);
    setMode("all");
    setError("");
    setMessage("");
    setProgress("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        onChange={handleFileSelection}
        className="hidden"
      />

      {/* Fixed height grid so page never stretches or scrolls */}
      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-11rem)] lg:grid-cols-12">
        {/* LEFT BOX: Upload Area / PDF Preview / Select Pages Grid */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="flex min-h-[420px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-8 lg:h-full xl:col-span-9"
        >
          {/* Header */}
          <div className="mb-4 flex shrink-0 items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-800">
                {outputUrl
                  ? "Rotated PDF Ready"
                  : file
                    ? mode === "selected"
                      ? `Select Pages to Rotate (${selectedPages.length}/${pageCount})`
                      : "Selected PDF"
                    : "Upload PDF"}
              </h2>
              <p className="text-xs text-slate-500">
                {file
                  ? `${pageCount} pages · ${formatSize(file.size)}`
                  : "Maximum file size: 50 MB"}
              </p>
            </div>

            {file && (
              <div className="flex items-center gap-2">
                {mode === "selected" && !outputUrl && (
                  <>
                    <button
                      type="button"
                      onClick={selectAllPages}
                      disabled={isLoading}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-teal-600 transition-colors hover:border-teal-300 hover:bg-teal-50"
                    >
                      Select all
                    </button>
                    <button
                      type="button"
                      onClick={deselectAllPages}
                      disabled={isLoading}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-slate-300"
                    >
                      Clear
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={resetWorkspace}
                  disabled={isLoading}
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
                Click to upload or drag & drop PDF
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Rotate all pages or choose specific pages locally
              </p>

              <button
                type="button"
                className="mt-5 rounded-xl bg-slate-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600"
              >
                Choose PDF File
              </button>
            </div>
          )}

          {/* Loading Spinner */}
          {isLoading && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 size={24} className="animate-spin text-teal-600" />
              <p>{progress || "Processing PDF..."}</p>
            </div>
          )}

          {/* Centered Preview OR Scrollable Selected Pages Grid */}
          {file && !isLoading && (
            <div className="flex flex-1 flex-col overflow-y-auto py-2 pr-1">
              {outputUrl || mode === "all" ? (
                <div className="flex flex-1 items-center justify-center">
                  <div
                    onClick={() => {
                      const targetUrl = outputUrl || previewUrl;
                      if (targetUrl) {
                        window.open(targetUrl, "_blank", "noopener,noreferrer");
                      }
                    }}
                    title="Click to open PDF"
                    className="group flex h-64 w-52 cursor-pointer flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3 transition-all hover:border-teal-300 hover:bg-white hover:shadow-md"
                  >
                    <div className="mb-1.5 flex items-center justify-between">
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold ring-1 ${
                          outputUrl
                            ? "bg-teal-50 text-teal-700 ring-teal-200"
                            : "bg-white text-slate-600 ring-slate-200"
                        }`}
                      >
                        {outputUrl ? "Rotated" : `${pageCount} pages`}
                      </span>
                      <ExternalLink
                        size={13}
                        className="text-slate-400 opacity-0 transition-opacity group-hover:opacity-100"
                      />
                    </div>

                    <div className="relative flex flex-1 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white">
                      {(outputUrl || previewUrl) && (
                        <iframe
                          src={`${outputUrl || previewUrl}#page=1&toolbar=0&navpanes=0&scrollbar=0&view=Fit`}
                          title={file.name}
                          className="pointer-events-none h-full w-full border-0"
                        />
                      )}
                      <div className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center bg-slate-50">
                        <FileText size={28} className="text-teal-600" />
                      </div>
                    </div>

                    <div className="mt-2 text-center">
                      <p
                        title={file.name}
                        className="truncate text-[11px] font-semibold text-slate-700 group-hover:text-teal-700"
                      >
                        {file.name}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {formatSize(outputUrl ? outputSize : file.size)}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 content-start gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {Array.from({ length: pageCount }, (_, index) => (
                    <label
                      key={index}
                      className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-xs transition-colors ${
                        selectedPages.includes(index)
                          ? "border-teal-400 bg-teal-50/70 text-teal-800"
                          : "border-slate-200 bg-white text-slate-600 hover:border-teal-200"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedPages.includes(index)}
                        onChange={() => togglePage(index)}
                        disabled={isLoading}
                        className="accent-teal-600"
                      />
                      <span className="font-semibold">Page {index + 1}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Privacy Footer */}
          <div className="mt-4 flex shrink-0 items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <ShieldCheck size={14} className="text-teal-600" />
            Your PDF is processed locally in your browser.
          </div>
        </div>

        {/* RIGHT BOX: Locked Height Rotation Settings & Actions */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div>
            <h1 className="border-b border-slate-100 pb-3 text-lg font-bold text-slate-800">
              Rotate PDF
            </h1>

            {file && !outputUrl && (
              <div className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="rotation-angle"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Rotation Angle
                  </label>
                  <select
                    id="rotation-angle"
                    value={angle}
                    disabled={isLoading}
                    onChange={(event) => {
                      setAngle(Number(event.target.value) as RotationAngle);
                      clearOutput();
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-700 outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-50"
                  >
                    <option value={90}>90° Clockwise</option>
                    <option value={180}>180°</option>
                    <option value={270}>270° Clockwise</option>
                  </select>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold text-slate-700">
                    Apply Rotation To
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => {
                        setMode("all");
                        clearOutput();
                        setError("");
                      }}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                        mode === "all"
                          ? "border-teal-500 bg-teal-50 text-teal-800"
                          : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                      }`}
                    >
                      All Pages
                    </button>

                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => {
                        setMode("selected");
                        clearOutput();
                        setError("");
                      }}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                        mode === "selected"
                          ? "border-teal-500 bg-teal-50 text-teal-800"
                          : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                      }`}
                    >
                      Selected
                    </button>
                  </div>
                </div>
              </div>
            )}

            {outputUrl && (
              <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-teal-600">
                  <CheckCircle2 size={15} />
                  <span>Rotation Complete</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Output size</span>
                  <span className="font-bold text-slate-800">
                    {formatSize(outputSize)}
                  </span>
                </div>
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-600"
              >
                {error}
              </p>
            )}

            {message && !outputUrl && !error && (
              <p
                role="status"
                className="mt-4 rounded-xl border border-teal-200 bg-teal-50 p-2.5 text-xs text-teal-700"
              >
                {message}
              </p>
            )}
          </div>

          <div className="mt-6 space-y-2">
            {!outputUrl ? (
              <button
                type="button"
                onClick={rotatePDF}
                disabled={!file || isLoading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
              >
                {isLoading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Rotating PDF...
                  </>
                ) : (
                  <>
                    <RotateCw size={16} />
                    Rotate PDF
                  </>
                )}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={downloadPDF}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700"
                >
                  <Download size={16} />
                  Download Rotated PDF
                </button>

                <button
                  type="button"
                  onClick={resetWorkspace}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:text-teal-600"
                >
                  Rotate Another PDF
                </button>
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
