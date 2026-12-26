"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  Link2,
  QrCode,
  Download,
  Copy,
  RotateCcw,
  ShieldCheck,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

function normalizeUrl(value: string): string {
  const trimmed = value.trim();

  if (!trimmed) {
    throw new Error("Please enter a website URL.");
  }

  const candidate = /^[a-zA-Z][a-zA-Z\d+.-]*:\/\//.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  const parsed = new URL(candidate);

  if (
    !["http:", "https:"].includes(parsed.protocol) ||
    !parsed.hostname.includes(".") ||
    parsed.hostname.startsWith(".") ||
    parsed.hostname.endsWith(".")
  ) {
    throw new Error("Please enter a valid HTTP or HTTPS website URL.");
  }

  return parsed.toString();
}

export default function URLQRGeneratorWorkspace() {
  const [url, setUrl] = useState("https://example.com");
  const [foreground, setForeground] = useState("#1E293B");
  const [background, setBackground] = useState("#FFFFFF");
  const [size, setSize] = useState(400);
  const [margin, setMargin] = useState(4);

  const [qrImage, setQrImage] = useState("");
  const [normalizedUrl, setNormalizedUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const generateQR = async () => {
      if (!url.trim()) {
        setQrImage("");
        setNormalizedUrl("");
        setError("");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");
      setCopied(false);

      try {
        const validUrl = normalizeUrl(url);

        const dataUrl = await QRCode.toDataURL(validUrl, {
          type: "image/png",
          width: size,
          margin,
          errorCorrectionLevel: "M",
          color: {
            dark: foreground,
            light: background,
          },
        });

        if (!cancelled) {
          setQrImage(dataUrl);
          setNormalizedUrl(validUrl);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setQrImage("");
          setNormalizedUrl("");
          setError(
            err instanceof Error ? err.message : "Unable to generate QR code."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    generateQR();

    return () => {
      cancelled = true;
    };
  }, [url, foreground, background, size, margin]);

  const isValid = Boolean(qrImage && normalizedUrl && !loading);

  const handleReset = () => {
    setUrl("https://example.com");
    setForeground("#1E293B");
    setBackground("#FFFFFF");
    setSize(400);
    setMargin(4);
    setCopied(false);
    setError("");
  };

  const handleDownload = () => {
    if (!isValid) return;

    const link = document.createElement("a");
    link.href = qrImage;
    link.download = "ezlivo-url-qr-code.png";
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleCopy = async () => {
    if (!isValid) return;

    try {
      await navigator.clipboard.writeText(normalizedUrl);
      setCopied(true);
      setError("");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Unable to copy URL. Please copy it manually.");
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
      {/* Mobile-first 2-box grid — zero inner scrolling */}
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT BOX: Website URL & Customization */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5 lg:col-span-8 xl:col-span-9">
          {/* Header */}
          <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3 sm:mb-4">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                Website Details & Settings
              </h2>
              <p className="text-[11px] text-slate-500 sm:text-xs">
                Turn any website link into a scannable QR code
              </p>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 active:scale-95"
            >
              <RotateCcw size={13} />
              Reset
            </button>
          </div>

          <div className="space-y-4">
            {/* URL Input */}
            <div>
              <label
                htmlFor="website-url"
                className="mb-1.5 block text-[11px] font-semibold text-slate-700"
              >
                Website URL
              </label>

              <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3 transition focus-within:border-teal-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-teal-50">
                <Link2 size={17} className="shrink-0 text-slate-400" />
                <input
                  id="website-url"
                  type="text"
                  inputMode="url"
                  autoComplete="url"
                  maxLength={2048}
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full bg-transparent py-2.5 text-sm text-slate-800 outline-none"
                />
              </div>

              <p className="mt-1 text-[10px] text-slate-400">
                You can enter a URL with or without https://.
              </p>
            </div>

            {/* Normalized URL Preview */}
            {normalizedUrl && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-100 bg-teal-50/70 px-3.5 py-2.5">
                <div className="flex min-w-0 items-center gap-2">
                  <CheckCircle2 size={15} className="shrink-0 text-teal-600" />
                  <p className="truncate text-xs font-medium text-teal-800">
                    {normalizedUrl}
                  </p>
                </div>

                <a
                  href={normalizedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-teal-700 hover:underline"
                >
                  Open
                  <ExternalLink size={12} />
                </a>
              </div>
            )}

            {/* Customization */}
            <div className="space-y-4 border-t border-slate-100 pt-4">
              <h3 className="text-xs font-bold text-slate-800">
                Customize QR Code
              </h3>

              {/* Colors */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="url-qr-foreground"
                    className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                  >
                    QR Color
                  </label>
                  <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2">
                    <input
                      id="url-qr-foreground"
                      type="color"
                      value={foreground}
                      onChange={(e) => setForeground(e.target.value)}
                      className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent"
                    />
                    <span className="font-mono text-xs font-semibold text-slate-700">
                      {foreground.toUpperCase()}
                    </span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="url-qr-background"
                    className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                  >
                    Background Color
                  </label>
                  <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2">
                    <input
                      id="url-qr-background"
                      type="color"
                      value={background}
                      onChange={(e) => setBackground(e.target.value)}
                      className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent"
                    />
                    <span className="font-mono text-xs font-semibold text-slate-700">
                      {background.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Size & Margin */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-end">
                <div>
                  <div className="mb-1.5 flex justify-between">
                    <label
                      htmlFor="url-qr-size"
                      className="text-[11px] font-semibold text-slate-700"
                    >
                      QR Code Size
                    </label>
                    <span className="text-xs font-bold text-teal-700">
                      {size}px
                    </span>
                  </div>

                  <input
                    id="url-qr-size"
                    type="range"
                    min="200"
                    max="1000"
                    step="50"
                    value={size}
                    onChange={(e) => setSize(Number(e.target.value))}
                    className="w-full accent-teal-600"
                  />
                  <div className="mt-0.5 flex justify-between text-[10px] text-slate-400">
                    <span>200px</span>
                    <span>1000px</span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="url-qr-margin"
                    className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                  >
                    Quiet Zone / Margin
                  </label>
                  <select
                    id="url-qr-margin"
                    value={margin}
                    onChange={(e) => setMargin(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 outline-none focus:border-teal-500"
                  >
                    <option value={0}>No Margin</option>
                    <option value={2}>Small</option>
                    <option value={4}>Standard</option>
                    <option value={6}>Large</option>
                    <option value={8}>Extra Large</option>
                  </select>
                </div>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700"
              >
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Privacy Footer */}
          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-center text-[11px] text-slate-500 lg:mt-auto">
            <ShieldCheck size={14} className="shrink-0 text-teal-600" />
            <span>
              QR generation happens locally in your browser. Nothing is uploaded.
            </span>
          </div>
        </section>

        {/* RIGHT BOX: Live Preview & Actions */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:col-span-4 xl:col-span-3">
          <div className="space-y-3">
            {/* Title */}
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <QrCode size={17} className="text-teal-600" />
                URL QR Generator
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Scan this code to visit your website
              </p>
            </div>

            {/* Preview Box */}
            <div className="flex min-h-[220px] items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 sm:min-h-[240px]">
              {loading ? (
                <div className="text-center">
                  <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-teal-600" />
                  <p className="mt-2.5 text-xs text-slate-500">
                    Generating QR code...
                  </p>
                </div>
              ) : qrImage ? (
                <div className="w-full text-center">
                  <img
                    src={qrImage}
                    alt="Generated website QR code"
                    className="mx-auto h-auto w-full max-w-[210px] rounded-lg bg-white p-2 shadow-sm"
                  />
                  <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-700">
                    <CheckCircle2 size={13} />
                    QR Code Ready
                  </div>
                </div>
              ) : (
                <div className="text-center">
                  <QrCode size={48} className="mx-auto text-slate-300" />
                  <p className="mt-2.5 text-xs font-semibold text-slate-500">
                    Your QR code will appear here
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Enter a valid website URL first.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Actions & Meta */}
          <div className="mt-4 space-y-2">
            <button
              type="button"
              onClick={handleDownload}
              disabled={!isValid}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              <Download size={16} />
              Download QR PNG
            </button>

            <button
              type="button"
              onClick={handleCopy}
              disabled={!isValid}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Copy size={14} />
              {copied ? "URL Copied!" : "Copy URL"}
            </button>

            <p className="pt-0.5 text-center text-[10px] text-slate-400">
              PNG format · {size} × {size}px
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
