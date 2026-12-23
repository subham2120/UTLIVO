"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";

import {
  UploadCloud,
  FileText,
  LockKeyhole,
  Eye,
  EyeOff,
  Download,
  Trash2,
  Loader2,
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";

interface ProtectRequest {
  input: ArrayBuffer;
  password: string;
  permissions: {
    allowPrint: boolean;
    allowCopy: boolean;
    allowModify: boolean;
  };
}

type WorkerResponse =
  | {
      type: "success";
      bytes: ArrayBuffer;
      warnings: string[];
    }
  | {
      type: "error";
      error: string;
    };

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(2)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ProtectPDFWorkspace() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pageCount, setPageCount] = useState(0);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [allowPrint, setAllowPrint] = useState(true);
  const [allowCopy, setAllowCopy] = useState(false);
  const [allowModify, setAllowModify] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputSize, setOutputSize] = useState(0);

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
    setOutputSize(0);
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

      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }

      if (outputUrlRef.current) {
        URL.revokeObjectURL(outputUrlRef.current);
      }
    };
  }, []);

  async function processSelectedFile(selectedFile: File) {
    workerRef.current?.terminate();
    workerRef.current = null;

    clearOutput();
    clearPreview();

    setFile(null);
    setPageCount(0);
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

      const url = URL.createObjectURL(selectedFile);

      previewUrlRef.current = url;
      setPreviewUrl(url);
      setFile(selectedFile);
      setPageCount(pdf.getPageCount());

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

  function validatePassword(): boolean {
    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return false;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return false;
    }

    return true;
  }

  async function protectPDF() {
    if (!file) {
      setError("Please select a PDF file first.");
      return;
    }

    if (!validatePassword()) return;

    workerRef.current?.terminate();
    workerRef.current = null;

    clearOutput();
    setError("");
    setIsLoading(true);
    setProgress("Preparing PDF protection...");

    try {
      const worker = new Worker(
        new URL("./protect.worker.ts", import.meta.url),
        { type: "module" }
      );

      workerRef.current = worker;

      worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
        if (workerRef.current !== worker) return;

        const result = event.data;

        worker.terminate();
        workerRef.current = null;
        setIsLoading(false);
        setProgress("");

        if (result.type === "error") {
          setError(result.error);
          return;
        }

        // Strict TypeScript ArrayBuffer fix
        const blob = new Blob([new Uint8Array(result.bytes)], {
          type: "application/pdf",
        });

        const url = URL.createObjectURL(blob);

        outputUrlRef.current = url;

        setOutputUrl(url);
        setOutputSize(blob.size);
        setWarnings(result.warnings);
        setMessage("PDF protected successfully.");

        setPassword("");
        setConfirmPassword("");
      };

      worker.onerror = () => {
        worker.terminate();

        if (workerRef.current === worker) {
          workerRef.current = null;
          setIsLoading(false);
          setProgress("");
          setError("PDF protection failed. Please try again.");
        }
      };

      const inputBuffer = await file.arrayBuffer();

      if (workerRef.current !== worker) {
        worker.terminate();
        return;
      }

      const request: ProtectRequest = {
        input: inputBuffer,
        password,
        permissions: {
          allowPrint,
          allowCopy,
          allowModify,
        },
      };

      worker.postMessage(request, [inputBuffer]);
    } catch {
      workerRef.current?.terminate();
      workerRef.current = null;

      setIsLoading(false);
      setProgress("");
      setError("Unable to start the PDF protection engine.");
    }
  }

  function downloadPDF() {
    if (!outputUrl || !file) return;

    const link = document.createElement("a");

    link.href = outputUrl;
    link.download = `utlivo-${file.name.replace(/\.pdf$/i, "")}-protected.pdf`;

    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  function resetWorkspace() {
    workerRef.current?.terminate();
    workerRef.current = null;

    clearOutput();
    clearPreview();

    setFile(null);
    setPageCount(0);
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);

    setAllowPrint(true);
    setAllowCopy(false);
    setAllowModify(false);

    setError("");
    setMessage("");
    setWarnings([]);
    setProgress("");
    setIsLoading(false);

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

      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-11rem)] lg:grid-cols-12">
        {/* LEFT PANEL */}
        <div
          onDragOver={(event) => event.preventDefault()}
          onDrop={handleDrop}
          className="flex min-h-[420px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-8 lg:h-full xl:col-span-9"
        >
          {/* Header */}
          <div className="mb-4 flex shrink-0 items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-800">
                {outputUrl
                  ? "Protected PDF Ready"
                  : file
                    ? "Selected PDF"
                    : "Upload PDF"}
              </h2>

              <p className="text-xs text-slate-500">
                {file
                  ? `${pageCount} pages · ${formatSize(file.size)}`
                  : "Maximum file size: 50 MB"}
              </p>
            </div>

            {file && (
              <button
                type="button"
                onClick={resetWorkspace}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
              >
                <Trash2 size={14} />
                Remove
              </button>
            )}
          </div>

          {/* Upload */}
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
                Protect your document locally in your browser.
              </p>

              <button
                type="button"
                className="mt-5 rounded-xl bg-slate-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600"
              >
                Choose PDF File
              </button>
            </div>
          )}

          {/* Loading */}
          {isLoading && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 size={25} className="animate-spin text-teal-600" />
              <p>{progress || "Processing PDF..."}</p>
            </div>
          )}

          {/* PDF Preview */}
          {file && !isLoading && (
            <div className="flex flex-1 flex-col overflow-hidden py-2">
              <div className="flex flex-1 items-center justify-center">
                <div
                  onClick={() => {
                    const targetUrl = outputUrl || previewUrl;

                    if (targetUrl) {
                      window.open(
                        targetUrl,
                        "_blank",
                        "noopener,noreferrer"
                      );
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
                      {outputUrl ? "PROTECTED" : `${pageCount} pages`}
                    </span>

                    <ExternalLink
                      size={13}
                      className="text-slate-400 opacity-0 transition-opacity group-hover:opacity-100"
                    />
                  </div>

                  <div className="relative flex flex-1 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white">
                    {outputUrl ? (
                      <div className="flex flex-col items-center justify-center gap-2 p-4 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                          <LockKeyhole size={24} />
                        </div>
                        <p className="text-[11px] font-semibold text-slate-700">
                          Password Encrypted
                        </p>
                      </div>
                    ) : (
                      previewUrl && (
                        <>
                          <iframe
                            src={`${previewUrl}#page=1&toolbar=0&navpanes=0&scrollbar=0&view=Fit`}
                            title={file.name}
                            className="pointer-events-none h-full w-full border-0"
                          />
                          <div className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center bg-slate-50">
                            <FileText size={28} className="text-teal-600" />
                          </div>
                        </>
                      )
                    )}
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
            </div>
          )}

          {/* Privacy */}
          <div className="mt-4 flex shrink-0 items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <ShieldCheck size={14} className="text-teal-600" />
            Your PDF is protected locally in your browser.
          </div>
        </div>

        {/* RIGHT PANEL */}
        <aside className="flex flex-col justify-between overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div>
            <h1 className="border-b border-slate-100 pb-3 text-lg font-bold text-slate-800">
              Protect PDF
            </h1>

            {file && !outputUrl && (
              <div className="mt-5 space-y-4">
                {/* Password */}
                <div>
                  <label
                    htmlFor="pdf-password"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Open Password
                  </label>

                  <div className="relative">
                    <input
                      id="pdf-password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(event) => {
                        setPassword(event.target.value);
                        setError("");
                      }}
                      disabled={isLoading}
                      placeholder="Enter password"
                      autoComplete="new-password"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 pr-10 text-xs text-slate-700 outline-none placeholder:text-slate-400 focus:border-teal-400"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-teal-600"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {/* Confirm Password */}
                <div>
                  <label
                    htmlFor="confirm-password"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Confirm Password
                  </label>

                  <input
                    id="confirm-password"
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(event) => {
                      setConfirmPassword(event.target.value);
                      setError("");
                    }}
                    disabled={isLoading}
                    placeholder="Confirm password"
                    autoComplete="new-password"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-700 outline-none placeholder:text-slate-400 focus:border-teal-400"
                  />

                  <p className="mt-1.5 text-[10px] text-slate-400">
                    Use at least 8 characters.
                  </p>
                </div>

                {/* Permissions */}
                <div className="border-t border-slate-100 pt-4">
                  <h3 className="mb-3 text-xs font-bold text-slate-800">
                    Document Permissions
                  </h3>

                  <div className="space-y-3">
                    <label className="flex cursor-pointer items-center justify-between gap-3 text-xs text-slate-600">
                      Allow Printing
                      <input
                        type="checkbox"
                        checked={allowPrint}
                        onChange={(event) =>
                          setAllowPrint(event.target.checked)
                        }
                        disabled={isLoading}
                        className="h-4 w-4 accent-teal-600"
                      />
                    </label>

                    <label className="flex cursor-pointer items-center justify-between gap-3 text-xs text-slate-600">
                      Allow Copying
                      <input
                        type="checkbox"
                        checked={allowCopy}
                        onChange={(event) =>
                          setAllowCopy(event.target.checked)
                        }
                        disabled={isLoading}
                        className="h-4 w-4 accent-teal-600"
                      />
                    </label>

                    <label className="flex cursor-pointer items-center justify-between gap-3 text-xs text-slate-600">
                      Allow Modification
                      <input
                        type="checkbox"
                        checked={allowModify}
                        onChange={(event) =>
                          setAllowModify(event.target.checked)
                        }
                        disabled={isLoading}
                        className="h-4 w-4 accent-teal-600"
                      />
                    </label>
                  </div>

                  <p className="mt-3 text-[10px] leading-5 text-slate-400">
                    Permissions depend on PDF reader enforcement. They are not
                    absolute copy or print prevention.
                  </p>
                </div>
              </div>
            )}

            {outputUrl && (
              <div className="mt-5 space-y-3 rounded-xl bg-teal-50 p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-teal-700">
                  <CheckCircle2 size={17} />
                  Protection Complete
                </div>

                <div className="flex justify-between text-xs">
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

            {warnings.length > 0 && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                {warnings.map((warning, index) => (
                  <p key={index}>{warning}</p>
                ))}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="mt-6 space-y-2">
            {!outputUrl ? (
              <button
                type="button"
                onClick={protectPDF}
                disabled={!file || isLoading || !password || !confirmPassword}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
              >
                {isLoading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Protecting PDF...
                  </>
                ) : (
                  <>
                    <LockKeyhole size={16} />
                    Protect PDF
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
                  Download Protected PDF
                </button>

                <button
                  type="button"
                  onClick={resetWorkspace}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:text-teal-600"
                >
                  Protect Another PDF
                </button>
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
