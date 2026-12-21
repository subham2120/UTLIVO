"use client";

import { useState } from "react";
import {
  Fingerprint,
  Copy,
  Download,
  RefreshCw,
  ShieldCheck,
  CheckCircle2,
  Trash2,
  Sparkles,
} from "lucide-react";

const MAX_UUID_COUNT = 100;

function generateUUIDv4(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  if (
    typeof crypto === "undefined" ||
    typeof crypto.getRandomValues !== "function"
  ) {
    throw new Error(
      "Secure random generation is not available in this browser."
    );
  }

  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);

  // Set UUID version 4 and RFC 4122 variant bits.
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");

  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
}

function formatNumber(value: number): string {
  return value.toLocaleString();
}

export default function UUIDGeneratorWorkspace() {
  const [uuids, setUuids] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(10);
  const [uppercase, setUppercase] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const displayUUID = (uuid: string): string =>
    uppercase ? uuid.toUpperCase() : uuid;

  const displayedUUIDs = uuids.map(displayUUID);
  const uniqueCount = new Set(uuids).size;
  const duplicateCount = uuids.length - uniqueCount;

  const generateUUIDs = () => {
    try {
      const generated = Array.from({ length: quantity }, () =>
        generateUUIDv4()
      );

      setUuids(generated);
      setError("");
      setSuccess(
        `${quantity} UUID v4 ${
          quantity === 1 ? "generated" : "UUIDs generated"
        }.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to generate UUIDs."
      );
      setSuccess("");
    }
  };

  const copyAll = async () => {
    if (displayedUUIDs.length === 0) {
      setError("Generate UUIDs before copying.");
      return;
    }

    try {
      await navigator.clipboard.writeText(displayedUUIDs.join("\n"));
      setError("");
      setSuccess("All UUIDs copied.");
    } catch {
      setError("Clipboard access failed. Please copy manually.");
    }
  };

  const copySingle = async (uuid: string) => {
    try {
      await navigator.clipboard.writeText(displayUUID(uuid));
      setError("");
      setSuccess("UUID copied.");
    } catch {
      setError("Clipboard access failed. Please copy manually.");
    }
  };

  const downloadUUIDs = () => {
    if (displayedUUIDs.length === 0) {
      setError("Generate UUIDs before downloading.");
      return;
    }

    try {
      const blob = new Blob(["\uFEFF", displayedUUIDs.join("\n")], {
        type: "text/plain;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "utlivo-uuids.txt";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      setError("");
      setSuccess("UUID file downloaded.");
    } catch {
      setError("Unable to download the UUID file.");
    }
  };

  const clearUUIDs = () => {
    setUuids([]);
    setError("");
    setSuccess("");
  };

  const updateQuantity = (value: string) => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return;
    setQuantity(Math.min(MAX_UUID_COUNT, Math.max(1, Math.floor(parsed))));
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      {/* Fixed height 2-box grid so page never stretches or scrolls */}
      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-11rem)] lg:grid-cols-12">
        {/* LEFT BOX: Generated UUID List */}
        <section className="flex min-h-[420px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-8 lg:h-full xl:col-span-9">
          {/* Header */}
          <div className="mb-3 flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                Generated UUIDs
              </h2>
              <p className="text-xs text-slate-500">
                {uuids.length > 0
                  ? `${formatNumber(uniqueCount)} unique v4 IDs${
                      duplicateCount > 0 ? ` · ${duplicateCount} duplicates` : ""
                    }`
                  : "Randomly generated RFC 4122 Version 4 identifiers"}
              </p>
            </div>

            {uuids.length > 0 && (
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={copyAll}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
                >
                  <Copy size={13} />
                  Copy All
                </button>

                <button
                  type="button"
                  onClick={clearUUIDs}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 size={13} />
                  Clear
                </button>
              </div>
            )}
          </div>

          {/* Empty State or Scrollable List */}
          {uuids.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-8 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                <Fingerprint size={26} />
              </div>

              <h3 className="text-sm font-bold text-slate-800">
                No UUIDs generated yet
              </h3>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                Pick a quantity and click Generate UUIDs to create random v4
                identifiers.
              </p>

              <button
                type="button"
                onClick={generateUUIDs}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-700 px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-teal-600"
              >
                <Sparkles size={14} />
                Generate UUIDs
              </button>
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200">
              <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-slate-50 px-3 py-2">
                <span className="text-[11px] font-semibold text-slate-700">
                  UUID v4 Results
                </span>
                <span className="text-[10px] font-semibold text-teal-700">
                  {formatNumber(uuids.length)} generated
                </span>
              </div>

              <div className="flex-1 overflow-auto">
                <div className="divide-y divide-slate-100">
                  {uuids.map((uuid, index) => (
                    <div
                      key={`${uuid}-${index}`}
                      className="flex items-center justify-between gap-3 px-3 py-2 transition-colors hover:bg-teal-50/40 sm:px-4"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[10px] font-bold text-slate-500">
                          {index + 1}
                        </span>

                        <code className="min-w-0 break-all font-mono text-xs text-slate-700 sm:text-sm">
                          {displayUUID(uuid)}
                        </code>
                      </div>

                      <button
                        type="button"
                        onClick={() => copySingle(uuid)}
                        title="Copy UUID"
                        aria-label={`Copy UUID ${index + 1}`}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
                      >
                        <Copy size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Bottom Toolbar */}
          <div className="mt-3 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck size={14} className="text-teal-600" />
              <span>Generated locally using browser cryptography.</span>
            </div>

            {uuids.length > 0 && (
              <button
                type="button"
                onClick={downloadUUIDs}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600"
              >
                <Download size={13} />
                Download TXT
              </button>
            )}
          </div>
        </section>

        {/* RIGHT BOX: Zero-Scroll Compact Settings */}
        <aside className="flex flex-col justify-between overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div className="space-y-3">
            <div className="border-b border-slate-100 pb-2">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <Fingerprint size={17} className="text-teal-600" />
                UUID Generator
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Generate random Version 4 UUIDs.
              </p>
            </div>

            {/* Quantity */}
            <div>
              <label
                htmlFor="uuid-quantity"
                className="mb-1 block text-[11px] font-semibold text-slate-700"
              >
                Number of UUIDs (1–{MAX_UUID_COUNT})
              </label>
              <input
                id="uuid-quantity"
                type="number"
                min="1"
                max={MAX_UUID_COUNT}
                value={quantity}
                onChange={(event) => updateQuantity(event.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-50"
              />
            </div>

            {/* Quick Presets */}
            <div>
              <p className="mb-1.5 text-[11px] font-semibold text-slate-700">
                Quick Quantity
              </p>
              <div className="grid grid-cols-4 gap-1.5">
                {[1, 5, 10, 25].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setQuantity(value)}
                    className={`rounded-lg border py-1.5 text-xs font-bold transition-colors ${
                      quantity === value
                        ? "border-teal-300 bg-teal-50 text-teal-700"
                        : "border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:bg-teal-50"
                    }`}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>

            {/* Uppercase Toggle */}
            <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
              <input
                type="checkbox"
                checked={uppercase}
                onChange={(event) => {
                  setUppercase(event.target.checked);
                  setError("");
                  setSuccess("");
                }}
                className="mt-0.5 h-3.5 w-3.5 accent-teal-600"
              />
              <span>
                <span className="block text-[11px] font-semibold text-slate-700">
                  Uppercase UUIDs
                </span>
                <span className="block text-[10px] text-slate-500">
                  Show hex letters in uppercase.
                </span>
              </span>
            </label>

            {/* Compact 3-Column Info Strip */}
            <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 py-1.5 text-center">
              <div>
                <p className="text-[10px] text-slate-500">Version</p>
                <p className="text-[11px] font-bold text-slate-800">v4</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Length</p>
                <p className="text-[11px] font-bold text-slate-800">36 chars</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Count</p>
                <p className="text-[11px] font-bold text-teal-700">
                  {uuids.length}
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

          {/* Generate Button */}
          <div className="mt-3 space-y-1.5">
            <button
              type="button"
              onClick={generateUUIDs}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700"
            >
              <RefreshCw size={16} />
              Generate {quantity} UUID{quantity === 1 ? "" : "s"}
            </button>

            <p className="text-center text-[10px] text-slate-400">
              Format: 8-4-4-4-12 · Not for secrets/passwords
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
