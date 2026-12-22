"use client";

import { useState } from "react";
import {
  Contrast,
  Copy,
  RotateCcw,
  CheckCircle2,
  ShieldCheck,
  ArrowLeftRight,
  AlertCircle,
} from "lucide-react";

function normalizeHex(value: string): string | null {
  const hex = value.trim().replace(/^#/, "");

  if (/^[0-9a-fA-F]{3}$/.test(hex)) {
    return (
      "#" +
      hex
        .split("")
        .map((char) => char + char)
        .join("")
        .toUpperCase()
    );
  }

  if (/^[0-9a-fA-F]{6}$/.test(hex)) {
    return `#${hex.toUpperCase()}`;
  }

  return null;
}

function hexToRgb(hex: string) {
  const normalized = normalizeHex(hex);
  if (!normalized) return null;

  const value = normalized.slice(1);

  return {
    r: parseInt(value.slice(0, 2), 16),
    g: parseInt(value.slice(2, 4), 16),
    b: parseInt(value.slice(4, 6), 16),
  };
}

function getRelativeLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;

  const channels = [rgb.r, rgb.g, rgb.b].map((value) => {
    const normalized = value / 255;

    return normalized <= 0.04045
      ? normalized / 12.92
      : Math.pow((normalized + 0.055) / 1.055, 2.4);
  });

  return (
    0.2126 * channels[0] +
    0.7152 * channels[1] +
    0.0722 * channels[2]
  );
}

function getContrastRatio(foreground: string, background: string) {
  const foregroundLuminance = getRelativeLuminance(foreground);
  const backgroundLuminance = getRelativeLuminance(background);

  const lighter = Math.max(foregroundLuminance, backgroundLuminance);
  const darker = Math.min(foregroundLuminance, backgroundLuminance);

  return (lighter + 0.05) / (darker + 0.05);
}

function StatusBadge({
  label,
  passes,
  requirement,
}: {
  label: string;
  passes: boolean;
  requirement: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2.5">
      <div className="min-w-0">
        <p className="truncate text-xs font-bold text-slate-800">{label}</p>
        <p className="text-[10px] text-slate-400">Min {requirement}</p>
      </div>

      <span
        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
          passes
            ? "bg-teal-50 text-teal-700 ring-1 ring-teal-200/70"
            : "bg-rose-50 text-rose-700 ring-1 ring-rose-200/70"
        }`}
      >
        {passes ? "PASS" : "FAIL"}
      </span>
    </div>
  );
}

export default function ContrastCheckerWorkspace() {
  const [foreground, setForeground] = useState("#1E293B");
  const [background, setBackground] = useState("#FFFFFF");
  const [copied, setCopied] = useState(false);

  const validForeground = normalizeHex(foreground);
  const validBackground = normalizeHex(background);

  const isValid = Boolean(validForeground && validBackground);

  const ratio = isValid
    ? getContrastRatio(validForeground!, validBackground!)
    : 0;

  const roundedRatio = ratio.toFixed(2);

  const aaNormal = ratio >= 4.5;
  const aaLarge = ratio >= 3;
  const aaaNormal = ratio >= 7;
  const aaaLarge = ratio >= 4.5;

  const swapColors = () => {
    setForeground(background);
    setBackground(foreground);
    setCopied(false);
  };

  const handleReset = () => {
    setForeground("#1E293B");
    setBackground("#FFFFFF");
    setCopied(false);
  };

  const updateForeground = (value: string) => {
    setForeground(value.toUpperCase());
    setCopied(false);
  };

  const updateBackground = (value: string) => {
    setBackground(value.toUpperCase());
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!isValid) return;

    const css = `color: ${validForeground};\nbackground-color: ${validBackground};\n`;

    try {
      await navigator.clipboard.writeText(css);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const getRating = () => {
    if (ratio >= 7) {
      return {
        label: "Excellent",
        description: "Passes WCAG AAA for normal and large text.",
        color: "text-teal-700",
        background: "bg-teal-50",
      };
    }

    if (ratio >= 4.5) {
      return {
        label: "Good",
        description: "Passes WCAG AA normal and AAA large text.",
        color: "text-teal-700",
        background: "bg-teal-50",
      };
    }

    if (ratio >= 3) {
      return {
        label: "Limited",
        description: "Passes WCAG AA for large text only.",
        color: "text-amber-700",
        background: "bg-amber-50",
      };
    }

    return {
      label: "Poor",
      description: "Below WCAG AA text contrast thresholds.",
      color: "text-rose-700",
      background: "bg-rose-50",
    };
  };

  const rating = getRating();

  const presets = [
    { name: "Dark on White", foreground: "#1E293B", background: "#FFFFFF" },
    { name: "Black on Yellow", foreground: "#000000", background: "#FFFF00" },
    { name: "White on Teal", foreground: "#FFFFFF", background: "#0D9488" },
    { name: "Gray on White", foreground: "#94A3B8", background: "#FFFFFF" },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
      {/* Mobile-first 2-box grid — zero inner scrolling */}
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT BOX: Color Pickers, Preview & Presets */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5 lg:col-span-7">
          {/* Header */}
          <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3 sm:mb-4">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                Choose Your Colors
              </h2>
              <p className="text-[11px] text-slate-500 sm:text-xs">
                Select foreground text and background colors
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={swapColors}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 active:scale-95"
              >
                <ArrowLeftRight size={13} />
                <span className="hidden sm:inline">Swap</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 active:scale-95"
              >
                <RotateCcw size={13} />
                Reset
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {/* Foreground & Background Inputs Side-by-Side */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Foreground */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3">
                <label
                  htmlFor="contrast-foreground"
                  className="mb-2 block text-[11px] font-bold text-slate-700"
                >
                  Foreground / Text
                </label>

                <div className="flex items-center gap-2.5">
                  <input
                    id="contrast-foreground"
                    type="color"
                    value={validForeground ?? "#1E293B"}
                    onChange={(e) => updateForeground(e.target.value)}
                    className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border-0 bg-transparent p-0"
                  />

                  <input
                    type="text"
                    value={foreground}
                    onChange={(e) => updateForeground(e.target.value)}
                    placeholder="#1E293B"
                    maxLength={7}
                    aria-label="Foreground HEX value"
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm font-bold text-slate-800 outline-none focus:border-teal-500"
                  />
                </div>

                {!validForeground && (
                  <p className="mt-1.5 flex items-center gap-1 text-[11px] text-rose-600">
                    <AlertCircle size={13} />
                    Enter a valid HEX color.
                  </p>
                )}
              </div>

              {/* Background */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3">
                <label
                  htmlFor="contrast-background"
                  className="mb-2 block text-[11px] font-bold text-slate-700"
                >
                  Background Color
                </label>

                <div className="flex items-center gap-2.5">
                  <input
                    id="contrast-background"
                    type="color"
                    value={validBackground ?? "#FFFFFF"}
                    onChange={(e) => updateBackground(e.target.value)}
                    className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border-0 bg-transparent p-0"
                  />

                  <input
                    type="text"
                    value={background}
                    onChange={(e) => updateBackground(e.target.value)}
                    placeholder="#FFFFFF"
                    maxLength={7}
                    aria-label="Background HEX value"
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm font-bold text-slate-800 outline-none focus:border-teal-500"
                  />
                </div>

                {!validBackground && (
                  <p className="mt-1.5 flex items-center gap-1 text-[11px] text-rose-600">
                    <AlertCircle size={13} />
                    Enter a valid HEX color.
                  </p>
                )}
              </div>
            </div>

            {/* Live Text Preview */}
            <div>
              <p className="mb-1.5 text-[11px] font-semibold text-slate-700">
                Live Text Preview
              </p>

              <div
                className="space-y-2 rounded-xl border border-slate-200 p-4 transition-colors sm:p-5"
                style={{
                  color: validForeground ?? "#1E293B",
                  backgroundColor: validBackground ?? "#FFFFFF",
                }}
              >
                <p className="text-xl font-bold sm:text-2xl">
                  Large Heading Example
                </p>
                <p className="text-sm leading-relaxed">
                  This is normal paragraph text. The quick brown fox jumps over
                  the lazy dog to preview readability at body size.
                </p>
              </div>
            </div>

            {/* Presets */}
            <div className="border-t border-slate-100 pt-3.5">
              <p className="mb-2 text-[11px] font-semibold text-slate-700">
                Quick Combinations
              </p>

              <div className="grid grid-cols-2 gap-2">
                {presets.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => {
                      setForeground(preset.foreground);
                      setBackground(preset.background);
                      setCopied(false);
                    }}
                    className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-2.5 text-left transition hover:border-teal-300 hover:bg-slate-50 active:scale-[0.98]"
                  >
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-xs font-bold"
                      style={{
                        color: preset.foreground,
                        backgroundColor: preset.background,
                      }}
                    >
                      Aa
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-bold text-slate-700">
                        {preset.name}
                      </p>
                      <p className="truncate text-[10px] text-slate-400">
                        {preset.foreground} / {preset.background}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Privacy Footer */}
          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-center text-[11px] text-slate-500 lg:mt-auto">
            <ShieldCheck size={14} className="shrink-0 text-teal-600" />
            <span>
              All contrast calculations run locally in your browser.
            </span>
          </div>
        </section>

        {/* RIGHT BOX: Contrast Ratio & WCAG Results */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:col-span-5">
          <div className="space-y-3">
            {/* Title */}
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <Contrast size={17} className="text-teal-600" />
                Contrast Checker
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                WCAG 2.1 text contrast ratio & pass/fail checks
              </p>
            </div>

            {!isValid ? (
              <div className="flex min-h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
                <Contrast size={38} className="text-slate-300" />
                <p className="mt-2.5 text-xs font-semibold text-slate-600">
                  Enter valid colors
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  The contrast ratio will appear here.
                </p>
              </div>
            ) : (
              <>
                {/* Ratio Hero Card */}
                <div className="rounded-xl bg-slate-800 p-4 text-white">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] text-slate-300">
                      Contrast Ratio
                    </p>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${rating.background} ${rating.color}`}
                    >
                      {rating.label}
                    </span>
                  </div>

                  <p className="mt-1 text-4xl font-extrabold tabular-nums">
                    {roundedRatio}
                    <span className="ml-1 text-lg font-medium text-slate-400">
                      : 1
                    </span>
                  </p>

                  <p className="mt-1.5 text-[11px] text-slate-300">
                    {rating.description}
                  </p>
                </div>

                {/* 2x2 WCAG Results Grid */}
                <div>
                  <p className="mb-1.5 text-[11px] font-bold text-slate-700">
                    WCAG Accessibility Results
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <StatusBadge
                      label="AA Normal"
                      passes={aaNormal}
                      requirement="4.5:1"
                    />
                    <StatusBadge
                      label="AA Large"
                      passes={aaLarge}
                      requirement="3:1"
                    />
                    <StatusBadge
                      label="AAA Normal"
                      passes={aaaNormal}
                      requirement="7:1"
                    />
                    <StatusBadge
                      label="AAA Large"
                      passes={aaaLarge}
                      requirement="4.5:1"
                    />
                  </div>
                </div>

                {/* Threshold Guide */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-[10px] leading-relaxed text-slate-500">
                  <strong className="text-slate-700">Large text:</strong> at
                  least ~24px regular or ~18.67px bold. Passing contrast alone
                  does not cover every accessibility rule.
                </div>
              </>
            )}
          </div>

          {/* Copy Button */}
          <div className="mt-4">
            <button
              type="button"
              onClick={handleCopy}
              disabled={!isValid}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {copied ? <CheckCircle2 size={16} /> : <Copy size={15} />}
              {copied ? "CSS Copied!" : "Copy CSS Colors"}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
