"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  QrCode,
  Download,
  Copy,
  RotateCcw,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

type ErrorCorrection = "L" | "M" | "Q" | "H";

export default function QRCodeGeneratorWorkspace() {
  const [text, setText] = useState("https://example.com");
  const [foreground, setForeground] = useState("#1E293B");
  const [background, setBackground] = useState("#FFFFFF");
  const [errorCorrection, setErrorCorrection] =
    useState<ErrorCorrection>("M");
  const [size, setSize] = useState(300);
  const [margin, setMargin] = useState(4);

  const [qrImage, setQrImage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const generateQR = async () => {
      if (!text.trim()) {
        setQrImage("");
        setError("");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");
      setCopied(false);

      try {
        const dataUrl = await QRCode.toDataURL(text, {
          errorCorrectionLevel: errorCorrection,
          type: "image/png",
          width: size,
          margin,
          color: {
            dark: foreground,
            light: background,
          },
        });

        if (!cancelled) {
          setQrImage(dataUrl);
          setError("");
        }
      } catch {
        if (!cancelled) {
          setQrImage("");
          setError(
            "Unable to generate QR code. Try shorter text or different settings."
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
  }, [text, foreground, background, errorCorrection, size, margin]);

  const handleReset = () => {
    setText("https://example.com");
    setForeground("#1E293B");
    setBackground("#FFFFFF");
    setErrorCorrection("M");
    setSize(300);
    setMargin(4);
    setCopied(false);
    setError("");
  };

  const handleCopyText = async () => {
    if (!text.trim()) return;

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setError("");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Unable to copy text. Please copy it manually.");
    }
  };

  const handleDownload = () => {
    if (!qrImage) return;

    const link = document.createElement("a");
    link.href = qrImage;
    link.download = "ezlivo-qr-code.png";
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      {/* Natural height 2-box grid — zero inner scrolling */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT BOX: Content & Customization */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-8 xl:col-span-9">
          {/* Header */}
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-800">
                QR Code Content & Settings
              </h2>
              <p className="text-xs text-slate-500">
                Enter text or a URL and customize your QR code
              </p>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
            >
              <RotateCcw size={13} />
              Reset
            </button>
          </div>

          {/* Content Textarea */}
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="qr-content"
                className="text-[11px] font-semibold text-slate-700"
              >
                Your Content
              </label>
              <span className="text-[10px] text-slate-400">
                {text.length}/5000 characters
              </span>
            </div>

            <textarea
              id="qr-content"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Enter text, URL, email address..."
              rows={4}
              maxLength={5000}
              className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-colors focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-50"
            />
          </div>

          {/* Customization Controls */}
          <div className="mt-4 space-y-4 border-t border-slate-100 pt-4">
            <h3 className="text-xs font-bold text-slate-800">
              Customize QR Code
            </h3>

            {/* Colors */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="qr-foreground"
                  className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                >
                  QR Color
                </label>

                <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2">
                  <input
                    id="qr-foreground"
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
                  htmlFor="qr-background"
                  className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                >
                  Background Color
                </label>

                <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2">
                  <input
                    id="qr-background"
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

            {/* Size Slider */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="qr-size"
                  className="text-[11px] font-semibold text-slate-700"
                >
                  QR Code Size
                </label>
                <span className="text-xs font-bold text-teal-700">
                  {size}px
                </span>
              </div>

              <input
                id="qr-size"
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

            {/* Error Correction & Margin */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="qr-error"
                  className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                >
                  Error Correction
                </label>

                <select
                  id="qr-error"
                  value={errorCorrection}
                  onChange={(e) =>
                    setErrorCorrection(e.target.value as ErrorCorrection)
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 outline-none focus:border-teal-500"
                >
                  <option value="L">Low (L) — 7%</option>
                  <option value="M">Medium (M) — 15%</option>
                  <option value="Q">Quartile (Q) — 25%</option>
                  <option value="H">High (H) — 30%</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="qr-margin"
                  className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                >
                  Quiet Zone / Margin
                </label>

                <select
                  id="qr-margin"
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
              className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              {error}
            </div>
          )}

          {/* Privacy Footer */}
          <div className="mt-auto flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <ShieldCheck size={14} className="text-teal-600" />
            <span>
              QR codes are generated locally in your browser. Nothing is uploaded.
            </span>
          </div>
        </section>

        {/* RIGHT BOX: Live Preview & Actions */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 xl:col-span-3">
          <div className="space-y-3">
            {/* Title */}
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <QrCode size={17} className="text-teal-600" />
                QR Code Generator
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Live preview & instant PNG download
              </p>
            </div>

            {/* Preview Box */}
            <div className="flex min-h-[240px] items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4">
              {loading ? (
                <div className="text-center">
                  <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-teal-600" />
                  <p className="mt-2.5 text-xs text-slate-500">
                    Generating QR code...
                  </p>
                </div>
              ) : qrImage ? (
                <img
                  src={qrImage}
                  alt="Generated QR code"
                  className="h-auto w-full max-w-[220px] rounded-lg bg-white p-2 shadow-sm"
                />
              ) : (
                <div className="text-center">
                  <QrCode size={52} className="mx-auto text-slate-300" />
                  <p className="mt-2 text-xs text-slate-400">
                    Enter content to generate your QR code.
                  </p>
                </div>
              )}
            </div>

            {copied && (
              <p
                role="status"
                className="flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-[11px] text-teal-700"
              >
                <CheckCircle2 size={13} className="shrink-0" />
                Content copied to clipboard.
              </p>
            )}
          </div>

          {/* Actions & Meta */}
          <div className="mt-4 space-y-2">
            <button
              type="button"
              onClick={handleDownload}
              disabled={!qrImage || loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              <Download size={16} />
              Download PNG
            </button>

            <button
              type="button"
              onClick={handleCopyText}
              disabled={!text.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Copy size={14} />
              {copied ? "Text Copied!" : "Copy Content"}
            </button>

            <p className="pt-1 text-center text-[10px] text-slate-400">
              PNG format · {size} × {size}px · Level {errorCorrection}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
