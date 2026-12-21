"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  Cake,
  Clock3,
  RefreshCw,
  ShieldCheck,
  CheckCircle2,
  CalendarCheck,
  Hourglass,
} from "lucide-react";

function getTodayValue(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseLocalDate(value: string): Date | null {
  if (!value) return null;
  const parts = value.split("-").map(Number);

  if (parts.length !== 3 || parts.some((part) => !Number.isInteger(part))) {
    return null;
  }

  const [year, month, day] = parts;
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  date.setHours(12, 0, 0, 0);
  return date;
}

function daysBetween(start: Date, end: Date): number {
  const startUTC = Date.UTC(
    start.getFullYear(),
    start.getMonth(),
    start.getDate()
  );
  const endUTC = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.round((endUTC - startUTC) / 86400000);
}

function addMonthsClamped(date: Date, months: number): Date {
  const totalMonths = date.getFullYear() * 12 + date.getMonth() + months;
  const year = Math.floor(totalMonths / 12);
  const month = ((totalMonths % 12) + 12) % 12;
  const lastDay = new Date(year, month + 1, 0).getDate();
  const day = Math.min(date.getDate(), lastDay);
  return new Date(year, month, day, 12, 0, 0, 0);
}

interface AgeResult {
  years: number;
  months: number;
  days: number;
  totalDays: number;
  totalWeeks: number;
  remainingWeeksDays: number;
  totalMonths: number;
  nextBirthday: Date;
  daysUntilBirthday: number;
  birthWeekday: string;
  nextBirthdayWeekday: string;
  isBirthday: boolean;
}

function calculateAge(birthDate: Date, asOfDate: Date): AgeResult {
  let totalMonths =
    (asOfDate.getFullYear() - birthDate.getFullYear()) * 12 +
    asOfDate.getMonth() -
    birthDate.getMonth();

  let anniversary = addMonthsClamped(birthDate, totalMonths);

  if (anniversary > asOfDate) {
    totalMonths--;
    anniversary = addMonthsClamped(birthDate, totalMonths);
  }

  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  const days = daysBetween(anniversary, asOfDate);
  const totalDays = daysBetween(birthDate, asOfDate);

  let nextBirthday = addMonthsClamped(
    birthDate,
    (asOfDate.getFullYear() - birthDate.getFullYear()) * 12
  );

  if (nextBirthday <= asOfDate) {
    nextBirthday = addMonthsClamped(nextBirthday, 12);
  }

  const daysUntilBirthday = daysBetween(asOfDate, nextBirthday);

  return {
    years,
    months,
    days,
    totalDays,
    totalWeeks: Math.floor(totalDays / 7),
    remainingWeeksDays: totalDays % 7,
    totalMonths,
    nextBirthday,
    daysUntilBirthday,
    birthWeekday: birthDate.toLocaleDateString("en-IN", {
      weekday: "long",
    }),
    nextBirthdayWeekday: nextBirthday.toLocaleDateString("en-IN", {
      weekday: "long",
    }),
    isBirthday:
      birthDate.getMonth() === asOfDate.getMonth() &&
      addMonthsClamped(
        birthDate,
        (asOfDate.getFullYear() - birthDate.getFullYear()) * 12
      ).getDate() === asOfDate.getDate(),
  };
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatNumber(value: number): string {
  return value.toLocaleString("en-IN");
}

export default function AgeCalculatorWorkspace() {
  const [birthDate, setBirthDate] = useState("");
  const [asOfDate, setAsOfDate] = useState(getTodayValue);
  const [showResult, setShowResult] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const result = useMemo(() => {
    if (!birthDate || !asOfDate) return null;
    const birth = parseLocalDate(birthDate);
    const asOf = parseLocalDate(asOfDate);
    if (!birth || !asOf || birth > asOf) return null;
    return calculateAge(birth, asOf);
  }, [birthDate, asOfDate]);

  const calculate = () => {
    if (!birthDate) {
      setError("Please select your date of birth.");
      setSuccess("");
      setShowResult(false);
      return;
    }

    if (!asOfDate) {
      setError("Please select the calculation date.");
      setSuccess("");
      setShowResult(false);
      return;
    }

    const birth = parseLocalDate(birthDate);
    const asOf = parseLocalDate(asOfDate);

    if (!birth || !asOf) {
      setError("Please enter valid dates.");
      setSuccess("");
      setShowResult(false);
      return;
    }

    if (birth > asOf) {
      setError("Date of birth cannot be after the calculation date.");
      setSuccess("");
      setShowResult(false);
      return;
    }

    setError("");
    setShowResult(true);

    if (birth.getTime() === asOf.getTime()) {
      setSuccess("You are exactly 0 years, 0 months and 0 days old.");
    } else if (result?.isBirthday) {
      setSuccess("Happy Birthday! Your birthday is today.");
    } else {
      setSuccess("Age calculated successfully.");
    }
  };

  const reset = () => {
    setBirthDate("");
    setAsOfDate(getTodayValue());
    setShowResult(false);
    setError("");
    setSuccess("");
  };

  const resultCards = result
    ? [
        {
          label: "Total Days",
          value: formatNumber(result.totalDays),
          icon: CalendarDays,
        },
        {
          label: "Total Weeks",
          value: formatNumber(result.totalWeeks),
          icon: Clock3,
        },
        {
          label: "Total Months",
          value: formatNumber(result.totalMonths),
          icon: Hourglass,
        },
        {
          label: "Next Birthday",
          value: `${formatNumber(result.daysUntilBirthday)}d`,
          icon: Cake,
        },
      ]
    : [];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      {/* Fixed height 2-box grid so page never stretches or scrolls */}
      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-11rem)] lg:grid-cols-12">
        {/* LEFT BOX: Date Inputs + Age Result */}
        <section className="flex min-h-[460px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-8 lg:h-full xl:col-span-9">
          {/* Header */}
          <div className="mb-4 flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-800">
                Calculate Your Age
              </h2>
              <p className="text-xs text-slate-500">
                Enter your date of birth and target date
              </p>
            </div>

            {showResult && result && (
              <span className="rounded-md bg-teal-50 px-2.5 py-1 text-[10px] font-bold text-teal-700">
                CALCULATED
              </span>
            )}
          </div>

          {/* Date Inputs */}
          <div className="grid shrink-0 grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="age-birth-date"
                className="mb-1.5 block text-[11px] font-semibold text-slate-700"
              >
                <span className="flex items-center gap-1.5">
                  <Cake size={14} className="text-teal-600" />
                  Date of Birth
                </span>
              </label>

              <input
                id="age-birth-date"
                type="date"
                value={birthDate}
                max={asOfDate || undefined}
                onChange={(event) => {
                  setBirthDate(event.target.value);
                  setShowResult(false);
                  setError("");
                  setSuccess("");
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm text-slate-700 outline-none transition-colors focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-50"
              />
            </div>

            <div>
              <label
                htmlFor="age-as-of-date"
                className="mb-1.5 block text-[11px] font-semibold text-slate-700"
              >
                <span className="flex items-center gap-1.5">
                  <CalendarCheck size={14} className="text-teal-600" />
                  Calculate Age As Of
                </span>
              </label>

              <input
                id="age-as-of-date"
                type="date"
                value={asOfDate}
                min={birthDate || undefined}
                onChange={(event) => {
                  setAsOfDate(event.target.value);
                  setShowResult(false);
                  setError("");
                  setSuccess("");
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm text-slate-700 outline-none transition-colors focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-50"
              />
            </div>
          </div>

          {/* Result Display Area */}
          <div className="mt-4 flex min-h-0 flex-1 flex-col overflow-auto rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            {showResult && result ? (
              <div className="flex flex-1 flex-col justify-between gap-3">
                {/* Main Age Hero Card */}
                <div className="rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-4 text-center">
                  {result.isBirthday && (
                    <p className="mb-1 text-xs font-bold text-teal-700">
                      <Cake size={13} className="mr-1 inline" />
                      Happy Birthday!
                    </p>
                  )}

                  <p className="text-[11px] font-semibold text-teal-700">
                    Your exact age
                  </p>

                  <div className="mt-2.5 grid grid-cols-3 divide-x divide-teal-200/70">
                    <div>
                      <p className="text-3xl font-extrabold text-slate-800 sm:text-4xl">
                        {result.years}
                      </p>
                      <p className="text-[11px] font-medium text-slate-500">
                        Years
                      </p>
                    </div>
                    <div>
                      <p className="text-3xl font-extrabold text-slate-800 sm:text-4xl">
                        {result.months}
                      </p>
                      <p className="text-[11px] font-medium text-slate-500">
                        Months
                      </p>
                    </div>
                    <div>
                      <p className="text-3xl font-extrabold text-slate-800 sm:text-4xl">
                        {result.days}
                      </p>
                      <p className="text-[11px] font-medium text-slate-500">
                        Days
                      </p>
                    </div>
                  </div>
                </div>

                {/* 4-Column Stat Cards */}
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {resultCards.map((card) => {
                    const Icon = card.icon;
                    return (
                      <div
                        key={card.label}
                        className="rounded-xl border border-slate-200 bg-white p-3"
                      >
                        <Icon size={15} className="text-teal-600" />
                        <p className="mt-1.5 text-lg font-bold text-slate-800">
                          {card.value}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {card.label}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Compact Birthday Details Strip */}
                <div className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs sm:grid-cols-3 sm:divide-x sm:divide-slate-100">
                  <div className="flex items-center justify-between sm:flex-col sm:items-start sm:justify-center">
                    <span className="text-[10px] text-slate-400">Born on</span>
                    <span className="font-semibold text-slate-800">
                      {result.birthWeekday}
                    </span>
                  </div>
                  <div className="flex items-center justify-between sm:flex-col sm:items-start sm:justify-center sm:pl-3">
                    <span className="text-[10px] text-slate-400">
                      Next birthday
                    </span>
                    <span className="font-semibold text-slate-800">
                      {formatDate(result.nextBirthday)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between sm:flex-col sm:items-start sm:justify-center sm:pl-3">
                    <span className="text-[10px] text-slate-400">
                      Next birthday day
                    </span>
                    <span className="font-semibold text-slate-800">
                      {result.nextBirthdayWeekday}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                  <Cake size={24} />
                </div>
                <p className="text-sm font-semibold text-slate-700">
                  Your age will appear here
                </p>
                <p className="mt-1 max-w-sm text-xs text-slate-500">
                  Select your date of birth and click Calculate Age to see your
                  exact age and birthday countdown.
                </p>
              </div>
            )}
          </div>

          {/* Privacy Footer */}
          <div className="mt-3 flex shrink-0 items-center justify-center gap-1.5 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
            <ShieldCheck size={14} className="text-teal-600" />
            Dates are calculated locally in your browser.
          </div>
        </section>

        {/* RIGHT BOX: Zero-Scroll Actions & Info Panel */}
        <aside className="flex flex-col justify-between overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div className="space-y-3">
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <CalendarDays size={17} className="text-teal-600" />
                Age Calculator
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Exact age in years, months & days
              </p>
            </div>

            {/* What You Get */}
            <div className="rounded-xl border border-slate-200 p-3">
              <p className="mb-2 text-[11px] font-bold text-slate-700">
                What You Get
              </p>

              <div className="space-y-2">
                {[
                  "Exact age in years, months & days",
                  "Total days and weeks lived",
                  "Total completed months",
                  "Next birthday countdown",
                  "Birth weekday",
                ].map((item) => (
                  <div key={item} className="flex items-start gap-2">
                    <CheckCircle2
                      size={13}
                      className="mt-0.5 shrink-0 text-teal-600"
                    />
                    <span className="text-[11px] text-slate-600">{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* How It Works */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
              <p className="text-[11px] font-bold text-slate-700">
                How it works
              </p>
              <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                Compares your date of birth with the selected date using
                calendar months, adjusting month-end dates to the last valid
                day.
              </p>
            </div>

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
                className="flex items-start gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-[11px] text-teal-700"
              >
                <CheckCircle2 size={13} className="mt-0.5 shrink-0" />
                {success}
              </p>
            )}
          </div>

          {/* Primary Actions */}
          <div className="mt-3 space-y-1.5">
            <button
              type="button"
              onClick={calculate}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700"
            >
              <CalendarDays size={16} />
              Calculate Age
            </button>

            <button
              type="button"
              onClick={reset}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
            >
              <RefreshCw size={13} />
              Reset
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
