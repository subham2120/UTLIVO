"use client";

import { useRef, useState } from "react";
import type { DragEvent } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clipboard,
  Download,
  File,
  Fingerprint,
  Hash,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Upload,
  X,
  XCircle,
} from "lucide-react";

type HashAlgorithm = "SHA-1" | "SHA-256" | "SHA-384" | "SHA-512";

type VerificationStatus = "match" | "mismatch" | null;

const MAX_FILE_SIZE = 100 * 1024 * 1024;

const ALGORITHMS: HashAlgorithm[] = [
  "SHA-256",
  "SHA-1",
  "SHA-384",
  "SHA-512",
];

const HASH_LENGTHS: Record<HashAlgorithm, number> = {
  "SHA-1": 40,
  "SHA-256": 64,
  "SHA-384": 96,
  "SHA-512": 128,
};

function formatFileSize(bytes: number) {
  if (!Number.isFinite(bytes) || bytes < 0) return "Unknown";
  if (bytes === 0) return "0 Bytes";

  const units = ["Bytes", "KB", "MB", "GB"];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );

  return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
}

function normalizeHash(value: string) {
  return value.replace(/\s+/g, "").toLowerCase();
}

function isValidHash(value: string, algorithm: HashAlgorithm) {
  const normalized = normalizeHash(value);

  return (
    normalized.length === HASH_LENGTHS[algorithm] &&
    /^[0-9a-f]+$/i.test(normalized)
  );
}

function bytesToHex(buffer: ArrayBuffer) {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export default function HashCheckerWorkspace() {
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [algorithm, setAlgorithm] = useState<HashAlgorithm>("SHA-256");

  const [generatedHash, setGeneratedHash] = useState("");
  const [expectedHash, setExpectedHash] = useState("");
  const [verification, setVerification] = useState<VerificationStatus>(null);

  const [isCalculating, setIsCalculating] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [copied, setCopied] = useState(false);

  const handleFileSelect = (selectedFile?: File) => {
    if (!selectedFile) {
      setFile(null);
      setGeneratedHash("");
      setExpectedHash("");
      setVerification(null);
      setCopied(false);
      setError("");
      setStatus("");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    setError("");
    setStatus("");
    setGeneratedHash("");
    setExpectedHash("");
    setVerification(null);
    setCopied(false);

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("Maximum supported file size is 100 MB.");
      return;
    }

    if (selectedFile.size === 0) {
      setError("The selected file is empty.");
      return;
    }

    setFile(selectedFile);
  };

  const handleAlgorithmChange = (nextAlgorithm: HashAlgorithm) => {
    setAlgorithm(nextAlgorithm);
    setGeneratedHash("");
    setExpectedHash("");
    setVerification(null);
    setCopied(false);
    setError("");
    setStatus("");
  };

  const calculateHash = async () => {
    if (!file) {
      setError("Please select a file first.");
      return;
    }

    if (!globalThis.crypto?.subtle) {
      setError(
        "Web Crypto is unavailable. Please use HTTPS or localhost in a supported browser."
      );
      return;
    }

    setIsCalculating(true);
    setError("");
    setStatus("Reading file and calculating hash...");
    setGeneratedHash("");
    setVerification(null);
    setCopied(false);

    try {
      const buffer = await file.arrayBuffer();
      const digest = await globalThis.crypto.subtle.digest(algorithm, buffer);
      const hash = bytesToHex(digest);

      setGeneratedHash(hash);
      setStatus(`${algorithm} hash generated successfully.`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not calculate the file hash."
      );
      setStatus("");
    } finally {
      setIsCalculating(false);
    }
  };

  const verifyHash = () => {
    setError("");
    setCopied(false);

    if (!generatedHash) {
      setError("Generate the file hash before verification.");
      return;
    }

    if (!expectedHash.trim()) {
      setError("Please enter the expected hash to verify.");
      return;
    }

    if (!isValidHash(expectedHash, algorithm)) {
      setError(
        `Invalid ${algorithm} hash. It must contain exactly ${HASH_LENGTHS[algorithm]} hexadecimal characters.`
      );
      setVerification(null);
      return;
    }

    const matches = normalizeHash(expectedHash) === generatedHash.toLowerCase();

    setVerification(matches ? "match" : "mismatch");
    setStatus(
      matches
        ? "The expected hash matches the generated hash."
        : "The hashes do not match."
    );
  };

  const copyHash = async () => {
    if (!generatedHash) return;

    try {
      await navigator.clipboard.writeText(generatedHash);
      setCopied(true);
      setError("");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Clipboard access failed. Please copy the hash manually.");
    }
  };

  const downloadReport = () => {
    if (!file || !generatedHash) return;

    const report = [
      "UTLIVO HASH CHECKER REPORT",
      "==========================",
      "",
      `File name: ${file.name}`,
      `File size: ${formatFileSize(file.size)}`,
      `MIME type: ${file.type || "Unknown"}`,
      `Algorithm: ${algorithm}`,
      `Generated hash: ${generatedHash}`,
      `Expected hash: ${expectedHash.trim() || "Not provided"}`,
      `Verification: ${
        verification === "match"
          ? "MATCH"
          : verification === "mismatch"
            ? "MISMATCH"
            : "NOT VERIFIED"
      }`,
      "",
      "Generated locally in the browser using Web Crypto API.",
    ].join("\n");

    const blob = new Blob([report], { type: "text/plain" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `${file.name}.hash-report.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  const reset = () => {
    setFile(null);
    setAlgorithm("SHA-256");
    setGeneratedHash("");
    setExpectedHash("");
    setVerification(null);
    setIsCalculating(false);
    setIsDragging(false);
    setError("");
    setStatus("");
    setCopied(false);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    if (isCalculating) return;
    handleFileSelect(event.dataTransfer.files[0]);
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
      {/* Mobile-first 2-box grid — zero inner scrolling */}
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT BOX: Upload, Algorithm Selection & Generated Hash */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5 lg:col-span-7">
          {/* Header */}
          <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3 sm:mb-4">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                Upload File & Compute Hash
              </h2>
              <p className="text-[11px] text-slate-500 sm:text-xs">
                Generate cryptographic digests locally in your browser (max 100
                MB)
              </p>
            </div>

            <button
              type="button"
              onClick={reset}
              disabled={isCalculating}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 active:scale-95 disabled:opacity-40"
            >
              <RotateCcw size={13} />
              Reset
            </button>
          </div>

          <div className="space-y-4">
            {/* Dropzone */}
            <div
              onDragOver={(event) => {
                event.preventDefault();
                if (!isCalculating) setIsDragging(true);
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                  setIsDragging(false);
                }
              }}
              onDrop={handleDrop}
              className={`rounded-xl border-2 border-dashed px-4 py-6 text-center transition ${
                isDragging
                  ? "border-teal-500 bg-teal-50"
                  : "border-slate-200 bg-slate-50/70 hover:border-teal-400 hover:bg-teal-50/40"
              }`}
            >
              <div className="mx-auto mb-2.5 flex h-12 w-12 items-center justify-center rounded-xl bg-white text-teal-600 shadow-sm">
                <Upload size={22} />
              </div>

              <h3 className="text-sm font-bold text-slate-800">
                Upload a file to generate its hash
              </h3>

              <p className="mt-1 text-[11px] text-slate-500">
                Drag and drop a file or choose it from your device.
              </p>

              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={isCalculating}
                className="mt-3.5 inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-slate-700 active:scale-95 disabled:opacity-50"
              >
                <Upload size={15} />
                Choose File
              </button>

              <p className="mt-2.5 text-[10px] text-slate-400">
                Maximum file size: 100 MB
              </p>

              <input
                ref={inputRef}
                type="file"
                className="hidden"
                onChange={(event) => handleFileSelect(event.target.files?.[0])}
              />
            </div>

            {/* Selected File Card */}
            {file && (
              <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/50 p-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
                  <File size={19} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-slate-800">
                    {file.name}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {formatFileSize(file.size)} ·{" "}
                    {file.type || "Unknown MIME type"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleFileSelect(undefined)}
                  disabled={isCalculating}
                  aria-label="Remove file"
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            {/* Hash Algorithm Selector */}
            <div className="space-y-2.5 border-t border-slate-100 pt-4">
              <div className="flex items-center gap-1.5">
                <Hash size={15} className="text-teal-600" />
                <h3 className="text-xs font-bold text-slate-800">
                  Hash algorithm
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {ALGORITHMS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => handleAlgorithmChange(item)}
                    disabled={isCalculating}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      algorithm === item
                        ? "border-teal-300 bg-teal-50"
                        : "border-slate-200 bg-slate-50/40 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-slate-800">
                        {item}
                      </span>
                      {algorithm === item && (
                        <CheckCircle2 size={14} className="text-teal-600" />
                      )}
                    </div>
                    <p className="mt-0.5 text-[10px] text-slate-500">
                      {HASH_LENGTHS[item]} hex chars
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Generate Hash Button */}
            <button
              type="button"
              onClick={calculateHash}
              disabled={!file || isCalculating}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {isCalculating ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Calculating Hash...
                </>
              ) : (
                <>
                  <Fingerprint size={17} />
                  Generate {algorithm} Hash
                </>
              )}
            </button>

            {isCalculating && (
              <div className="flex items-center gap-2 rounded-xl bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-700">
                <Loader2 size={14} className="animate-spin" />
                Reading file and computing digest...
              </div>
            )}

            {/* Generated Hash Result */}
            {generatedHash && (
              <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-3.5">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 size={16} className="text-teal-600" />
                      <h3 className="text-xs font-bold text-slate-800">
                        Generated {algorithm} hash
                      </h3>
                    </div>
                    <p className="text-[10px] text-slate-500">
                      {HASH_LENGTHS[algorithm]} hexadecimal characters
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={copyHash}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    {copied ? <Check size={13} /> : <Clipboard size={13} />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>

                <div className="break-all rounded-lg border border-slate-200/80 bg-white p-3 font-mono text-xs leading-5 text-slate-700">
                  {generatedHash}
                </div>

                <button
                  type="button"
                  onClick={downloadReport}
                  className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-900 active:scale-[0.99]"
                >
                  <Download size={14} />
                  Download Hash Report (.txt)
                </button>
              </div>
            )}
          </div>

          {/* Privacy Footer */}
          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-center text-[11px] text-slate-500 lg:mt-auto">
            <ShieldCheck size={14} className="shrink-0 text-teal-600" />
            <span>
              Computed locally using Web Crypto API. Your file is not uploaded.
            </span>
          </div>
        </section>

        {/* RIGHT BOX: Verify File Integrity & Security Note */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:col-span-5">
          <div className="space-y-3.5">
            {/* Title */}
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <Fingerprint size={17} className="text-teal-600" />
                Hash Checker
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Verify file integrity against an expected hash
              </p>
            </div>

            {/* Expected Hash Input */}
            <div>
              <label
                htmlFor="expected-hash"
                className="mb-1.5 block text-[11px] font-semibold text-slate-700"
              >
                Expected {algorithm} hash
              </label>

              <textarea
                id="expected-hash"
                value={expectedHash}
                onChange={(event) => {
                  setExpectedHash(event.target.value);
                  setVerification(null);
                  setError("");
                  setStatus("");
                }}
                placeholder={`Paste your ${algorithm} hash here...`}
                rows={4}
                className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 font-mono text-xs leading-5 text-slate-800 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-50"
              />

              <p className="mt-1 text-[10px] text-slate-400">
                Expected: {HASH_LENGTHS[algorithm]} hex chars. Spaces & line
                breaks are ignored.
              </p>
            </div>

            <button
              type="button"
              onClick={verifyHash}
              disabled={!generatedHash}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-bold text-teal-700 transition hover:bg-teal-100 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ShieldCheck size={16} />
              Verify Hash
            </button>

            {/* Verification Result Banner */}
            {verification && (
              <div
                className={`flex items-start gap-2.5 rounded-xl border p-3.5 ${
                  verification === "match"
                    ? "border-teal-200 bg-teal-50"
                    : "border-rose-200 bg-rose-50"
                }`}
              >
                {verification === "match" ? (
                  <CheckCircle2
                    size={20}
                    className="mt-0.5 shrink-0 text-teal-600"
                  />
                ) : (
                  <XCircle
                    size={20}
                    className="mt-0.5 shrink-0 text-rose-600"
                  />
                )}

                <div>
                  <p
                    className={`text-xs font-bold ${
                      verification === "match"
                        ? "text-teal-800"
                        : "text-rose-800"
                    }`}
                  >
                    {verification === "match"
                      ? "Hash Matched"
                      : "Hash Mismatch"}
                  </p>
                  <p
                    className={`mt-0.5 text-[11px] leading-snug ${
                      verification === "match"
                        ? "text-teal-700"
                        : "text-rose-700"
                    }`}
                  >
                    {verification === "match"
                      ? "The calculated digest matches the expected value."
                      : "The calculated digest differs from the expected value."}
                  </p>
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700"
              >
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <span className="break-words">{error}</span>
              </div>
            )}

            {status && !error && !verification && (
              <div className="flex items-start gap-2 rounded-xl bg-teal-50 px-3 py-2.5 text-xs font-medium text-teal-800">
                <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
                <p>{status}</p>
              </div>
            )}

            {/* Security Note */}
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5">
              <div className="flex items-center gap-1.5 text-amber-800">
                <AlertCircle size={15} />
                <h3 className="text-xs font-bold">Security note</h3>
              </div>

              <p className="mt-1.5 text-[11px] leading-relaxed text-amber-800">
                SHA-256, SHA-384, and SHA-512 are recommended for modern
                integrity checks. SHA-1 is legacy only and should not be used
                for security-sensitive verification.
              </p>
            </div>
          </div>

          <p className="mt-4 pt-2 text-center text-[10px] leading-relaxed text-slate-400">
            A matching hash confirms content equality with the expected
            checksum, not that the file is safe.
          </p>
        </aside>
      </div>
    </div>
  );
}
