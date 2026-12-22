"use client";

import { useState } from "react";
import {
  Palette,
  Copy,
  RotateCcw,
  Check,
  Plus,
  Trash2,
  Download,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";

type GradientType = "linear" | "radial";

interface ColorStop {
  id: number;
  color: string;
  position: number;
}

const initialColors: ColorStop[] = [
  { id: 1, color: "#0D9488", position: 0 },
  { id: 2, color: "#334155", position: 100 },
];

const presets = [
  { name: "Ocean", colors: ["#0D9488", "#2563EB"], angle: 120 },
  { name: "Sunset", colors: ["#F97316", "#EC4899", "#8B5CF6"], angle: 120 },
  { name: "Purple", colors: ["#7C3AED", "#DB2777"], angle: 135 },
  { name: "Forest", colors: ["#14532D", "#0D9488"], angle: 120 },
  { name: "Fire", colors: ["#EF4444", "#F97316", "#FACC15"], angle: 90 },
  { name: "Midnight", colors: ["#0F172A", "#312E81", "#581C87"], angle: 135 },
];

export default function GradientGeneratorWorkspace() {
  const [gradientType, setGradientType] = useState<GradientType>("linear");
  const [angle, setAngle] = useState(135);
  const [colors, setColors] = useState<ColorStop[]>(initialColors);
  const [nextId, setNextId] = useState(3);
  const [copied, setCopied] = useState(false);

  const sortedColors = [...colors].sort((a, b) => a.position - b.position);

  const colorStops = sortedColors
    .map((stop) => `${stop.color} ${stop.position}%`)
    .join(", ");

  const gradientValue =
    gradientType === "linear"
      ? `linear-gradient(${angle}deg, ${colorStops})`
      : `radial-gradient(circle, ${colorStops})`;

  const cssCode = `background: ${gradientValue};`;

  const updateColor = (id: number, color: string) => {
    setColors((current) =>
      current.map((stop) => (stop.id === id ? { ...stop, color } : stop))
    );
    setCopied(false);
  };

  const updatePosition = (id: number, position: number) => {
    setColors((current) =>
      current.map((stop) => (stop.id === id ? { ...stop, position } : stop))
    );
    setCopied(false);
  };

  const addColorStop = () => {
    if (colors.length >= 5) return;

    const newStop: ColorStop = {
      id: nextId,
      color: "#14B8A6",
      position: 50,
    };

    setColors((current) => [...current, newStop]);
    setNextId((current) => current + 1);
    setCopied(false);
  };

  const removeColorStop = (id: number) => {
    if (colors.length <= 2) return;

    setColors((current) => current.filter((stop) => stop.id !== id));
    setCopied(false);
  };

  const applyPreset = (preset: (typeof presets)[number]) => {
    const newColors = preset.colors.map((color, index) => ({
      id: index + 1,
      color,
      position: Math.round((index / (preset.colors.length - 1)) * 100),
    }));

    setColors(newColors);
    setNextId(newColors.length + 1);
    setAngle(preset.angle);
    setGradientType("linear");
    setCopied(false);
  };

  const handleReset = () => {
    setGradientType("linear");
    setAngle(135);
    setColors(initialColors);
    setNextId(3);
    setCopied(false);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cssCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const cssContent = `.gradient-background {\n  ${cssCode}\n}\n`;

    const blob = new Blob([cssContent], {
      type: "text/css;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "utlivo-gradient.css";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
      {/* Mobile-first 2-box grid — zero inner scrolling */}
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT BOX: Presets & Gradient Controls */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5 lg:col-span-7">
          {/* Header */}
          <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3 sm:mb-4">
            <div className="flex min-w-0 items-center gap-2">
              <SlidersHorizontal size={16} className="shrink-0 text-teal-600" />
              <div className="min-w-0">
                <h2 className="truncate text-sm font-bold text-slate-800">
                  Gradient Settings
                </h2>
                <p className="text-[11px] text-slate-500 sm:text-xs">
                  Pick a preset or customize type, angle & stops
                </p>
              </div>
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
            {/* Compact Presets */}
            <div>
              <p className="mb-2 text-[11px] font-semibold text-slate-700">
                Quick Presets
              </p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {presets.map((preset) => {
                  const preview = `linear-gradient(${preset.angle}deg, ${preset.colors.join(", ")})`;

                  return (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => applyPreset(preset)}
                      className="overflow-hidden rounded-xl border border-slate-200 text-left transition hover:border-teal-400 active:scale-[0.98]"
                    >
                      <div
                        className="h-9 w-full"
                        style={{ background: preview }}
                      />
                      <p className="truncate px-2 py-1 text-center text-[10px] font-semibold text-slate-700">
                        {preset.name}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Type Toggle & Angle */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-end">
              <div>
                <p className="mb-1.5 text-[11px] font-semibold text-slate-700">
                  Gradient Type
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setGradientType("linear");
                      setCopied(false);
                    }}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                      gradientType === "linear"
                        ? "border-teal-400 bg-teal-50 text-teal-700"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    Linear
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGradientType("radial");
                      setCopied(false);
                    }}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                      gradientType === "radial"
                        ? "border-teal-400 bg-teal-50 text-teal-700"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    Radial
                  </button>
                </div>
              </div>

              {gradientType === "linear" && (
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="gradient-angle"
                      className="text-[11px] font-semibold text-slate-700"
                    >
                      Angle
                    </label>
                    <span className="text-xs font-bold tabular-nums text-teal-700">
                      {angle}°
                    </span>
                  </div>
                  <input
                    id="gradient-angle"
                    type="range"
                    min="0"
                    max="360"
                    step="1"
                    value={angle}
                    onChange={(e) => {
                      setAngle(Number(e.target.value));
                      setCopied(false);
                    }}
                    className="w-full accent-teal-600"
                  />
                </div>
              )}
            </div>

            {/* Color Stops */}
            <div className="border-t border-slate-100 pt-4">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-slate-800">
                    Color Stops ({colors.length}/5)
                  </h3>
                  <p className="text-[10px] text-slate-400">
                    Add between 2 and 5 colors
                  </p>
                </div>

                <button
                  type="button"
                  onClick={addColorStop}
                  disabled={colors.length >= 5}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-[11px] font-bold text-teal-700 transition hover:bg-teal-100 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus size={13} />
                  Add Stop
                </button>
              </div>

              <div className="space-y-2.5">
                {sortedColors.map((stop, index) => (
                  <div
                    key={stop.id}
                    className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 sm:flex-nowrap"
                  >
                    <div className="flex shrink-0 items-center gap-2">
                      <input
                        type="color"
                        value={stop.color}
                        onChange={(e) =>
                          updateColor(stop.id, e.target.value.toUpperCase())
                        }
                        aria-label={`Color for stop ${index + 1}`}
                        className="h-9 w-11 cursor-pointer rounded-lg border-0 bg-transparent p-0"
                      />
                      <span className="w-16 font-mono text-xs font-bold text-slate-700">
                        {stop.color}
                      </span>
                    </div>

                    <div className="min-w-[120px] flex-1">
                      <div className="mb-1 flex justify-between text-[10px]">
                        <span className="text-slate-400">
                          Stop {index + 1}
                        </span>
                        <span className="font-bold tabular-nums text-teal-700">
                          {stop.position}%
                        </span>
                      </div>
                      <input
                        id={`stop-position-${stop.id}`}
                        type="range"
                        min="0"
                        max="100"
                        step="1"
                        value={stop.position}
                        onChange={(e) =>
                          updatePosition(stop.id, Number(e.target.value))
                        }
                        aria-label={`Position for stop ${index + 1}`}
                        className="w-full accent-teal-600"
                      />
                    </div>

                    {colors.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeColorStop(stop.id)}
                        aria-label={`Remove color stop ${index + 1}`}
                        className="shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Privacy Footer */}
          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-center text-[11px] text-slate-500 lg:mt-auto">
            <ShieldCheck size={14} className="shrink-0 text-teal-600" />
            <span>
              Gradients are generated locally in your browser. Nothing is uploaded.
            </span>
          </div>
        </section>

        {/* RIGHT BOX: Live Preview & CSS Export */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:col-span-5">
          <div className="space-y-3">
            {/* Title */}
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <Palette size={17} className="text-teal-600" />
                Gradient Generator
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Live preview & ready-to-paste CSS code
              </p>
            </div>

            {/* Live Preview */}
            <div
              className="flex min-h-[200px] items-center justify-center rounded-xl border border-slate-200 p-5 sm:min-h-[240px]"
              style={{ background: gradientValue }}
            >
              <div className="rounded-xl bg-white/85 px-4 py-2 text-center shadow-sm backdrop-blur-sm">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {gradientType === "linear"
                    ? `Linear · ${angle}°`
                    : "Radial · Circle"}
                </p>
                <p className="mt-0.5 text-xs font-extrabold text-slate-800">
                  UTLIVO
                </p>
              </div>
            </div>

            {/* Generated CSS */}
            <div>
              <p className="mb-1.5 text-[11px] font-bold text-slate-700">
                Generated CSS
              </p>
              <pre className="overflow-x-auto rounded-xl bg-slate-900 px-3.5 py-3 text-xs leading-6 text-teal-300">
                <code>{`.gradient-background {\n  ${cssCode}\n}`}</code>
              </pre>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-4 space-y-2">
            <button
              type="button"
              onClick={handleCopy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 active:scale-[0.99]"
            >
              {copied ? <Check size={16} /> : <Copy size={15} />}
              {copied ? "CSS Copied!" : "Copy CSS"}
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 active:scale-[0.99]"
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
