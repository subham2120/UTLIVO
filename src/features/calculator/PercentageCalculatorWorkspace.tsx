"use client";

import { useMemo, useState } from "react";
import {
  Percent,
  Calculator,
  Copy,
  Download,
  Trash2,
  ShieldCheck,
  CheckCircle2,
  TrendingUp,
  TrendingDown,
  Divide,
} from "lucide-react";

type CalculationMode = "percent-of" | "what-percent" | "change";

interface CalculationResult {
  value: number;
  title: string;
  formula: string;
  description: string;
}

function formatNumber(value: number): string {
  return Number(value.toFixed(8)).toLocaleString("en-IN", {
    maximumFractionDigits: 8,
  });
}

function calculatePercentage(
  mode: CalculationMode,
  firstValue: string,
  secondValue: string
): CalculationResult | null {
  if (firstValue.trim() === "" || secondValue.trim() === "") {
    return null;
  }

  const a = Number(firstValue);
  const b = Number(secondValue);

  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    throw new Error("Please enter valid numbers.");
  }

  let value: number;
  let title: string;
  let formula: string;
  let description: string;

  switch (mode) {
    case "percent-of":
      value = (a / 100) * b;
      title = `${formatNumber(a)}% of ${formatNumber(b)}`;
      formula = `(${formatNumber(a)} ÷ 100) × ${formatNumber(b)}`;
      description = `${formatNumber(a)} percent of ${formatNumber(b)} is ${formatNumber(value)}.`;
      break;

    case "what-percent":
      if (b === 0) {
        throw new Error(
          "The second number cannot be zero for this calculation."
        );
      }

      value = (a / b) * 100;
      title = `${formatNumber(a)} is what percent of ${formatNumber(b)}?`;
      formula = `(${formatNumber(a)} ÷ ${formatNumber(b)}) × 100`;
      description = `${formatNumber(a)} is ${formatNumber(value)}% of ${formatNumber(b)}.`;
      break;

    case "change":
      if (a === 0) {
        throw new Error(
          "The original value cannot be zero when calculating percentage change."
        );
      }

      value = ((b - a) / Math.abs(a)) * 100;
      title = "Percentage Change";
      formula = `((${formatNumber(b)} − ${formatNumber(a)}) ÷ |${formatNumber(a)}|) × 100`;

      description =
        value > 0
          ? `The value increased by ${formatNumber(value)}%.`
          : value < 0
            ? `The value decreased by ${formatNumber(Math.abs(value))}%.`
            : "There is no percentage change.";
      break;
  }

  if (!Number.isFinite(value)) {
    throw new Error("The result is too large to calculate.");
  }

  return { value, title, formula, description };
}

export default function PercentageCalculatorWorkspace() {
  const [mode, setMode] = useState<CalculationMode>("percent-of");
  const [firstValue, setFirstValue] = useState("20");
  const [secondValue, setSecondValue] = useState("200");
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const result = useMemo(() => {
    try {
      return {
        data: calculatePercentage(mode, firstValue, secondValue),
        error: "",
      };
    } catch (err) {
      return {
        data: null,
        error:
          err instanceof Error
            ? err.message
            : "Unable to calculate the percentage.",
      };
    }
  }, [mode, firstValue, secondValue]);

  const setCalculationMode = (nextMode: CalculationMode) => {
    setMode(nextMode);
    setSuccess("");
    setError("");
  };

  const clearCalculator = () => {
    setFirstValue("");
    setSecondValue("");
    setSuccess("");
    setError("");
  };

  const copyResult = async () => {
    if (!result.data) {
      setError(result.error || "Enter valid numbers first.");
      return;
    }

    const report = [
      "UTLIVO - PERCENTAGE CALCULATION",
      "--------------------------------",
      `Calculation: ${result.data.title}`,
      `Result: ${formatNumber(result.data.value)}${mode === "what-percent" || mode === "change" ? "%" : ""}`,
      `Formula: ${result.data.formula}`,
      result.data.description,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(report);
      setError("");
      setSuccess("Calculation copied.");
    } catch {
      setError("Clipboard access failed. Please copy manually.");
    }
  };

  const downloadResult = () => {
    if (!result.data) {
      setError(result.error || "Enter valid numbers first.");
      return;
    }

    try {
      const report = [
        "UTLIVO - PERCENTAGE CALCULATION",
        "--------------------------------",
        `Calculation: ${result.data.title}`,
        `First Value: ${firstValue}`,
        `Second Value: ${secondValue}`,
        `Result: ${formatNumber(result.data.value)}${mode === "what-percent" || mode === "change" ? "%" : ""}`,
        `Formula: ${result.data.formula}`,
        "",
        result.data.description,
      ].join("\n");

      const blob = new Blob(["\uFEFF", report], {
        type: "text/plain;charset=utf-8",
      });

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "utlivo-percentage-result.txt";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      setError("");
      setSuccess("Calculation report downloaded.");
    } catch {
      setError("Unable to download the calculation report.");
    }
  };

  const firstLabel =
    mode === "percent-of"
      ? "Percentage (%)"
      : mode === "what-percent"
        ? "Part / Value"
        : "Original Value";

  const secondLabel =
    mode === "percent-of"
      ? "Number"
      : mode === "what-percent"
        ? "Total Value"
        : "New Value";

  const resultSuffix =
    mode === "what-percent" || mode === "change" ? "%" : "";

  const quickPercentages = [5, 10, 15, 20, 25, 50, 75, 100];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      {/* Fixed height 2-box grid so page never stretches or scrolls */}
      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-11rem)] lg:grid-cols-12">
        {/* LEFT BOX: Inputs + Live Result */}
        <section className="flex min-h-[460px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-8 lg:h-full xl:col-span-9">
          {/* Header */}
          <div className="mb-4 flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-800">
                Percentage Calculation
              </h2>
              <p className="text-xs text-slate-500">
                Enter your values to calculate instantly
              </p>
            </div>

            <button
              type="button"
              onClick={clearCalculator}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 size={14} />
              Clear
            </button>
          </div>

          {/* Number Inputs */}
          <div className="grid shrink-0 grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="percentage-first-value"
                className="mb-1.5 block text-[11px] font-semibold text-slate-700"
              >
                {firstLabel}
              </label>

              <input
                id="percentage-first-value"
                type="number"
                step="any"
                value={firstValue}
                onChange={(event) => {
                  setFirstValue(event.target.value);
                  setError("");
                  setSuccess("");
                }}
                placeholder="Enter first value"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-lg font-bold text-slate-800 outline-none transition-colors focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-50"
              />
            </div>

            <div>
              <label
                htmlFor="percentage-second-value"
                className="mb-1.5 block text-[11px] font-semibold text-slate-700"
              >
                {secondLabel}
              </label>

              <input
                id="percentage-second-value"
                type="number"
                step="any"
                value={secondValue}
                onChange={(event) => {
                  setSecondValue(event.target.value);
                  setError("");
                  setSuccess("");
                }}
                placeholder="Enter second value"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-lg font-bold text-slate-800 outline-none transition-colors focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-50"
              />
            </div>
          </div>

          {/* Quick Percentages */}
          {mode === "percent-of" && (
            <div className="mt-3 shrink-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[10px] font-semibold text-slate-400">
                  Quick:
                </span>
                {quickPercentages.map((percentage) => (
                  <button
                    key={percentage}
                    type="button"
                    onClick={() => {
                      setFirstValue(String(percentage));
                      setError("");
                      setSuccess("");
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      firstValue === String(percentage)
                        ? "border-teal-300 bg-teal-50 text-teal-700"
                        : "border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:bg-teal-50"
                    }`}
                  >
                    {percentage}%
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Live Result Card */}
          <div className="mt-4 flex min-h-0 flex-1 flex-col justify-between overflow-auto rounded-xl border border-teal-200 bg-teal-50/50 p-4">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-100 text-teal-700">
                <Percent size={17} />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Calculation Result
                </p>
                <p className="text-[10px] text-slate-500">
                  Updates automatically as you type
                </p>
              </div>
            </div>

            {result.data ? (
              <div className="my-auto py-3 text-center">
                <p className="text-xs font-semibold text-teal-700">
                  {result.data.title}
                </p>

                <div className="mt-1.5 break-words text-4xl font-extrabold tracking-tight text-slate-800 sm:text-5xl">
                  {formatNumber(result.data.value)}
                  {resultSuffix}
                </div>

                <p className="mt-2 text-xs text-slate-600">
                  {result.data.description}
                </p>

                <div className="mx-auto mt-4 max-w-md rounded-lg border border-teal-100 bg-white/90 px-3.5 py-2 text-left">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                    Formula Used
                  </p>
                  <p className="mt-0.5 break-words font-mono text-xs text-slate-700">
                    {result.data.formula}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
                <Calculator size={28} className="text-teal-600" />
                <p className="mt-2 text-sm font-semibold text-slate-700">
                  Your result will appear here
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Enter valid numbers to see the calculation.
                </p>
              </div>
            )}

            {result.error && (
              <p
                role="alert"
                className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-600"
              >
                {result.error}
              </p>
            )}
          </div>

          {/* Bottom Toolbar */}
          <div className="mt-3 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck size={14} className="text-teal-600" />
              <span>Calculated locally in your browser.</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={copyResult}
                disabled={!result.data}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 disabled:opacity-40"
              >
                <Copy size={13} />
                Copy
              </button>

              <button
                type="button"
                onClick={downloadResult}
                disabled={!result.data}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600 disabled:opacity-40"
              >
                <Download size={13} />
                Download
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT BOX: Zero-Scroll Modes & Formula Guide */}
        <aside className="flex flex-col justify-between overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div className="space-y-3">
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <Percent size={17} className="text-teal-600" />
                Percentage Calculator
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Select the calculation you need
              </p>
            </div>

            {/* Modes */}
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => setCalculationMode("percent-of")}
                className={`w-full rounded-xl border px-3 py-2.5 text-left transition-colors ${
                  mode === "percent-of"
                    ? "border-teal-300 bg-teal-50"
                    : "border-slate-200 bg-white hover:border-teal-300"
                }`}
              >
                <span className="block text-xs font-bold text-slate-800">
                  What is X% of Y?
                </span>
                <span className="block text-[10px] text-slate-500">
                  Example: 20% of 200
                </span>
              </button>

              <button
                type="button"
                onClick={() => setCalculationMode("what-percent")}
                className={`w-full rounded-xl border px-3 py-2.5 text-left transition-colors ${
                  mode === "what-percent"
                    ? "border-teal-300 bg-teal-50"
                    : "border-slate-200 bg-white hover:border-teal-300"
                }`}
              >
                <span className="block text-xs font-bold text-slate-800">
                  X is what % of Y?
                </span>
                <span className="block text-[10px] text-slate-500">
                  Example: 40 is what % of 200?
                </span>
              </button>

              <button
                type="button"
                onClick={() => setCalculationMode("change")}
                className={`w-full rounded-xl border px-3 py-2.5 text-left transition-colors ${
                  mode === "change"
                    ? "border-teal-300 bg-teal-50"
                    : "border-slate-200 bg-white hover:border-teal-300"
                }`}
              >
                <span className="block text-xs font-bold text-slate-800">
                  Percentage Increase / Decrease
                </span>
                <span className="block text-[10px] text-slate-500">
                  Compare original and new values
                </span>
              </button>
            </div>

            {/* Formula Guide */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <p className="mb-1.5 text-[11px] font-bold text-slate-700">
                Formula Guide
              </p>

              {mode === "percent-of" ? (
                <div className="flex items-center gap-2">
                  <Percent size={15} className="shrink-0 text-teal-600" />
                  <p className="text-[11px] text-slate-600">
                    (Percentage ÷ 100) × Number
                  </p>
                </div>
              ) : mode === "what-percent" ? (
                <div className="flex items-center gap-2">
                  <Divide size={15} className="shrink-0 text-teal-600" />
                  <p className="text-[11px] text-slate-600">
                    (Part ÷ Total) × 100
                  </p>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <TrendingUp size={15} className="shrink-0 text-teal-600" />
                  <p className="text-[11px] text-slate-600">
                    ((New − Original) ÷ |Original|) × 100
                  </p>
                </div>
              )}
            </div>

            {/* Change Direction Badge */}
            {result.data && mode === "change" && (
              <div
                className={`flex items-center gap-2 rounded-xl border px-3 py-2 ${
                  result.data.value > 0
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : result.data.value < 0
                      ? "border-rose-200 bg-rose-50 text-rose-600"
                      : "border-slate-200 bg-slate-50 text-slate-600"
                }`}
              >
                {result.data.value > 0 ? (
                  <TrendingUp size={16} />
                ) : result.data.value < 0 ? (
                  <TrendingDown size={16} />
                ) : (
                  <Percent size={16} />
                )}
                <span className="text-xs font-semibold">
                  {result.data.value > 0
                    ? "Percentage Increase"
                    : result.data.value < 0
                      ? "Percentage Decrease"
                      : "No Change"}
                </span>
              </div>
            )}

            {/* Alerts */}
            {error && (
              <p
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] text-rose-600"
              >
                {error}
              </p>
            )}

            {success && (
              <p
                role="status"
                className="flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-[11px] text-teal-700"
              >
                <CheckCircle2 size={13} className="shrink-0" />
                {success}
              </p>
            )}
          </div>

          <p className="mt-3 text-center text-[10px] leading-relaxed text-slate-400">
            Percentage change uses |Original| as denominator. Zero cannot be used.
          </p>
        </aside>
      </div>
    </div>
  );
}
