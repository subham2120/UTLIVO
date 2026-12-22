"use client";

import { useState } from "react";
import {
  Palette,
  Copy,
  RotateCcw,
  Check,
  Pipette,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";

function normalizeHex(value: string): string | null {
  const raw = value.trim().replace(/^#/, "");

  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    return (
      "#" +
      raw
        .split("")
        .map((char) => char + char)
        .join("")
        .toUpperCase()
    );
  }

  if (/^[0-9a-fA-F]{6}$/.test(raw)) {
    return `#${raw.toUpperCase()}`;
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

function rgbToHsl(r: number, g: number, b: number) {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;

  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);

  let h = 0;
  let s = 0;

  const l = (max + min) / 2;
  const delta = max - min;

  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1));

    switch (max) {
      case red:
        h = ((green - blue) / delta) % 6;
        break;
      case green:
        h = (blue - red) / delta + 2;
        break;
      default:
        h = (red - green) / delta + 4;
    }

    h *= 60;
    if (h < 0) h += 360;
  }

  return {
    h: Math.round(h),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export default function ColorPickerWorkspace() {
  const [hexInput, setHexInput] = useState("#0D9488");
  const [copied, setCopied] = useState("");

  const normalizedHex = normalizeHex(hexInput);
  const rgb = normalizedHex ? hexToRgb(normalizedHex) : null;
  const hsl = rgb ? rgbToHsl(rgb.r, rgb.g, rgb.b) : null;

  const isValid = Boolean(normalizedHex && rgb && hsl);

  const updateColor = (value: string) => {
    setHexInput(value.toUpperCase());
    setCopied("");
  };

  const copyValue = async (value: string, type: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(type);
      window.setTimeout(() => setCopied(""), 2000);
    } catch {
      setCopied("");
    }
  };

  const handleReset = () => {
    setHexInput("#0D9488");
    setCopied("");
  };

  const handleRandomColor = () => {
    const values = new Uint8Array(3);
    crypto.getRandomValues(values);

    const randomHex =
      "#" +
      Array.from(values)
        .map((value) => value.toString(16).padStart(2, "0"))
        .join("")
        .toUpperCase();

    updateColor(randomHex);
  };

  const formats = isValid
    ? [
        {
          name: "HEX",
          value: normalizedHex!,
          description: "Hexadecimal code",
          key: "hex",
        },
        {
          name: "RGB",
          value: `rgb(${rgb!.r}, ${rgb!.g}, ${rgb!.b})`,
          description: "Red, Green, Blue",
          key: "rgb",
        },
        {
          name: "HSL",
          value: `hsl(${hsl!.h}, ${hsl!.s}%, ${hsl!.l}%)`,
          description: "Hue, Saturation, Lightness",
          key: "hsl",
        },
      ]
    : [];

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
      {/* Mobile-first 2-box grid — zero inner scrolling */}
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT BOX: Color Preview & Picker Controls */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5 lg:col-span-7">
          {/* Header */}
          <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3 sm:mb-4">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                Choose Your Color
              </h2>
              <p className="text-[11px] text-slate-500 sm:text-xs">
                Use the color picker or enter a HEX value manually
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
            {/* Large Color Preview */}
            <div
              className="flex min-h-[190px] items-center justify-center overflow-hidden rounded-xl border border-slate-200 p-5 transition-colors sm:min-h-[220px]"
              style={{
                backgroundColor: normalizedHex ?? "#F8FAFC",
              }}
            >
              <div className="rounded-xl bg-white/90 px-4 py-2.5 text-center shadow-sm backdrop-blur">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Selected Color
                </p>
                <p className="mt-0.5 font-mono text-xl font-extrabold tracking-wide text-slate-800 sm:text-2xl">
                  {normalizedHex ?? "Invalid HEX"}
                </p>
              </div>
            </div>

            {/* Native Picker + HEX Input Side-by-Side */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Native Color Picker */}
              <div>
                <label
                  htmlFor="native-color-picker"
                  className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                >
                  Color Spectrum
                </label>

                <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2">
                  <input
                    id="native-color-picker"
                    type="color"
                    value={normalizedHex ?? "#0D9488"}
                    onChange={(e) => updateColor(e.target.value)}
                    className="h-9 w-12 shrink-0 cursor-pointer rounded-lg border-0 bg-transparent p-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-slate-700">
                      System Picker
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Tap to pick any color
                    </p>
                  </div>
                  <Pipette size={17} className="shrink-0 text-teal-600" />
                </div>
              </div>

              {/* HEX Input */}
              <div>
                <label
                  htmlFor="hex-input"
                  className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                >
                  HEX Color Code
                </label>

                <div className="flex h-[54px] overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 focus-within:border-teal-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-teal-50">
                  <span className="flex items-center border-r border-slate-200 bg-slate-100/70 px-3.5 text-sm font-bold text-slate-500">
                    #
                  </span>

                  <input
                    id="hex-input"
                    type="text"
                    value={hexInput.replace(/^#/, "")}
                    onChange={(e) => {
                      setHexInput("#" + e.target.value.replace(/^#/, ""));
                      setCopied("");
                    }}
                    onBlur={() => {
                      if (normalizedHex) {
                        setHexInput(normalizedHex);
                      }
                    }}
                    placeholder="0D9488"
                    maxLength={7}
                    className="w-full bg-transparent px-3 font-mono text-sm font-bold text-slate-800 outline-none"
                  />
                </div>
              </div>
            </div>

            {!isValid && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
              >
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <span>
                  Enter a valid 3-digit or 6-digit hexadecimal color code.
                </span>
              </div>
            )}

            {/* Random Color Button */}
            <button
              type="button"
              onClick={handleRandomColor}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-bold text-teal-700 transition-colors hover:bg-teal-100 active:scale-[0.99]"
            >
              <Palette size={16} />
              Generate Random Color
            </button>
          </div>

          {/* Privacy Footer */}
          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-center text-[11px] text-slate-500 lg:mt-auto">
            <ShieldCheck size={14} className="shrink-0 text-teal-600" />
            <span>
              All color conversions run locally in your browser.
            </span>
          </div>
        </section>

        {/* RIGHT BOX: Color Values & RGB Breakdown */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:col-span-5">
          <div className="space-y-3">
            {/* Title */}
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <Palette size={17} className="text-teal-600" />
                Color Picker
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Copy HEX, RGB & HSL values instantly
              </p>
            </div>

            {/* Formats List */}
            {isValid ? (
              <div className="space-y-2.5">
                {formats.map((format) => (
                  <div
                    key={format.key}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-slate-800">
                          {format.name}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {format.description}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => copyValue(format.value, format.key)}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 active:scale-95"
                      >
                        {copied === format.key ? (
                          <>
                            <Check size={13} className="text-teal-600" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy size={13} />
                            Copy
                          </>
                        )}
                      </button>
                    </div>

                    <div className="mt-2 break-all rounded-lg border border-slate-200/80 bg-white px-3 py-2 font-mono text-xs font-semibold text-slate-700">
                      {format.value}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
                <Palette size={34} className="mx-auto text-slate-300" />
                <p className="mt-2.5 text-xs font-semibold text-slate-500">
                  Color values will appear here.
                </p>
              </div>
            )}
          </div>

          {/* RGB Breakdown */}
          {rgb && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
              <h3 className="mb-2.5 text-[11px] font-bold text-slate-700">
                RGB Breakdown
              </h3>

              <div className="space-y-2.5">
                {[
                  { label: "Red", value: rgb.r, bar: "bg-rose-500" },
                  { label: "Green", value: rgb.g, bar: "bg-emerald-500" },
                  { label: "Blue", value: rgb.b, bar: "bg-sky-500" },
                ].map((channel) => (
                  <div key={channel.label}>
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="font-medium text-slate-500">
                        {channel.label}
                      </span>
                      <span className="font-bold tabular-nums text-slate-700">
                        {channel.value}
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-slate-200/70">
                      <div
                        className={`h-full rounded-full transition-all ${channel.bar}`}
                        style={{
                          width: `${(channel.value / 255) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
