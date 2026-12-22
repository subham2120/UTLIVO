"use client";

import { useState } from "react";
import {
  ArrowRightLeft,
  Copy,
  RotateCcw,
  Check,
  Palette,
  Pipette,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";

function convertHexToRgb(value: string) {
  let hex = value.trim().replace(/^#/, "");

  if (/^[0-9a-fA-F]{3}$/.test(hex)) {
    hex = hex
      .split("")
      .map((char) => char + char)
      .join("");
  }

  if (!/^[0-9a-fA-F]{6}$/.test(hex)) {
    return null;
  }

  const normalizedHex = `#${hex.toUpperCase()}`;

  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);

  return {
    hex: normalizedHex,
    r,
    g,
    b,
    rgb: `rgb(${r}, ${g}, ${b})`,
  };
}

export default function HEXToRGBWorkspace() {
  const [hexInput, setHexInput] = useState("#0D9488");
  const [copied, setCopied] = useState("");

  const result = convertHexToRgb(hexInput);
  const isValid = Boolean(result);

  const handleReset = () => {
    setHexInput("#0D9488");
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

  const channels = result
    ? [
        {
          name: "Red",
          value: result.r,
          hex: result.r.toString(16).padStart(2, "0").toUpperCase(),
          bar: "bg-rose-500",
        },
        {
          name: "Green",
          value: result.g,
          hex: result.g.toString(16).padStart(2, "0").toUpperCase(),
          bar: "bg-emerald-500",
        },
        {
          name: "Blue",
          value: result.b,
          hex: result.b.toString(16).padStart(2, "0").toUpperCase(),
          bar: "bg-sky-500",
        },
      ]
    : [];

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
      {/* Mobile-first 2-box grid — zero inner scrolling */}
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT BOX: HEX Input & Preview */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5 lg:col-span-7">
          {/* Header */}
          <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3 sm:mb-4">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                HEX Color Input
              </h2>
              <p className="text-[11px] text-slate-500 sm:text-xs">
                Enter a 3-digit or 6-digit hexadecimal color code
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
            {/* Color Preview */}
            <div
              className="flex min-h-[190px] items-center justify-center rounded-xl border border-slate-200 p-5 transition-colors sm:min-h-[230px]"
              style={{
                backgroundColor: result?.hex ?? "#F8FAFC",
              }}
            >
              <div className="rounded-xl bg-white/90 px-4 py-2.5 text-center shadow-sm backdrop-blur">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Selected Color
                </p>
                <p className="mt-0.5 font-mono text-xl font-extrabold tracking-wide text-slate-800 sm:text-2xl">
                  {result?.hex ?? "Invalid HEX"}
                </p>
              </div>
            </div>

            {/* HEX Input & Native Picker Side-by-Side */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* HEX Input */}
              <div>
                <label
                  htmlFor="hex-rgb-input"
                  className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                >
                  Hexadecimal Color
                </label>

                <div className="flex h-[54px] overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 focus-within:border-teal-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-teal-50">
                  <span className="flex items-center border-r border-slate-200 bg-slate-100/70 px-3.5 text-sm font-bold text-slate-500">
                    #
                  </span>

                  <input
                    id="hex-rgb-input"
                    type="text"
                    value={hexInput.replace(/^#/, "")}
                    onChange={(e) => {
                      setHexInput(e.target.value.replace(/^#/, ""));
                      setCopied("");
                    }}
                    placeholder="0D9488"
                    maxLength={6}
                    className="w-full bg-transparent px-3 font-mono text-sm font-bold text-slate-800 outline-none"
                  />
                </div>

                <p className="mt-1 text-[10px] text-slate-400">
                  Example: 0D9488, FF5733 or FFF
                </p>
              </div>

              {/* Native Picker */}
              <div>
                <label
                  htmlFor="hex-native-picker"
                  className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                >
                  Pick a Color
                </label>

                <div className="flex h-[54px] items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3">
                  <input
                    id="hex-native-picker"
                    type="color"
                    value={result?.hex ?? "#0D9488"}
                    onChange={(e) => {
                      setHexInput(e.target.value);
                      setCopied("");
                    }}
                    className="h-9 w-12 shrink-0 cursor-pointer rounded-lg border-0 bg-transparent p-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-slate-700">
                      System Picker
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Tap to pick a color
                    </p>
                  </div>
                  <Pipette size={17} className="shrink-0 text-teal-600" />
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
                  Please enter a valid 3-digit or 6-digit HEX color code.
                </span>
              </div>
            )}
          </div>

          {/* Privacy Footer */}
          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-center text-[11px] text-slate-500 lg:mt-auto">
            <ShieldCheck size={14} className="shrink-0 text-teal-600" />
            <span>
              HEX to RGB conversion runs locally in your browser.
            </span>
          </div>
        </section>

        {/* RIGHT BOX: RGB Result & Channel Breakdown */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:col-span-5">
          <div className="space-y-3">
            {/* Title */}
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <ArrowRightLeft size={17} className="text-teal-600" />
                HEX to RGB Converter
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Converted RGB values & channel breakdown
              </p>
            </div>

            {result ? (
              <>
                {/* RGB Result Card */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    RGB Color
                  </p>
                  <p className="mt-1 break-all font-mono text-xl font-extrabold text-slate-800">
                    {result.rgb}
                  </p>
                </div>

                {/* Channel Breakdown */}
                <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/50 p-3">
                  {channels.map((channel) => (
                    <div key={channel.name}>
                      <div className="mb-1 flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-slate-600">
                          {channel.name}{" "}
                          <span className="font-mono font-normal text-slate-400">
                            (#{channel.hex})
                          </span>
                        </span>
                        <span className="font-bold tabular-nums text-slate-800">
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
              </>
            ) : (
              <div className="flex min-h-[200px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
                <Palette size={38} className="text-slate-300" />
                <p className="mt-2.5 text-xs font-semibold text-slate-600">
                  Waiting for valid HEX input
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Enter a valid color code to see RGB values.
                </p>
              </div>
            )}
          </div>

          {/* Copy Actions */}
          <div className="mt-4 space-y-2">
            <button
              type="button"
              onClick={() => result && handleCopy(result.rgb, "rgb")}
              disabled={!result}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {copied === "rgb" ? <Check size={16} /> : <Copy size={15} />}
              {copied === "rgb" ? "RGB Copied!" : "Copy RGB Value"}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  result &&
                  handleCopy(`${result.r}, ${result.g}, ${result.b}`, "values")
                }
                disabled={!result}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {copied === "values" ? <Check size={14} /> : <Copy size={13} />}
                {copied === "values" ? "Copied!" : "Numbers"}
              </button>

              <button
                type="button"
                onClick={() => result && handleCopy(result.hex, "hex")}
                disabled={!result}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {copied === "hex" ? <Check size={14} /> : <Copy size={13} />}
                {copied === "hex" ? "Copied!" : "HEX"}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
