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

export default function RGBToHEXWorkspace() {
  const [red, setRed] = useState("13");
  const [green, setGreen] = useState("148");
  const [blue, setBlue] = useState("136");
  const [copied, setCopied] = useState("");

  const channels = [
    {
      name: "Red",
      value: red,
      setValue: setRed,
      accent: "accent-rose-500",
      text: "text-rose-600",
    },
    {
      name: "Green",
      value: green,
      setValue: setGreen,
      accent: "accent-emerald-500",
      text: "text-emerald-600",
    },
    {
      name: "Blue",
      value: blue,
      setValue: setBlue,
      accent: "accent-sky-500",
      text: "text-sky-600",
    },
  ];

  const parsed = channels.map((channel) =>
    channel.value.trim() === "" ? NaN : Number(channel.value)
  );

  const isValid = parsed.every(
    (value) => Number.isInteger(value) && value >= 0 && value <= 255
  );

  const [r, g, b] = parsed;

  const toHex = (value: number) =>
    value.toString(16).padStart(2, "0").toUpperCase();

  const hex = isValid ? `#${toHex(r)}${toHex(g)}${toHex(b)}` : "";
  const rgb = isValid ? `rgb(${r}, ${g}, ${b})` : "";

  const handleReset = () => {
    setRed("13");
    setGreen("148");
    setBlue("136");
    setCopied("");
  };

  const handleColorPicker = (value: string) => {
    const normalized = value.replace("#", "");
    setRed(String(parseInt(normalized.slice(0, 2), 16)));
    setGreen(String(parseInt(normalized.slice(2, 4), 16)));
    setBlue(String(parseInt(normalized.slice(4, 6), 16)));
    setCopied("");
  };

  const handleCopy = async (value: string, type: string) => {
    if (!isValid) return;

    try {
      await navigator.clipboard.writeText(value);
      setCopied(type);
      window.setTimeout(() => setCopied(""), 2000);
    } catch {
      setCopied("");
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
      {/* Mobile-first 2-box grid — zero inner scrolling */}
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT BOX: RGB Inputs & Preview */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5 lg:col-span-7">
          {/* Header */}
          <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3 sm:mb-4">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                Enter RGB Values
              </h2>
              <p className="text-[11px] text-slate-500 sm:text-xs">
                Each color channel must be a whole number from 0 to 255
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
              className="flex min-h-[160px] items-center justify-center rounded-xl border border-slate-200 p-4 transition-colors sm:min-h-[190px]"
              style={{
                backgroundColor: isValid ? hex : "#F8FAFC",
              }}
            >
              <div className="rounded-xl bg-white/90 px-4 py-2.5 text-center shadow-sm backdrop-blur">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Selected Color
                </p>
                <p className="mt-0.5 font-mono text-xl font-extrabold tracking-wide text-slate-800 sm:text-2xl">
                  {isValid ? hex : "Invalid RGB"}
                </p>
              </div>
            </div>

            {/* RGB Sliders & Inputs */}
            <div className="space-y-3.5">
              {channels.map((channel) => {
                const numericValue =
                  channel.value.trim() === "" ? 0 : Number(channel.value);

                const validChannel =
                  channel.value.trim() !== "" &&
                  Number.isInteger(numericValue) &&
                  numericValue >= 0 &&
                  numericValue <= 255;

                return (
                  <div key={channel.name}>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label
                        htmlFor={`rgb-${channel.name.toLowerCase()}`}
                        className="text-xs font-bold text-slate-700"
                      >
                        {channel.name}
                      </label>

                      <span
                        className={`text-xs font-bold tabular-nums ${
                          validChannel ? channel.text : "text-rose-600"
                        }`}
                      >
                        {channel.value || "—"}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <input
                        id={`rgb-${channel.name.toLowerCase()}`}
                        type="number"
                        min="0"
                        max="255"
                        step="1"
                        value={channel.value}
                        onChange={(e) => {
                          channel.setValue(e.target.value);
                          setCopied("");
                        }}
                        className="w-20 shrink-0 rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-2 text-center font-mono text-sm font-bold text-slate-800 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-50"
                      />

                      <input
                        type="range"
                        min="0"
                        max="255"
                        step="1"
                        value={validChannel ? numericValue : 0}
                        onChange={(e) => {
                          channel.setValue(e.target.value);
                          setCopied("");
                        }}
                        aria-label={`${channel.name} slider`}
                        className={`w-full ${channel.accent}`}
                      />
                    </div>

                    {!validChannel && (
                      <p className="mt-1 text-[11px] text-rose-600">
                        Enter an integer from 0 to 255.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Native Color Picker */}
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2">
              <input
                id="rgb-native-picker"
                type="color"
                value={isValid ? hex : "#0D9488"}
                onChange={(e) => handleColorPicker(e.target.value)}
                className="h-9 w-12 shrink-0 cursor-pointer rounded-lg border-0 bg-transparent p-0"
              />
              <div className="min-w-0 flex-1">
                <label
                  htmlFor="rgb-native-picker"
                  className="block cursor-pointer text-xs font-semibold text-slate-700"
                >
                  System Color Picker
                </label>
                <p className="text-[10px] text-slate-400">
                  Tap to pick any color from the spectrum
                </p>
              </div>
              <Pipette size={17} className="shrink-0 text-teal-600" />
            </div>

            {!isValid && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
              >
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <span>
                  All three RGB values must be whole numbers between 0 and 255.
                </span>
              </div>
            )}
          </div>

          {/* Privacy Footer */}
          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-center text-[11px] text-slate-500 lg:mt-auto">
            <ShieldCheck size={14} className="shrink-0 text-teal-600" />
            <span>
              RGB to HEX conversion runs locally in your browser.
            </span>
          </div>
        </section>

        {/* RIGHT BOX: HEX Result & Channel Breakdown */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:col-span-5">
          <div className="space-y-3">
            {/* Title */}
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <ArrowRightLeft size={17} className="text-teal-600" />
                RGB to HEX Converter
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Converted HEX code & channel breakdown
              </p>
            </div>

            {isValid ? (
              <>
                {/* HEX Result Card */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Hexadecimal Color
                  </p>
                  <p className="mt-1 break-all font-mono text-2xl font-extrabold tracking-wide text-slate-800 sm:text-3xl">
                    {hex}
                  </p>
                  <div
                    className="mt-3 h-12 rounded-lg border border-slate-200"
                    style={{ backgroundColor: hex }}
                  />
                </div>

                {/* HEX Channel Breakdown */}
                <div>
                  <p className="mb-1.5 text-[11px] font-bold text-slate-700">
                    HEX Channel Breakdown
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { name: "Red", value: toHex(r), color: "text-rose-600" },
                      {
                        name: "Green",
                        value: toHex(g),
                        color: "text-emerald-600",
                      },
                      { name: "Blue", value: toHex(b), color: "text-sky-600" },
                    ].map((channel) => (
                      <div
                        key={channel.name}
                        className="rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 text-center"
                      >
                        <p className="text-[10px] text-slate-500">
                          {channel.name}
                        </p>
                        <p
                          className={`mt-0.5 font-mono text-lg font-extrabold ${channel.color}`}
                        >
                          {channel.value}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Original RGB Summary */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Original RGB Value
                  </p>
                  <p className="mt-0.5 break-all font-mono text-sm font-bold text-slate-700">
                    {rgb}
                  </p>
                </div>
              </>
            ) : (
              <div className="flex min-h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
                <Palette size={38} className="text-slate-300" />
                <p className="mt-2.5 text-xs font-semibold text-slate-600">
                  Waiting for valid RGB values
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Enter valid channel values to see the HEX result.
                </p>
              </div>
            )}
          </div>

          {/* Copy Actions */}
          <div className="mt-4 space-y-2">
            <button
              type="button"
              onClick={() => handleCopy(hex, "hex")}
              disabled={!isValid}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {copied === "hex" ? <Check size={16} /> : <Copy size={15} />}
              {copied === "hex" ? "HEX Copied!" : "Copy HEX Code"}
            </button>

            <button
              type="button"
              onClick={() => handleCopy(rgb, "rgb")}
              disabled={!isValid}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {copied === "rgb" ? <Check size={14} /> : <Copy size={14} />}
              {copied === "rgb" ? "RGB Copied!" : "Copy RGB Value"}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
