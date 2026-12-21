"use client";

import { useState } from "react";
import {
  BadgePercent,
  Calculator,
  Copy,
  RotateCcw,
  ShieldCheck,
  Tag,
  TrendingDown,
  CheckCircle2,
} from "lucide-react";

type DiscountMode = "percentage" | "fixed";

const QUICK_DISCOUNTS = [5, 10, 15, 20, 25, 50];

export default function DiscountCalculatorWorkspace() {
  const [originalPrice, setOriginalPrice] = useState("2500");
  const [discountValue, setDiscountValue] = useState("20");
  const [discountMode, setDiscountMode] =
    useState<DiscountMode>("percentage");
  const [copied, setCopied] = useState(false);

  const price = Number(originalPrice);
  const discount = Number(discountValue);

  const validPrice =
    originalPrice.trim() !== "" && Number.isFinite(price) && price > 0;

  const validDiscount =
    discountValue.trim() !== "" && Number.isFinite(discount) && discount >= 0;

  const validRange =
    discountMode === "percentage" ? discount <= 100 : discount <= price;

  const isValid = validPrice && validDiscount && validRange;

  const discountAmount = isValid
    ? discountMode === "percentage"
      ? (price * discount) / 100
      : discount
    : 0;

  const finalPrice = isValid ? Math.max(0, price - discountAmount) : 0;

  const effectivePercentage =
    isValid && price > 0 ? (discountAmount / price) * 100 : 0;

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(value);

  const handleReset = () => {
    setOriginalPrice("2500");
    setDiscountValue("20");
    setDiscountMode("percentage");
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!isValid) return;

    const summary = [
      `Original Price: ${formatCurrency(price)}`,
      `Discount: ${formatCurrency(discountAmount)}`,
      `Discount Percentage: ${effectivePercentage.toFixed(2)}%`,
      `Final Price: ${formatCurrency(finalPrice)}`,
      `You Save: ${formatCurrency(discountAmount)}`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      {/* Fixed height 2-box grid so page never stretches or scrolls */}
      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-11rem)] lg:grid-cols-12">
        {/* LEFT BOX: Inputs + Calculation Summary */}
        <section className="flex min-h-[460px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-8 lg:h-full xl:col-span-9">
          {/* Header */}
          <div className="mb-4 flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Calculator size={17} className="text-teal-600" />
              <div>
                <h2 className="text-sm font-bold text-slate-800">
                  Discount Details
                </h2>
                <p className="text-xs text-slate-500">
                  Enter original price and discount to calculate final amount
                </p>
              </div>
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

          {/* Inputs */}
          <div className="shrink-0 space-y-4">
            {/* Price & Discount Value Row */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Original Price */}
              <div>
                <label
                  htmlFor="originalPrice"
                  className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                >
                  Original Price (₹)
                </label>

                <div className="flex items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 focus-within:border-teal-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-teal-50">
                  <span className="border-r border-slate-200 bg-slate-100/70 px-3.5 py-2.5 text-sm font-bold text-slate-500">
                    ₹
                  </span>
                  <input
                    id="originalPrice"
                    type="number"
                    min="0"
                    step="0.01"
                    value={originalPrice}
                    onChange={(e) => {
                      setOriginalPrice(e.target.value);
                      setCopied(false);
                    }}
                    placeholder="Enter original price"
                    className="w-full bg-transparent px-3 py-2.5 text-base font-bold text-slate-800 outline-none"
                  />
                </div>
              </div>

              {/* Discount Value */}
              <div>
                <label
                  htmlFor="discountValue"
                  className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                >
                  {discountMode === "percentage"
                    ? "Discount Percentage (%)"
                    : "Discount Amount (₹)"}
                </label>

                <div className="flex items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 focus-within:border-teal-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-teal-50">
                  <input
                    id="discountValue"
                    type="number"
                    min="0"
                    max={discountMode === "percentage" ? "100" : undefined}
                    step="0.01"
                    value={discountValue}
                    onChange={(e) => {
                      setDiscountValue(e.target.value);
                      setCopied(false);
                    }}
                    placeholder="Enter discount value"
                    className="w-full bg-transparent px-3 py-2.5 text-base font-bold text-slate-800 outline-none"
                  />
                  <span className="border-l border-slate-200 bg-slate-100/70 px-3.5 py-2.5 text-sm font-bold text-slate-500">
                    {discountMode === "percentage" ? "%" : "₹"}
                  </span>
                </div>
              </div>
            </div>

            {/* Discount Type Toggle */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setDiscountMode("percentage");
                  setCopied(false);
                }}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors ${
                  discountMode === "percentage"
                    ? "border-teal-400 bg-teal-50 text-teal-700"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <BadgePercent size={16} />
                Percentage (%)
              </button>

              <button
                type="button"
                onClick={() => {
                  setDiscountMode("fixed");
                  setCopied(false);
                }}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors ${
                  discountMode === "fixed"
                    ? "border-teal-400 bg-teal-50 text-teal-700"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Tag size={15} />
                Fixed Amount (₹)
              </button>
            </div>

            {/* Quick Discount Presets */}
            {discountMode === "percentage" && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[10px] font-semibold text-slate-400">
                  Quick:
                </span>
                {QUICK_DISCOUNTS.map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      setDiscountValue(String(val));
                      setCopied(false);
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      discountValue === String(val)
                        ? "border-teal-300 bg-teal-50 text-teal-700"
                        : "border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:bg-teal-50"
                    }`}
                  >
                    {val}%
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Validation Alert */}
          {!isValid && (
            <div className="mt-3 shrink-0 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {!validPrice
                ? "Please enter a valid original price greater than zero."
                : !validDiscount
                  ? "Please enter a valid discount value."
                  : discountMode === "percentage"
                    ? "Discount percentage cannot exceed 100%."
                    : "Discount amount cannot exceed the original price."}
            </div>
          )}

          {/* Calculation Summary Box */}
          <div className="mt-4 flex min-h-0 flex-1 flex-col justify-center rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
              Calculation Summary
            </h3>

            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">Original Price</span>
                <span className="font-semibold text-slate-800">
                  {isValid ? formatCurrency(price) : "—"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">
                  Discount Applied{" "}
                  {isValid && (
                    <span className="text-xs text-slate-400">
                      ({effectivePercentage.toFixed(2)}%)
                    </span>
                  )}
                </span>
                <span className="font-semibold text-rose-600">
                  {isValid ? `− ${formatCurrency(discountAmount)}` : "—"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-3">
                <span className="font-bold text-slate-700">Final Price</span>
                <span className="text-xl font-extrabold text-teal-700">
                  {isValid ? formatCurrency(finalPrice) : "—"}
                </span>
              </div>
            </div>
          </div>

          {/* Privacy Footer */}
          <div className="mt-3 flex shrink-0 items-center justify-center gap-1.5 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
            <ShieldCheck size={14} className="text-teal-600" />
            All calculations happen locally in your browser.
          </div>
        </section>

        {/* RIGHT BOX: Zero-Scroll Savings & Final Price */}
        <aside className="flex flex-col justify-between overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div className="space-y-3">
            {/* Title */}
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <TrendingDown size={17} className="text-teal-600" />
                Discount Calculator
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Instant final price & savings breakdown
              </p>
            </div>

            {/* Final Price Hero Card */}
            <div className="rounded-xl bg-slate-800 p-4 text-white">
              <p className="text-[11px] text-slate-300">
                Final Payable Price
              </p>
              <p className="mt-1 break-words text-2xl font-extrabold tracking-tight sm:text-3xl">
                {isValid ? formatCurrency(finalPrice) : "—"}
              </p>
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold text-teal-300">
                <BadgePercent size={14} />
                {isValid
                  ? `${effectivePercentage.toFixed(2)}% OFF`
                  : "Enter valid details"}
              </div>
            </div>

            {/* You Save Card */}
            <div className="rounded-xl border border-teal-200 bg-teal-50/70 px-3.5 py-3">
              <p className="text-[11px] font-semibold text-teal-700">
                You Save
              </p>
              <p className="mt-0.5 break-words text-xl font-extrabold text-teal-700">
                {isValid ? formatCurrency(discountAmount) : "—"}
              </p>
            </div>

            {/* Compact Breakdown */}
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Original</span>
                <span className="font-semibold text-slate-700">
                  {isValid ? formatCurrency(price) : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Discount</span>
                <span className="font-semibold text-rose-600">
                  {isValid ? `${effectivePercentage.toFixed(2)}%` : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-2">
                <span className="font-semibold text-slate-700">To Pay</span>
                <span className="font-bold text-slate-900">
                  {isValid ? formatCurrency(finalPrice) : "—"}
                </span>
              </div>
            </div>

            {copied && (
              <p
                role="status"
                className="flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-[11px] text-teal-700"
              >
                <CheckCircle2 size={13} className="shrink-0" />
                Result copied to clipboard.
              </p>
            )}
          </div>

          {/* Copy Button */}
          <div className="mt-3 space-y-1.5">
            <button
              type="button"
              onClick={handleCopy}
              disabled={!isValid}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              <Copy size={15} />
              {copied ? "Copied!" : "Copy Result"}
            </button>

            <p className="text-center text-[10px] text-slate-400">
              INR (₹) formatting · Local calculation
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
