"use client";

import { useMemo, useState } from "react";
import {
  Receipt,
  IndianRupee,
  Percent,
  Copy,
  Download,
  Trash2,
  ShieldCheck,
  CheckCircle2,
  Calculator,
  ArrowUpRight,
  ArrowDownLeft,
} from "lucide-react";

type GSTMode = "exclusive" | "inclusive";
type TaxType = "intra" | "inter";

interface GSTResult {
  enteredAmount: number;
  taxableAmount: number;
  gstAmount: number;
  totalAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  rate: number;
}

function calculateGST(
  amountInput: string,
  rateInput: string,
  mode: GSTMode,
  taxType: TaxType
): GSTResult | null {
  if (amountInput.trim() === "" || rateInput.trim() === "") {
    return null;
  }

  const amount = Number(amountInput);
  const rate = Number(rateInput);

  if (!Number.isFinite(amount) || !Number.isFinite(rate)) {
    throw new Error("Please enter valid numeric values.");
  }

  if (amount < 0 || amount > 1_000_000_000_000) {
    throw new Error("Amount must be between 0 and 1,000,000,000,000.");
  }

  if (rate < 0 || rate > 1000) {
    throw new Error("GST rate must be between 0% and 1000%.");
  }

  let taxableAmount: number;
  let gstAmount: number;
  let totalAmount: number;

  if (mode === "exclusive") {
    taxableAmount = amount;
    gstAmount = (taxableAmount * rate) / 100;
    totalAmount = taxableAmount + gstAmount;
  } else {
    totalAmount = amount;
    taxableAmount = amount / (1 + rate / 100);
    gstAmount = totalAmount - taxableAmount;
  }

  if (
    !Number.isFinite(taxableAmount) ||
    !Number.isFinite(gstAmount) ||
    !Number.isFinite(totalAmount)
  ) {
    throw new Error("Unable to calculate GST for these values.");
  }

  const cgst = taxType === "intra" ? gstAmount / 2 : 0;
  const sgst = taxType === "intra" ? gstAmount / 2 : 0;
  const igst = taxType === "inter" ? gstAmount : 0;

  return {
    enteredAmount: amount,
    taxableAmount,
    gstAmount,
    totalAmount,
    cgst,
    sgst,
    igst,
    rate,
  };
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatNumber(value: number): string {
  return value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function GSTCalculatorWorkspace() {
  const [amount, setAmount] = useState("1000");
  const [gstRate, setGstRate] = useState("18");
  const [mode, setMode] = useState<GSTMode>("exclusive");
  const [taxType, setTaxType] = useState<TaxType>("intra");

  const [success, setSuccess] = useState("");
  const [actionError, setActionError] = useState("");

  const calculation = useMemo(() => {
    try {
      return {
        data: calculateGST(amount, gstRate, mode, taxType),
        error: "",
      };
    } catch (err) {
      return {
        data: null,
        error:
          err instanceof Error ? err.message : "Unable to calculate GST.",
      };
    }
  }, [amount, gstRate, mode, taxType]);

  const result = calculation.data;

  const updateAmount = (value: string) => {
    setAmount(value);
    setSuccess("");
    setActionError("");
  };

  const updateRate = (value: string) => {
    setGstRate(value);
    setSuccess("");
    setActionError("");
  };

  const resetCalculator = () => {
    setAmount("");
    setGstRate("18");
    setMode("exclusive");
    setTaxType("intra");
    setSuccess("");
    setActionError("");
  };

  const createReport = () => {
    if (!result) return "";

    return [
      "EZLIVO - GST CALCULATION REPORT",
      "================================",
      "",
      `Calculation Mode: ${mode === "exclusive" ? "GST Exclusive (GST added)" : "GST Inclusive (GST extracted)"}`,
      `Tax Type: ${taxType === "intra" ? "Intra-state (CGST + SGST)" : "Inter-state (IGST)"}`,
      `GST Rate: ${result.rate}%`,
      "",
      `Entered Amount: ${formatCurrency(result.enteredAmount)}`,
      `Taxable Amount: ${formatCurrency(result.taxableAmount)}`,
      `Total GST: ${formatCurrency(result.gstAmount)}`,
      `CGST: ${formatCurrency(result.cgst)}`,
      `SGST: ${formatCurrency(result.sgst)}`,
      `IGST: ${formatCurrency(result.igst)}`,
      `Final Amount: ${formatCurrency(result.totalAmount)}`,
      "",
      "Note: This is a mathematical estimate. Confirm the applicable GST rate and tax treatment for your transaction.",
    ].join("\n");
  };

  const copyReport = async () => {
    if (!result) {
      setActionError(calculation.error || "Enter valid values first.");
      return;
    }

    try {
      await navigator.clipboard.writeText(createReport());
      setActionError("");
      setSuccess("GST report copied.");
    } catch {
      setActionError("Clipboard access failed. Please copy manually.");
    }
  };

  const downloadReport = () => {
    if (!result) {
      setActionError(calculation.error || "Enter valid values first.");
      return;
    }

    try {
      const blob = new Blob(["\uFEFF", createReport()], {
        type: "text/plain;charset=utf-8",
      });

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "ezlivo-gst-report.txt";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      setActionError("");
      setSuccess("GST report downloaded.");
    } catch {
      setActionError("Unable to download the GST report.");
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm font-semibold text-slate-800 outline-none transition-colors focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-50";

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      {/* Natural height 2-box grid — zero inner scrolling */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT BOX: GST Inputs + Live Breakdown */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-8 xl:col-span-9">
          {/* Header */}
          <div className="mb-3 flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-800">
                GST Details
              </h2>
              <p className="text-xs text-slate-500">
                Add or extract GST from any amount instantly
              </p>
            </div>

            <button
              type="button"
              onClick={resetCalculator}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 size={13} />
              Reset
            </button>
          </div>

          {/* Calculation Mode Toggle */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setMode("exclusive");
                setSuccess("");
                setActionError("");
              }}
              className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                mode === "exclusive"
                  ? "border-teal-400 bg-teal-50 text-teal-800"
                  : "border-slate-200 bg-white text-slate-700 hover:border-teal-300"
              }`}
            >
              <ArrowUpRight size={17} className="shrink-0 text-teal-600" />
              <div className="min-w-0">
                <span className="block text-xs font-bold">Add GST</span>
                <span className="block truncate text-[10px] text-slate-500">
                  GST exclusive amount
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setMode("inclusive");
                setSuccess("");
                setActionError("");
              }}
              className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                mode === "inclusive"
                  ? "border-teal-400 bg-teal-50 text-teal-800"
                  : "border-slate-200 bg-white text-slate-700 hover:border-teal-300"
              }`}
            >
              <ArrowDownLeft size={17} className="shrink-0 text-teal-600" />
              <div className="min-w-0">
                <span className="block text-xs font-bold">Remove GST</span>
                <span className="block truncate text-[10px] text-slate-500">
                  GST inclusive amount
                </span>
              </div>
            </button>
          </div>

          {/* Amount & Rate Inputs */}
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="gst-amount"
                className="mb-1 block text-[11px] font-semibold text-slate-700"
              >
                {mode === "exclusive"
                  ? "Original Amount (₹)"
                  : "GST Inclusive Amount (₹)"}
              </label>
              <div className="relative">
                <IndianRupee
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="gst-amount"
                  type="number"
                  min="0"
                  step="any"
                  value={amount}
                  onChange={(event) => updateAmount(event.target.value)}
                  placeholder="Enter amount"
                  className={`${inputClass} pl-8`}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="gst-rate"
                className="mb-1 block text-[11px] font-semibold text-slate-700"
              >
                GST Rate (%)
              </label>
              <div className="relative">
                <input
                  id="gst-rate"
                  type="number"
                  min="0"
                  max="1000"
                  step="any"
                  value={gstRate}
                  onChange={(event) => updateRate(event.target.value)}
                  placeholder="Enter GST rate"
                  className={`${inputClass} pr-9`}
                />
                <Percent
                  size={15}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
              </div>
            </div>
          </div>

          {/* Quick GST Rate Pills */}
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[10px] font-semibold text-slate-400">
              Slab:
            </span>
            {[0, 5, 12, 18, 28].map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => updateRate(String(rate))}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  gstRate === String(rate)
                    ? "border-teal-300 bg-teal-50 text-teal-700"
                    : "border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:bg-teal-50"
                }`}
              >
                {rate}%
              </button>
            ))}
          </div>

          {/* Result Area */}
          <div className="mt-3.5 flex flex-1 flex-col justify-between rounded-xl border border-teal-200 bg-teal-50/50 p-4">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-100 text-teal-700">
                <Receipt size={17} />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">
                  GST Calculation Result
                </p>
                <p className="text-[10px] text-slate-500">
                  Updates automatically as you type
                </p>
              </div>
            </div>

            {result ? (
              <div className="my-auto space-y-3 py-3">
                <div>
                  <p className="text-[11px] font-semibold text-teal-700">
                    {mode === "exclusive"
                      ? "Final Amount (Including GST)"
                      : "Original Taxable Value"}
                  </p>
                  <p className="mt-0.5 break-words text-3xl font-extrabold tracking-tight text-slate-800 sm:text-4xl">
                    {formatCurrency(
                      mode === "exclusive"
                        ? result.totalAmount
                        : result.taxableAmount
                    )}
                  </p>
                </div>

                <div className="space-y-2 rounded-lg border border-teal-100 bg-white/90 px-4 py-3 text-xs">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-500">Taxable Amount</span>
                    <span className="font-bold text-slate-800">
                      {formatCurrency(result.taxableAmount)}
                    </span>
                  </div>

                  {taxType === "intra" ? (
                    <>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-slate-500">
                          CGST ({formatNumber(result.rate / 2)}%)
                        </span>
                        <span className="font-bold text-slate-800">
                          {formatCurrency(result.cgst)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-slate-500">
                          SGST ({formatNumber(result.rate / 2)}%)
                        </span>
                        <span className="font-bold text-slate-800">
                          {formatCurrency(result.sgst)}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-500">
                        IGST ({formatNumber(result.rate)}%)
                      </span>
                      <span className="font-bold text-slate-800">
                        {formatCurrency(result.igst)}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-2">
                    <span className="font-semibold text-slate-700">
                      Total GST
                    </span>
                    <span className="text-sm font-bold text-teal-700">
                      {formatCurrency(result.gstAmount)}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
                <Calculator size={28} className="text-teal-600" />
                <p className="mt-2 text-sm font-semibold text-slate-700">
                  Your GST result will appear here
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Enter a valid amount and GST rate.
                </p>
              </div>
            )}

            {calculation.error && (
              <p
                role="alert"
                className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-600"
              >
                {calculation.error}
              </p>
            )}
          </div>

          {/* Bottom Toolbar */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck size={14} className="text-teal-600" />
              <span>GST calculations happen locally in your browser.</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={copyReport}
                disabled={!result}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 disabled:opacity-40"
              >
                <Copy size={13} />
                Copy Report
              </button>

              <button
                type="button"
                onClick={downloadReport}
                disabled={!result}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600 disabled:opacity-40"
              >
                <Download size={13} />
                Download
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT BOX: Tax Type & Summary — Zero Scroll */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 xl:col-span-3">
          <div className="space-y-3">
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <Percent size={17} className="text-teal-600" />
                GST Calculator
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Add or extract GST from an amount
              </p>
            </div>

            {/* Tax Type Switcher */}
            <div>
              <p className="mb-1.5 text-[11px] font-bold text-slate-700">
                Tax Type
              </p>

              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setTaxType("intra");
                    setSuccess("");
                    setActionError("");
                  }}
                  className={`w-full rounded-xl border px-3 py-2.5 text-left transition-colors ${
                    taxType === "intra"
                      ? "border-teal-300 bg-teal-50"
                      : "border-slate-200 bg-white hover:border-teal-300"
                  }`}
                >
                  <span className="block text-xs font-bold text-slate-800">
                    Intra-state
                  </span>
                  <span className="block text-[10px] text-slate-500">
                    CGST + SGST (same state)
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTaxType("inter");
                    setSuccess("");
                    setActionError("");
                  }}
                  className={`w-full rounded-xl border px-3 py-2.5 text-left transition-colors ${
                    taxType === "inter"
                      ? "border-teal-300 bg-teal-50"
                      : "border-slate-200 bg-white hover:border-teal-300"
                  }`}
                >
                  <span className="block text-xs font-bold text-slate-800">
                    Inter-state
                  </span>
                  <span className="block text-[10px] text-slate-500">
                    IGST (different states)
                  </span>
                </button>
              </div>
            </div>

            {/* Tax Summary */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                <IndianRupee size={13} className="text-teal-600" />
                Tax Summary
              </p>

              <div className="space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Base Amount</span>
                  <span className="font-bold text-slate-800">
                    {result ? formatCurrency(result.taxableAmount) : "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">GST Rate</span>
                  <span className="font-bold text-slate-800">
                    {result ? `${formatNumber(result.rate)}%` : "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Total GST</span>
                  <span className="font-bold text-teal-700">
                    {result ? formatCurrency(result.gstAmount) : "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-1.5">
                  <span className="font-semibold text-slate-700">
                    Final Total
                  </span>
                  <span className="text-xs font-extrabold text-slate-900">
                    {result ? formatCurrency(result.totalAmount) : "—"}
                  </span>
                </div>
              </div>
            </div>

            {/* Alerts */}
            {actionError && (
              <p
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] text-rose-600"
              >
                {actionError}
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

          <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-[10px] leading-relaxed text-slate-500">
            <strong className="text-slate-700">Note:</strong> Mathematical GST
            estimate only. Confirm the applicable rate and place of supply
            before billing.
          </div>
        </aside>
      </div>
    </div>
  );
}
