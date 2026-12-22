"use client";

import { useState } from "react";
import {
  Palette,
  Copy,
  RotateCcw,
  Check,
  Shuffle,
  Download,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

type Harmony =
  | "complementary"
  | "analogous"
  | "triadic"
  | "split"
  | "tetradic"
  | "monochromatic";

interface PaletteColor {
  hex: string;
  name: string;
}

const harmonyOptions: {
  value: Harmony;
  label: string;
  description: string;
}[] = [
  {
    value: "complementary",
    label: "Complementary",
    description: "Two contrasting colors opposite each other on the wheel.",
  },
  {
    value: "analogous",
    label: "Analogous",
    description: "Five neighboring colors for a harmonious look.",
  },
  {
    value: "triadic",
    label: "Triadic",
    description: "Three balanced colors evenly spaced around the wheel.",
  },
  {
    value: "split",
    label: "Split Complementary",
    description: "A base color paired with two neighboring complements.",
  },
  {
    value: "tetradic",
    label: "Tetradic",
    description: "Four colors arranged in two complementary pairs.",
  },
  {
    value: "monochromatic",
    label: "Monochromatic",
    description: "Different lightness levels of the same base hue.",
  },
];

const harmonyOffsets: Record<Exclude<Harmony, "monochromatic">, number[]> = {
  complementary: [0, 180],
  analogous: [-40, -20, 0, 20, 40],
  triadic: [0, 120, 240],
  split: [0, 150, 210],
  tetradic: [0, 90, 180, 270],
};

const presetColors = [
  "#0D9488",
  "#6366F1",
  "#F97316",
  "#E11D48",
  "#16A34A",
  "#8B5CF6",
  "#0891B2",
  "#CA8A04",
];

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

function hexToHsl(hex: string) {
  const normalized = normalizeHex(hex);
  if (!normalized) return null;

  const value = normalized.slice(1);
  const r = parseInt(value.slice(0, 2), 16) / 255;
  const g = parseInt(value.slice(2, 4), 16) / 255;
  const b = parseInt(value.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  let h = 0;
  let s = 0;

  const l = (max + min) / 2;

  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1));

    if (max === r) {
      h = ((g - b) / delta) % 6;
    } else if (max === g) {
      h = (b - r) / delta + 2;
    } else {
      h = (r - g) / delta + 4;
    }

    h *= 60;
    if (h < 0) h += 360;
  }

  return { h, s: s * 100, l: l * 100 };
}

function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const saturation = Math.max(0, Math.min(100, s)) / 100;
  const lightness = Math.max(0, Math.min(100, l)) / 100;

  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const x = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lightness - chroma / 2;

  let r = 0;
  let g = 0;
  let b = 0;

  if (hue < 60) {
    r = chroma;
    g = x;
  } else if (hue < 120) {
    r = x;
    g = chroma;
  } else if (hue < 180) {
    g = chroma;
    b = x;
  } else if (hue < 240) {
    g = x;
    b = chroma;
  } else if (hue < 300) {
    r = x;
    b = chroma;
  } else {
    r = chroma;
    b = x;
  }

  const toHex = (channel: number) =>
    Math.round((channel + m) * 255)
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function getRGB(hex: string) {
  const normalized = normalizeHex(hex);
  if (!normalized) return "";

  const value = normalized.slice(1);
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);

  return `${r}, ${g}, ${b}`;
}

function generatePalette(baseColor: string, harmony: Harmony): PaletteColor[] {
  const base = hexToHsl(baseColor);
  if (!base) return [];

  if (harmony === "monochromatic") {
    const variations = [
      { l: 22, s: base.s },
      { l: 38, s: base.s },
      { l: 52, s: base.s },
      { l: 68, s: base.s },
      { l: 84, s: base.s },
    ];

    return variations.map((variation, index) => ({
      hex: hslToHex(base.h, variation.s, variation.l),
      name: `Shade ${index + 1}`,
    }));
  }

  const offsets = harmonyOffsets[harmony];

  return offsets.map((offset, index) => ({
    hex: hslToHex(base.h + offset, base.s, base.l),
    name: `Color ${index + 1}`,
  }));
}

export default function PaletteGeneratorWorkspace() {
  const [baseColor, setBaseColor] = useState("#0D9488");
  const [hexInput, setHexInput] = useState("#0D9488");
  const [harmony, setHarmony] = useState<Harmony>("analogous");
  const [copied, setCopied] = useState("");

  const normalizedBase = normalizeHex(baseColor);
  const palette = normalizedBase ? generatePalette(normalizedBase, harmony) : [];

  const selectedHarmony = harmonyOptions.find(
    (option) => option.value === harmony
  );

  const handleColorChange = (value: string) => {
    const normalized = normalizeHex(value);
    setHexInput(value.toUpperCase());
    setCopied("");

    if (normalized) {
      setBaseColor(normalized);
    }
  };

  const handleReset = () => {
    setBaseColor("#0D9488");
    setHexInput("#0D9488");
    setHarmony("analogous");
    setCopied("");
  };

  const handleRandom = () => {
    const values = new Uint8Array(3);
    crypto.getRandomValues(values);

    const randomHex =
      "#" +
      Array.from(values)
        .map((value) => value.toString(16).padStart(2, "0"))
        .join("")
        .toUpperCase();

    setBaseColor(randomHex);
    setHexInput(randomHex);
    setCopied("");
  };

  const handleCopy = async (value: string, type: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(type);
      window.setTimeout(() => setCopied(""), 2000);
    } catch {
      setCopied("");
    }
  };

  const cssContent = `:root {\n${palette
    .map((color, index) => `  --palette-${index + 1}: ${color.hex};`)
    .join("\n")}\n}`;

  const handleDownload = () => {
    const blob = new Blob([cssContent], {
      type: "text/css;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "utlivo-color-palette.css";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleCopyAll = () => {
    const content = palette.map((color) => color.hex).join(", ");
    handleCopy(content, "all");
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
      {/* Mobile-first 2-box grid — zero inner scrolling */}
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT BOX: Controls & Generated Swatches */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5 lg:col-span-8">
          {/* Header */}
          <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3 sm:mb-4">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                Base Color & Harmony
              </h2>
              <p className="text-[11px] text-slate-500 sm:text-xs">
                Pick a base color and relationship to generate a palette
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={handleRandom}
                className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-2 text-xs font-semibold text-teal-700 transition-colors hover:bg-teal-100 active:scale-95"
              >
                <Shuffle size={13} />
                <span className="hidden sm:inline">Random</span>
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
            {/* Base Color & Harmony Side-by-Side */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Base Color */}
              <div>
                <label
                  htmlFor="palette-base-hex"
                  className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                >
                  Base Color (HEX)
                </label>

                <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 focus-within:border-teal-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-teal-50">
                  <input
                    type="color"
                    value={normalizedBase ?? "#0D9488"}
                    onChange={(e) => handleColorChange(e.target.value)}
                    aria-label="Choose base color"
                    className="h-9 w-11 shrink-0 cursor-pointer rounded-lg border-0 bg-transparent p-0"
                  />
                  <input
                    id="palette-base-hex"
                    type="text"
                    value={hexInput}
                    onChange={(e) => handleColorChange(e.target.value)}
                    maxLength={7}
                    placeholder="#0D9488"
                    className="min-w-0 flex-1 bg-transparent font-mono text-sm font-bold text-slate-800 outline-none"
                  />
                </div>

                {!normalizedBase && (
                  <p className="mt-1 text-[11px] text-rose-600">
                    Enter a valid 3-digit or 6-digit HEX color.
                  </p>
                )}

                {/* Preset Swatches */}
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  {presetColors.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleColorChange(preset)}
                      title={preset}
                      aria-label={`Use preset color ${preset}`}
                      className={`h-6 w-6 rounded-full border-2 transition-transform hover:scale-110 active:scale-95 ${
                        normalizedBase === preset
                          ? "border-slate-800 ring-2 ring-slate-200"
                          : "border-white shadow-sm"
                      }`}
                      style={{ backgroundColor: preset }}
                    />
                  ))}
                </div>
              </div>

              {/* Harmony Type */}
              <div>
                <label
                  htmlFor="palette-harmony"
                  className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                >
                  Color Harmony
                </label>

                <select
                  id="palette-harmony"
                  value={harmony}
                  onChange={(e) => {
                    setHarmony(e.target.value as Harmony);
                    setCopied("");
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-teal-500"
                >
                  {harmonyOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>

                <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                  {selectedHarmony?.description}
                </p>
              </div>
            </div>

            {/* Generated Palette Swatches */}
            <div className="border-t border-slate-100 pt-4">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles size={15} className="text-teal-600" />
                  <h3 className="text-xs font-bold text-slate-800">
                    Generated Palette ({palette.length} colors)
                  </h3>
                </div>
                <span className="text-[11px] text-slate-400">
                  {selectedHarmony?.label}
                </span>
              </div>

              {!normalizedBase ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
                  Enter a valid base color to generate a palette.
                </div>
              ) : (
                <div
                  className={`grid grid-cols-2 gap-2.5 ${
                    palette.length === 2
                      ? "sm:grid-cols-2"
                      : palette.length === 3
                        ? "sm:grid-cols-3"
                        : palette.length === 4
                          ? "sm:grid-cols-4"
                          : "sm:grid-cols-5"
                  }`}
                >
                  {palette.map((color, index) => (
                    <div
                      key={`${harmony}-${index}`}
                      className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50/40"
                    >
                      <div
                        className="h-24 w-full sm:h-28"
                        style={{ backgroundColor: color.hex }}
                      />

                      <div className="space-y-1.5 p-2.5">
                        <p className="text-[10px] font-semibold text-slate-400">
                          {color.name}
                        </p>
                        <p className="font-mono text-xs font-extrabold text-slate-800">
                          {color.hex}
                        </p>
                        <p className="truncate text-[10px] text-slate-500">
                          RGB: {getRGB(color.hex)}
                        </p>

                        <button
                          type="button"
                          onClick={() => handleCopy(color.hex, `color-${index}`)}
                          className="mt-1 flex w-full items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 active:scale-95"
                        >
                          {copied === `color-${index}` ? (
                            <>
                              <Check size={12} className="text-teal-600" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy size={12} />
                              Copy
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Privacy Footer */}
          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-center text-[11px] text-slate-500 lg:mt-auto">
            <ShieldCheck size={14} className="shrink-0 text-teal-600" />
            <span>
              All color calculations run locally in your browser.
            </span>
          </div>
        </section>

        {/* RIGHT BOX: Palette Strip & CSS Export */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:col-span-4">
          <div className="space-y-3">
            {/* Title */}
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <Palette size={17} className="text-teal-600" />
                Palette Generator
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Preview strip & export as CSS variables
              </p>
            </div>

            {normalizedBase && (
              <>
                {/* Palette Strip */}
                <div>
                  <p className="mb-1.5 text-[11px] font-bold text-slate-700">
                    Palette Strip
                  </p>
                  <div className="flex h-16 overflow-hidden rounded-xl border border-slate-200">
                    {palette.map((color, index) => (
                      <div
                        key={index}
                        className="h-full flex-1"
                        title={color.hex}
                        style={{ backgroundColor: color.hex }}
                      />
                    ))}
                  </div>
                </div>

                {/* CSS Variables */}
                <div>
                  <p className="mb-1.5 text-[11px] font-bold text-slate-700">
                    CSS Variables
                  </p>
                  <pre className="overflow-x-auto rounded-xl bg-slate-900 px-3.5 py-3 text-xs leading-6 text-teal-300">
                    <code>{cssContent}</code>
                  </pre>
                </div>
              </>
            )}
          </div>

          {/* Export Actions */}
          <div className="mt-4 space-y-2">
            <button
              type="button"
              onClick={handleCopyAll}
              disabled={!normalizedBase}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {copied === "all" ? <Check size={16} /> : <Copy size={15} />}
              {copied === "all" ? "Copied All HEX!" : "Copy All HEX"}
            </button>

            <button
              type="button"
              onClick={handleDownload}
              disabled={!normalizedBase}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download size={14} />
              Download CSS
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
