"use client";

import { useMemo, useState } from "react";
import {
  Calculator,
  IndianRupee,
  Copy,
  Download,
  Trash2,
  ShieldCheck,
  CheckCircle2,
  Clock3,
  Percent,
  Wallet,
} from "lucide-react";

type Currency = "INR" | "USD" | "EUR" | "GBP";

interface EMIResult {
  monthlyEMI: number;
  principal: number;
  totalInterest: number;
  totalPayment: number;
  monthlyRate: number;
  totalMonths: number;
  yearlyPayment: number;
}

function calculateEMI(
  principalInput: string,
  rateInput: string,
  yearsInput: string,
  monthsInput: string
): EMIResult | null {
  if (
    principalInput.trim() === "" ||
    rateInput.trim() === "" ||
    yearsInput.trim() === "" ||
    monthsInput.trim() === ""
  ) {
    return null;
  }

  const principal = Number(principalInput);
  const annualRate = Number(rateInput);
  const years = Number(yearsInput);
  const extraMonths = Number(monthsInput);

  if (
    !Number.isFinite(principal) ||
    !Number.isFinite(annualRate) ||
    !Number.isFinite(years) ||
    !Number.isFinite(extraMonths)
  ) {
    throw new Error("Please enter valid numeric values.");
  }

  if (principal <= 0 || principal > 1_000_000_000_000) {
    throw new Error(
      "Loan amount must be greater than zero and within the supported limit."
    );
  }

  if (annualRate < 0 || annualRate > 1000) {
    throw new Error("Annual interest rate must be between 0 and 1000%.");
  }

  if (
    years < 0 ||
    extraMonths < 0 ||
    !Number.isInteger(years) ||
    !Number.isInteger(extraMonths) ||
    extraMonths > 11
  ) {
    throw new Error(
      "Enter valid loan tenure. Months must be between 0 and 11."
    );
  }

  const totalMonths = years * 12 + extraMonths;

  if (totalMonths < 1 || totalMonths > 600) {
    throw new Error("Loan tenure must be between 1 and 600 months.");
  }

  const monthlyRate = annualRate / 1200;

  const monthlyEMI =
    monthlyRate === 0
      ? principal / totalMonths
      : (principal * monthlyRate) /
        (1 - Math.pow(1 + monthlyRate, -totalMonths));

  const totalPayment = monthlyEMI * totalMonths;
  const totalInterest = totalPayment - principal;

  if (
    !Number.isFinite(monthlyEMI) ||
    !Number.isFinite(totalPayment) ||
    !Number.isFinite(totalInterest)
  ) {
    throw new Error("Unable to calculate EMI for these values.");
  }

  return {
    monthlyEMI,
    principal,
    totalInterest: Math.max(0, totalInterest),
    totalPayment,
    monthlyRate,
    totalMonths,
    yearlyPayment: monthlyEMI * 12,
  };
}

function formatCurrency(value: number, currency: Currency): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value);
}

export default function EMICalculatorWorkspace() {
  const [principal, setPrincipal] = useState("500000");
  const [annualRate, setAnnualRate] = useState("8.5");
  const [years, setYears] = useState("5");
  const [months, setMonths] = useState("0");
  const [currency, setCurrency] = useState<Currency>("INR");

  const [success, setSuccess] = useState("");
  const [actionError, setActionError] = useState("");

  const calculation = useMemo(() => {
    try {
      return {
        data: calculateEMI(principal, annualRate, years, months),
        error: "",
      };
    } catch (err) {
      return {
        data: null,
        error:
          err instanceof Error ? err.message : "Unable to calculate EMI.",
      };
    }
  }, [principal, annualRate, years, months]);

  const result = calculation.data;

  const principalPercentage = result
    ? (result.principal / result.totalPayment) * 100
    : 0;

  const interestPercentage = result
    ? (result.totalInterest / result.totalPayment) * 100
    : 0;

  const updateValue = (setter: (value: string) => void, value: string) => {
    setter(value);
    setSuccess("");
    setActionError("");
  };

  const resetCalculator = () => {
    setPrincipal("");
    setAnnualRate("");
    setYears("");
    setMonths("0");
    setCurrency("INR");
    setSuccess("");
    setActionError("");
  };

  const createReport = () => {
    if (!result) return "";

    return [
      "EZLIVO - EMI CALCULATION REPORT",
      "================================",
      "",
      `Loan Amount: ${formatCurrency(result.principal, currency)}`,
      `Annual Interest Rate: ${annualRate}%`,
      `Loan Tenure: ${result.totalMonths} months`,
      "",
      `Monthly EMI: ${formatCurrency(result.monthlyEMI, currency)}`,
      `Yearly EMI Total: ${formatCurrency(result.yearlyPayment, currency)}`,
      `Total Interest: ${formatCurrency(result.totalInterest, currency)}`,
      `Total Repayment: ${formatCurrency(result.totalPayment, currency)}`,
      "",
      `Monthly Interest Rate: ${(result.monthlyRate * 100).toFixed(4)}%`,
      "",
      "Note: This is an estimate. Actual lender charges and repayment terms may differ.",
    ].join("\n");
  };

  const copyReport = async () => {
    if (!result) {
      setActionError(calculation.error || "Enter valid loan details first.");
      return;
    }

    try {
      await navigator.clipboard.writeText(createReport());
      setActionError("");
      setSuccess("EMI calculation copied.");
    } catch {
      setActionError("Clipboard access failed. Please copy manually.");
    }
  };

  const downloadReport = () => {
    if (!result) {
      setActionError(calculation.error || "Enter valid loan details first.");
      return;
    }

    try {
      const blob = new Blob(["\uFEFF", createReport()], {
        type: "text/plain;charset=utf-8",
      });

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "ezlivo-emi-report.txt";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      setActionError("");
      setSuccess("EMI report downloaded.");
    } catch {
      setActionError("Unable to download the EMI report.");
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm font-semibold text-slate-800 outline-none transition-colors focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-50";

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      {/* Fixed height 2-box grid so page never stretches or scrolls */}
      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-11rem)] lg:grid-cols-12">
        {/* LEFT BOX: Loan Inputs + Live EMI Result */}
        <section className="flex min-h-[480px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-8 lg:h-full xl:col-span-9">
          {/* Header */}
          <div className="mb-4 flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-800">
                Loan Details
              </h2>
              <p className="text-xs text-slate-500">
                Enter amount, interest rate & tenure (1–600 months)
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

          {/* Compact 2x2 Inputs Grid */}
          <div className="grid shrink-0 grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Currency */}
            <div>
              <label
                htmlFor="emi-currency"
                className="mb-1 block text-[11px] font-semibold text-slate-700"
              >
                Currency
              </label>
              <select
                id="emi-currency"
                value={currency}
                onChange={(event) =>
                  setCurrency(event.target.value as Currency)
                }
                className={inputClass}
              >
                <option value="INR">Indian Rupee (INR ₹)</option>
                <option value="USD">US Dollar (USD $)</option>
                <option value="EUR">Euro (EUR €)</option>
                <option value="GBP">British Pound (GBP £)</option>
              </select>
            </div>

            {/* Loan Amount */}
            <div>
              <label
                htmlFor="emi-principal"
                className="mb-1 block text-[11px] font-semibold text-slate-700"
              >
                Loan Amount
              </label>
              <div className="relative">
                <IndianRupee
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="emi-principal"
                  type="number"
                  min="0"
                  step="any"
                  value={principal}
                  onChange={(event) =>
                    updateValue(setPrincipal, event.target.value)
                  }
                  placeholder="Enter loan amount"
                  className={`${inputClass} pl-8`}
                />
              </div>
            </div>

            {/* Interest Rate */}
            <div>
              <label
                htmlFor="emi-interest"
                className="mb-1 block text-[11px] font-semibold text-slate-700"
              >
                Annual Interest Rate (%)
              </label>
              <div className="relative">
                <input
                  id="emi-interest"
                  type="number"
                  min="0"
                  max="1000"
                  step="any"
                  value={annualRate}
                  onChange={(event) =>
                    updateValue(setAnnualRate, event.target.value)
                  }
                  placeholder="Example: 8.5"
                  className={`${inputClass} pr-9`}
                />
                <Percent
                  size={15}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
              </div>
            </div>

            {/* Tenure */}
            <div>
              <span className="mb-1 block text-[11px] font-semibold text-slate-700">
                Loan Tenure (Years / Months)
              </span>
              <div className="grid grid-cols-2 gap-2">
                <input
                  id="emi-years"
                  type="number"
                  min="0"
                  max="50"
                  step="1"
                  value={years}
                  onChange={(event) =>
                    updateValue(setYears, event.target.value)
                  }
                  placeholder="Years"
                  aria-label="Years"
                  className={inputClass}
                />
                <input
                  id="emi-months"
                  type="number"
                  min="0"
                  max="11"
                  step="1"
                  value={months}
                  onChange={(event) =>
                    updateValue(setMonths, event.target.value)
                  }
                  placeholder="Months"
                  aria-label="Additional Months"
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* EMI Result Card */}
          <div className="mt-4 flex min-h-0 flex-1 flex-col justify-between overflow-auto rounded-xl border border-teal-200 bg-teal-50/50 p-4">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-100 text-teal-700">
                <Calculator size={17} />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Monthly EMI
                </p>
                <p className="text-[10px] text-slate-500">
                  Estimated monthly instalment
                </p>
              </div>
            </div>

            {result ? (
              <div className="my-auto space-y-4 py-2">
                <div className="break-words text-3xl font-extrabold tracking-tight text-slate-800 sm:text-4xl">
                  {formatCurrency(result.monthlyEMI, currency)}
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <div className="rounded-lg border border-teal-100 bg-white/90 px-3 py-2">
                    <p className="text-[10px] text-slate-500">
                      Loan Principal
                    </p>
                    <p className="mt-0.5 break-words text-sm font-bold text-slate-800">
                      {formatCurrency(result.principal, currency)}
                    </p>
                  </div>

                  <div className="rounded-lg border border-teal-100 bg-white/90 px-3 py-2">
                    <p className="text-[10px] text-slate-500">
                      Total Interest
                    </p>
                    <p className="mt-0.5 break-words text-sm font-bold text-amber-700">
                      {formatCurrency(result.totalInterest, currency)}
                    </p>
                  </div>

                  <div className="rounded-lg border border-teal-100 bg-white/90 px-3 py-2">
                    <p className="text-[10px] text-slate-500">
                      Total Repayment
                    </p>
                    <p className="mt-0.5 break-words text-sm font-bold text-slate-800">
                      {formatCurrency(result.totalPayment, currency)}
                    </p>
                  </div>
                </div>

                {/* Principal vs Interest Bar */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold">
                    <span className="text-teal-700">
                      Principal {principalPercentage.toFixed(1)}%
                    </span>
                    <span className="text-amber-700">
                      Interest {interestPercentage.toFixed(1)}%
                    </span>
                  </div>

                  <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full bg-teal-600"
                      style={{ width: `${principalPercentage}%` }}
                    />
                    <div
                      className="h-full bg-amber-500"
                      style={{ width: `${interestPercentage}%` }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
                <Wallet size={28} className="text-teal-600" />
                <p className="mt-2 text-sm font-semibold text-slate-700">
                  EMI result will appear here
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Enter valid loan details to calculate your monthly EMI.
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
          <div className="mt-3 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck size={14} className="text-teal-600" />
              <span>All calculations happen locally in your browser.</span>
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

        {/* RIGHT BOX: Zero-Scroll Summary & Formula */}
        <aside className="flex flex-col justify-between overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div className="space-y-3">
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <Calculator size={17} className="text-teal-600" />
                EMI Calculator
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Fixed-rate reducing-balance estimate
              </p>
            </div>

            {/* Repayment Summary */}
            <div className="rounded-xl border border-slate-200 p-3">
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                <Clock3 size={13} className="text-teal-600" />
                Repayment Summary
              </p>

              <div className="space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Total Tenure</span>
                  <span className="font-bold text-slate-800">
                    {result ? `${result.totalMonths} months` : "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Monthly EMI</span>
                  <span className="font-bold text-teal-700">
                    {result ? formatCurrency(result.monthlyEMI, currency) : "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Yearly Total</span>
                  <span className="font-bold text-slate-800">
                    {result
                      ? formatCurrency(result.yearlyPayment, currency)
                      : "—"}
                  </span>
                </div>
              </div>
            </div>

            {/* EMI Formula */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <p className="mb-1.5 text-[11px] font-bold text-slate-700">
                EMI Formula
              </p>
              <p className="rounded-lg bg-white px-2.5 py-2 text-center font-mono text-[11px] leading-5 text-slate-700 ring-1 ring-slate-200/80">
                P × r × (1+r)ⁿ / ((1+r)ⁿ − 1)
              </p>
              <p className="mt-1.5 text-[10px] leading-relaxed text-slate-500">
                <strong className="text-slate-700">P</strong> principal ·{" "}
                <strong className="text-slate-700">r</strong> monthly rate ·{" "}
                <strong className="text-slate-700">n</strong> months. At 0%,
                EMI = P ÷ n.
              </p>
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
            <strong className="text-slate-700">Note:</strong> Actual lender
            repayments may include processing fees, taxes, rate changes, or
            insurance.
          </div>
        </aside>
      </div>
    </div>
  );
}
