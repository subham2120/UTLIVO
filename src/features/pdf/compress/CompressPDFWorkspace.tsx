"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import {
  UploadCloud,
  FileText,
  Trash2,
  Download,
  Loader2,
  ShieldCheck,
  Minimize2,
  CheckCircle2,
  ExternalLink,
  Info,
} from "lucide-react";

interface CompressionResult {
  type: "success";
  bytes: ArrayBuffer;
  warnings: string[];
}

interface CompressionError {
  type: "error";
  error: string;
}

type WorkerResponse = CompressionResult | CompressionError;

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function CompressPDFWorkspace() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [compressedSize, setCompressedSize] = useState(0);
  const [warnings, setWarnings] = useState<string[]>([]);

  const inputRef = useRef<HTMLInputElement>(null);
  const workerRef = useRef<Worker | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const outputUrlRef = useRef<string | null>(null);

  function clearOutput() {
    if (outputUrlRef.current) {
      URL.revokeObjectURL(outputUrlRef.current);
      outputUrlRef.current = null;
    }

    setOutputUrl(null);
    setCompressedSize(0);
    setWarnings([]);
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
      workerRef.current?.terminate();
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
      if (outputUrlRef.current) URL.revokeObjectURL(outputUrlRef.current);
    };
  }, []);

  function processSelectedFile(selectedFile: File) {
    const isPDF =
      selectedFile.type === "application/pdf" ||
      selectedFile.name.toLowerCase().endsWith(".pdf");

    if (!isPDF) {
      setError("Please select a valid PDF file.");
      return;
    }

    workerRef.current?.terminate();
    workerRef.current = null;

    clearOutput();
    clearPreview();

    const url = URL.createObjectURL(selectedFile);
    previewUrlRef.current = url;
    setPreviewUrl(url);

    setFile(selectedFile);
    setError("");
    setMessage("");
    setIsCompressing(false);
  }

  function handleFileSelection(event: ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.target.files?.[0];
    event.target.value = "";
    if (!selectedFile) return;
    processSelectedFile(selectedFile);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const droppedFile = event.dataTransfer.files?.[0];
    if (!droppedFile) return;
    processSelectedFile(droppedFile);
  }

  function removeFile() {
    workerRef.current?.terminate();
    workerRef.current = null;

    clearOutput();
    clearPreview();
    setFile(null);
    setError("");
    setIsCompressing(false);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  async function compressPDF() {
    if (!file) {
      setError("Please select a PDF file first.");
      return;
    }

    workerRef.current?.terminate();
    workerRef.current = null;

    clearOutput();
    setError("");
    setIsCompressing(true);

    try {
      const worker = new Worker(
        new URL("./compress.worker.ts", import.meta.url),
        { type: "module" }
      );

      workerRef.current = worker;

      worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
        if (workerRef.current !== worker) return;

        const result = event.data;

        worker.terminate();
        workerRef.current = null;
        setIsCompressing(false);

        if (result.type === "error") {
          setError(result.error);
          return;
        }

        const blob = new Blob([new Uint8Array(result.bytes)], {
          type: "application/pdf",
        });

        const url = URL.createObjectURL(blob);

        outputUrlRef.current = url;
        setOutputUrl(url);
        setCompressedSize(blob.size);
        setWarnings(result.warnings);
        setMessage("PDF optimization completed successfully.");
      };

      worker.onerror = () => {
        worker.terminate();

        if (workerRef.current === worker) {
          workerRef.current = null;
          setIsCompressing(false);
          setError("PDF compression failed. Please try another PDF.");
        }
      };

      const fileBuffer = await file.arrayBuffer();

      if (workerRef.current !== worker) return;

      worker.postMessage(fileBuffer, [fileBuffer]);
    } catch {
      workerRef.current?.terminate();
      workerRef.current = null;

      setIsCompressing(false);
      setError("Unable to start the compression engine.");
    }
  }

  const sizeDifference = file ? file.size - compressedSize : 0;
  const percentageChange =
    file && compressedSize > 0
      ? (Math.abs(sizeDifference) / file.size) * 100
      : 0;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        onChange={handleFileSelection}
        className="hidden"
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* LEFT BOX: Upload Area / Center-Aligned PDF Preview */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="flex min-h-[420px] flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-8 xl:col-span-9"
        >
          {/* Header */}
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-800">
                {outputUrl
                  ? "Optimized PDF Ready"
                  : file
                  ? "Selected PDF"
                  : "Upload PDF"}
              </h2>
              <p className="text-xs text-slate-500">
                {file
                  ? `Original size: ${formatSize(file.size)}`
                  : "Select or drag & drop a PDF file to optimize"}
              </p>
            </div>

            {file && (
              <button
                type="button"
                onClick={removeFile}
                disabled={isCompressing}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
              >
                <Trash2 size={14} />
                Remove
              </button>
            )}
          </div>

          {/* Empty Upload State */}
          {!file && (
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
                Select the PDF you want to optimize and reduce size
              </p>

              <button
                type="button"
                className="mt-5 rounded-xl bg-slate-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600"
              >
                Choose PDF File
              </button>
            </div>
          )}

          {/* Centered PDF Preview Card */}
          {file && (
            <div className="flex flex-1 flex-wrap items-center justify-center gap-5 py-2">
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
                    {outputUrl ? "Optimized" : "Original"}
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
                    {formatSize(outputUrl ? compressedSize : file.size)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Privacy Footer */}
          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <ShieldCheck size={14} className="text-teal-600" />
            Files are processed locally in your browser.
          </div>
        </div>

        {/* RIGHT BOX: Compression Stats & Actions */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4 xl:col-span-3">
          <div>
            <h1 className="border-b border-slate-100 pb-3 text-lg font-bold text-slate-800">
              Compress PDF
            </h1>

            {!outputUrl ? (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-teal-200 bg-teal-50/70 p-3 text-xs leading-5 text-slate-600">
                <Info size={15} className="mt-0.5 shrink-0 text-teal-600" />
                <p>
                  Upload a PDF to optimize its structure and reduce file size
                  directly in your browser.
                </p>
              </div>
            ) : (
              file && (
                <div className="mt-4 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-teal-600">
                    <CheckCircle2 size={18} />
                    <span>Optimization Complete</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-[11px] text-slate-500">Original</p>
                      <p className="mt-1 text-sm font-bold text-slate-800">
                        {formatSize(file.size)}
                      </p>
                    </div>

                    <div className="rounded-xl bg-teal-50 p-3">
                      <p className="text-[11px] text-teal-600">Optimized</p>
                      <p className="mt-1 text-sm font-bold text-teal-700">
                        {formatSize(compressedSize)}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                    {sizeDifference > 0
                      ? `${percentageChange.toFixed(2)}% smaller than the original.`
                      : sizeDifference < 0
                        ? `The optimized file is ${percentageChange.toFixed(2)}% larger.`
                        : "The file size remained unchanged."}
                  </div>
                </div>
              )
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

            {warnings.length > 0 && (
              <div className="mt-3 space-y-1 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-800">
                {warnings.map((warning, index) => (
                  <p key={index}>{warning}</p>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6 space-y-2">
            {!outputUrl ? (
              <button
                type="button"
                onClick={compressPDF}
                disabled={!file || isCompressing}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
              >
                {isCompressing ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Optimizing PDF...
                  </>
                ) : (
                  <>
                    <Minimize2 size={16} />
                    Compress PDF
                  </>
                )}
              </button>
            ) : (
              file && (
                <>
                  <a
                    href={outputUrl}
                    download={`utlivo-${file.name.replace(/\.pdf$/i, "")}-optimized.pdf`}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700"
                  >
                    <Download size={16} />
                    Download Optimized PDF
                  </a>

                  <button
                    type="button"
                    onClick={removeFile}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:text-teal-600"
                  >
                    Optimize Another PDF
                  </button>
                </>
              )
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
