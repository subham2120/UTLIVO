"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  AlarmClock,
  ArrowLeftRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  Flag,
  Globe2,
  HardDrive,
  Info,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Ruler,
  Timer,
} from "lucide-react";

function formatNumber(value: number, digits = 6) {
  if (!Number.isFinite(value)) return "Cannot calculate";

  return value.toLocaleString("en-US", {
    maximumFractionDigits: digits,
  });
}

function todayLocal() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function localDateTimeValue() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");

  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

/* -------------------------------------------------------
   1. UNIT CONVERTER
------------------------------------------------------- */

type UnitDefinition = {
  id: string;
  label: string;
  factor: number;
};

const UNIT_CATEGORIES = {
  Length: [
    { id: "mm", label: "Millimeter (mm)", factor: 0.001 },
    { id: "cm", label: "Centimeter (cm)", factor: 0.01 },
    { id: "m", label: "Meter (m)", factor: 1 },
    { id: "km", label: "Kilometer (km)", factor: 1000 },
    { id: "in", label: "Inch (in)", factor: 0.0254 },
    { id: "ft", label: "Foot (ft)", factor: 0.3048 },
    { id: "yd", label: "Yard (yd)", factor: 0.9144 },
    { id: "mi", label: "Mile (mi)", factor: 1609.344 },
  ],
  Mass: [
    { id: "mg", label: "Milligram (mg)", factor: 0.000001 },
    { id: "g", label: "Gram (g)", factor: 0.001 },
    { id: "kg", label: "Kilogram (kg)", factor: 1 },
    { id: "tonne", label: "Metric Tonne", factor: 1000 },
    { id: "oz", label: "Ounce (oz)", factor: 0.028349523125 },
    { id: "lb", label: "Pound (lb)", factor: 0.45359237 },
  ],
  Temperature: [
    { id: "C", label: "Celsius (°C)", factor: 1 },
    { id: "F", label: "Fahrenheit (°F)", factor: 1 },
    { id: "K", label: "Kelvin (K)", factor: 1 },
  ],
  Area: [
    { id: "m2", label: "Square Meter (m²)", factor: 1 },
    { id: "km2", label: "Square Kilometer (km²)", factor: 1000000 },
    { id: "cm2", label: "Square Centimeter (cm²)", factor: 0.0001 },
    { id: "ft2", label: "Square Foot (ft²)", factor: 0.09290304 },
    { id: "acre", label: "Acre", factor: 4046.8564224 },
    { id: "hectare", label: "Hectare", factor: 10000 },
  ],
  Volume: [
    { id: "ml", label: "Milliliter (mL)", factor: 0.001 },
    { id: "l", label: "Liter (L)", factor: 1 },
    { id: "m3", label: "Cubic Meter (m³)", factor: 1000 },
    { id: "gal", label: "US Gallon", factor: 3.785411784 },
    { id: "cup", label: "US Cup", factor: 0.2365882365 },
  ],
  Speed: [
    { id: "ms", label: "Meter per Second (m/s)", factor: 1 },
    { id: "kmh", label: "Kilometer per Hour (km/h)", factor: 1 / 3.6 },
    { id: "mph", label: "Mile per Hour (mph)", factor: 0.44704 },
    { id: "knot", label: "Knot (kn)", factor: 0.5144444444 },
  ],
  Time: [
    { id: "ms", label: "Millisecond (ms)", factor: 0.001 },
    { id: "s", label: "Second (s)", factor: 1 },
    { id: "min", label: "Minute (min)", factor: 60 },
    { id: "h", label: "Hour (h)", factor: 3600 },
    { id: "day", label: "Day", factor: 86400 },
    { id: "week", label: "Week", factor: 604800 },
  ],
} satisfies Record<string, UnitDefinition[]>;

type UnitCategory = keyof typeof UNIT_CATEGORIES;

function temperatureToCelsius(value: number, unit: string) {
  if (unit === "F") return (value - 32) * (5 / 9);
  if (unit === "K") return value - 273.15;
  return value;
}

function celsiusToTemperature(value: number, unit: string) {
  if (unit === "F") return value * (9 / 5) + 32;
  if (unit === "K") return value + 273.15;
  return value;
}

export function UnitConverterWorkspace() {
  const [category, setCategory] = useState<UnitCategory>("Length");
  const [value, setValue] = useState("1");
  const [from, setFrom] = useState("m");
  const [to, setTo] = useState("km");
  const [copied, setCopied] = useState(false);

  const units = UNIT_CATEGORIES[category];
  const number = value.trim() === "" ? NaN : Number(value);

  let converted = NaN;

  if (Number.isFinite(number)) {
    if (category === "Temperature") {
      converted = celsiusToTemperature(
        temperatureToCelsius(number, from),
        to
      );
    } else {
      const fromUnit = units.find((unit) => unit.id === from);
      const toUnit = units.find((unit) => unit.id === to);

      if (fromUnit && toUnit) {
        converted = (number * fromUnit.factor) / toUnit.factor;
      }
    }
  }

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  const changeCategory = (next: UnitCategory) => {
    const nextUnits = UNIT_CATEGORIES[next];
    setCategory(next);
    setFrom(nextUnits[0].id);
    setTo(nextUnits[1].id);
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!Number.isFinite(converted)) return;
    await navigator.clipboard?.writeText(String(converted));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 px-3 py-4 sm:px-6 sm:py-6">
      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
        {(Object.keys(UNIT_CATEGORIES) as UnitCategory[]).map((item) => {
          const active = category === item;
          return (
            <button
              key={item}
              type="button"
              onClick={() => changeCategory(item)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                active
                  ? "bg-teal-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-800"
              }`}
            >
              {item}
            </button>
          );
        })}
      </div>

      {/* Main Conversion Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-7">
        <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-[1fr_auto_1fr]">
          {/* FROM Panel */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                From
              </span>
              <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 shadow-xs">
                {from}
              </span>
            </div>

            <input
              type="number"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder="Enter value"
              className="mb-3 w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-2xl font-bold text-slate-800 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100 sm:text-3xl"
            />

            <select
              value={from}
              onChange={(event) => setFrom(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            >
              {units.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.label}
                </option>
              ))}
            </select>
          </div>

          {/* SWAP Button */}
          <div className="flex justify-center">
            <button
              type="button"
              onClick={swap}
              aria-label="Swap units"
              className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-teal-200 bg-teal-50 text-teal-700 shadow-sm transition hover:bg-teal-600 hover:text-white active:scale-95"
            >
              <ArrowLeftRight size={20} />
            </button>
          </div>

          {/* TO Panel */}
          <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
                To (Result)
              </span>
              <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-teal-700 shadow-xs">
                {to}
              </span>
            </div>

            <div className="mb-3 flex min-h-[60px] items-center rounded-xl border border-teal-200/80 bg-white px-4 py-3 sm:min-h-[66px]">
              <p className="break-all text-2xl font-bold text-slate-800 sm:text-3xl">
                {Number.isFinite(converted)
                  ? formatNumber(converted, 8)
                  : "—"}
              </p>
            </div>

            <select
              value={to}
              onChange={(event) => setTo(event.target.value)}
              className="w-full rounded-xl border border-teal-200/80 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            >
              {units.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5 flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row">
          <p className="inline-flex items-center gap-2 text-xs text-slate-500">
            <Info size={14} className="shrink-0 text-teal-600" />
            Temperature uses Celsius as the internal reference; other units use
            standard factors.
          </p>

          <button
            type="button"
            onClick={handleCopy}
            disabled={!Number.isFinite(converted)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 active:scale-[0.99] disabled:opacity-40 sm:w-auto"
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? "Copied!" : "Copy Result"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------
   2. CURRENCY CONVERTER
------------------------------------------------------- */

const CURRENCIES = [
  ["USD", "US Dollar", "$"],
  ["INR", "Indian Rupee", "₹"],
  ["EUR", "Euro", "€"],
  ["GBP", "British Pound", "£"],
  ["JPY", "Japanese Yen", "¥"],
  ["AUD", "Australian Dollar", "A$"],
  ["CAD", "Canadian Dollar", "C$"],
  ["CHF", "Swiss Franc", "CHF"],
  ["CNY", "Chinese Yuan", "¥"],
  ["SGD", "Singapore Dollar", "S$"],
  ["AED", "UAE Dirham", "د.إ"],
  ["NZD", "New Zealand Dollar", "NZ$"],
  ["HKD", "Hong Kong Dollar", "HK$"],
  ["KRW", "South Korean Won", "₩"],
  ["THB", "Thai Baht", "฿"],
  ["MYR", "Malaysian Ringgit", "RM"],
  ["IDR", "Indonesian Rupiah", "Rp"],
  ["PHP", "Philippine Peso", "₱"],
  ["BDT", "Bangladeshi Taka", "৳"],
  ["PKR", "Pakistani Rupee", "₨"],
  ["NPR", "Nepalese Rupee", "रू"],
  ["SAR", "Saudi Riyal", "﷼"],
  ["ZAR", "South African Rand", "R"],
  ["BRL", "Brazilian Real", "R$"],
  ["MXN", "Mexican Peso", "$"],
  ["SEK", "Swedish Krona", "kr"],
  ["NOK", "Norwegian Krone", "kr"],
  ["DKK", "Danish Krone", "kr"],
  ["PLN", "Polish Zloty", "zł"],
  ["TRY", "Turkish Lira", "₺"],
] as const;

type CurrencyRate = {
  date: string;
  base: string;
  quote: string;
  rate: number;
};

export function CurrencyConverterWorkspace() {
  const [amount, setAmount] = useState("1");
  const [from, setFrom] = useState("USD");
  const [to, setTo] = useState("INR");
  const [rate, setRate] = useState<CurrencyRate | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const number = amount.trim() === "" ? NaN : Number(amount);
  const result = rate && Number.isFinite(number) ? number * rate.rate : NaN;

  const fromMeta = CURRENCIES.find(([code]) => code === from);
  const toMeta = CURRENCIES.find(([code]) => code === to);

  const loadRate = async () => {
    if (!Number.isFinite(number) || number < 0) {
      setError("Enter a valid amount greater than or equal to zero.");
      return;
    }

    setError("");
    setLoading(true);
    setRate(null);

    try {
      if (from === to) {
        setRate({
          date: new Date().toISOString().slice(0, 10),
          base: from,
          quote: to,
          rate: 1,
        });
        return;
      }

      const response = await fetch(
        `https://api.frankfurter.dev/v2/rate/${encodeURIComponent(from)}/${encodeURIComponent(to)}`
      );

      if (!response.ok) {
        throw new Error(
          "Could not retrieve this currency pair. Try another currency."
        );
      }

      const data = (await response.json()) as CurrencyRate;

      if (!Number.isFinite(data.rate)) {
        throw new Error("The API returned an invalid exchange rate.");
      }

      setRate(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to fetch exchange rates."
      );
    } finally {
      setLoading(false);
    }
  };

  const swap = () => {
    setFrom(to);
    setTo(from);
    setRate(null);
    setError("");
  };

  const formattedResult = Number.isFinite(result)
    ? new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: to,
        maximumFractionDigits: 4,
      }).format(result)
    : "—";

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 px-3 py-4 sm:px-6 sm:py-6">
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Input Card */}
        <section className="space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-7">
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Amount to convert
            </label>
            <div className="flex items-center rounded-2xl border border-slate-200 bg-slate-50/70 px-4 focus-within:border-teal-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-teal-100">
              <span className="mr-2 text-lg font-bold text-slate-400">
                {fromMeta?.[2] || from}
              </span>
              <input
                type="number"
                min="0"
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value);
                  setRate(null);
                  setError("");
                }}
                className="w-full bg-transparent py-3.5 text-2xl font-bold text-slate-800 outline-none"
                placeholder="0.00"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5">
              <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                From
              </span>
              <select
                value={from}
                onChange={(event) => {
                  setFrom(event.target.value);
                  setRate(null);
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 outline-none focus:border-teal-500"
              >
                {CURRENCIES.map(([code, name, symbol]) => (
                  <option key={code} value={code}>
                    {code} ({symbol}) — {name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={swap}
              aria-label="Swap currencies"
              className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-full border border-teal-200 bg-teal-50 text-teal-700 transition hover:bg-teal-600 hover:text-white active:scale-95"
            >
              <ArrowLeftRight size={18} />
            </button>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5">
              <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                To
              </span>
              <select
                value={to}
                onChange={(event) => {
                  setTo(event.target.value);
                  setRate(null);
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 outline-none focus:border-teal-500"
              >
                {CURRENCIES.map(([code, name, symbol]) => (
                  <option key={code} value={code}>
                    {code} ({symbol}) — {name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={loadRate}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-700 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800 active:scale-[0.99] disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Fetching Live Rate...
              </>
            ) : (
              <>
                <ArrowLeftRight size={18} />
                Convert Currency
              </>
            )}
          </button>

          {error && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </section>

        {/* Right: Result Card */}
        <aside className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
              Converted Amount
            </p>
            <div className="mt-3 rounded-2xl border border-teal-200 bg-teal-50/60 p-5">
              <p className="break-all text-3xl font-extrabold text-slate-800 sm:text-4xl">
                {formattedResult}
              </p>
              <p className="mt-2 text-xs font-medium text-teal-800">
                {rate
                  ? `${amount} ${from} = ${formatNumber(result, 4)} ${to}`
                  : "Click Convert Currency to fetch the latest rate."}
              </p>
            </div>

            {rate && (
              <div className="mt-4 space-y-2.5 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="text-slate-500">Exchange rate</span>
                  <span className="font-bold text-slate-800">
                    1 {from} = {formatNumber(rate.rate, 6)} {to}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-slate-500">Rate date</span>
                  <span className="font-semibold text-slate-700">
                    {rate.date}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-slate-500">Data source</span>
                  <span className="font-semibold text-slate-700">
                    Frankfurter API
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-5 text-amber-800">
            Reference rates may differ from bank, card, or cash-exchange rates.
            Internet access is required to fetch rates.
          </div>
        </aside>
      </div>
    </div>
  );
}

/* -------------------------------------------------------
   3. TIME ZONE CONVERTER
------------------------------------------------------- */

const TIME_ZONES = [
  "UTC",
  "Asia/Kolkata",
  "Asia/Dubai",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Asia/Shanghai",
  "Asia/Bangkok",
  "Asia/Kathmandu",
  "Asia/Dhaka",
  "Asia/Jakarta",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Europe/Moscow",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Toronto",
  "America/Vancouver",
  "Australia/Sydney",
  "Australia/Perth",
  "Pacific/Auckland",
];

function zonedLocalToDate(localValue: string, timeZone: string) {
  const match = localValue.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);

  if (!match) throw new Error("Enter a valid local date and time.");

  const [, y, mo, d, h, mi] = match;
  const desired = Date.UTC(
    Number(y),
    Number(mo) - 1,
    Number(d),
    Number(h),
    Number(mi),
    0
  );

  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  const getRepresentedLocalTime = (date: Date) => {
    const parts = formatter.formatToParts(date);
    const values: Record<string, string> = {};

    for (const part of parts) {
      values[part.type] = part.value;
    }

    return Date.UTC(
      Number(values.year),
      Number(values.month) - 1,
      Number(values.day),
      Number(values.hour),
      Number(values.minute),
      Number(values.second)
    );
  };

  let candidate = desired;

  for (let attempt = 0; attempt < 5; attempt++) {
    const actual = getRepresentedLocalTime(new Date(candidate));
    const difference = desired - actual;

    if (difference === 0) break;
    candidate += difference;
  }

  const finalDate = new Date(candidate);
  const finalParts = formatter.formatToParts(finalDate);
  const finalValues: Record<string, string> = {};

  for (const part of finalParts) {
    finalValues[part.type] = part.value;
  }

  const reconstructed = `${finalValues.year}-${finalValues.month}-${finalValues.day}T${finalValues.hour}:${finalValues.minute}`;

  if (reconstructed !== localValue) {
    throw new Error(
      "This local time may not exist because of a daylight-saving clock change."
    );
  }

  return finalDate;
}

export function TimeZoneConverterWorkspace() {
  const [dateTime, setDateTime] = useState(localDateTimeValue);
  const [fromZone, setFromZone] = useState("Asia/Kolkata");
  const [toZone, setToZone] = useState("America/New_York");
  const [converted, setConverted] = useState<Date | null>(null);
  const [error, setError] = useState("");

  const convert = () => {
    try {
      const date = zonedLocalToDate(dateTime, fromZone);
      setConverted(date);
      setError("");
    } catch (err) {
      setConverted(null);
      setError(
        err instanceof Error ? err.message : "Unable to convert this time."
      );
    }
  };

  const swap = () => {
    setFromZone(toZone);
    setToZone(fromZone);
    setConverted(null);
    setError("");
  };

  const output = converted
    ? new Intl.DateTimeFormat("en-GB", {
        timeZone: toZone,
        dateStyle: "full",
        timeStyle: "long",
      }).format(converted)
    : null;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 px-3 py-4 sm:px-6 sm:py-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-[1fr_auto_1fr]">
          {/* Source Zone Panel */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                <Clock3 size={14} />
                Source Time Zone
              </div>

              <select
                value={fromZone}
                onChange={(event) => {
                  setFromZone(event.target.value);
                  setConverted(null);
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              >
                {TIME_ZONES.map((zone) => (
                  <option key={zone}>{zone}</option>
                ))}
              </select>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600">
                  Date & Time
                </label>
                <input
                  type="datetime-local"
                  value={dateTime}
                  onChange={(event) => {
                    setDateTime(event.target.value);
                    setConverted(null);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-medium text-slate-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
              </div>
            </div>
          </div>

          {/* Swap Button */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={swap}
              aria-label="Swap time zones"
              className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-teal-200 bg-teal-50 text-teal-700 shadow-sm transition hover:bg-teal-600 hover:text-white active:scale-95"
            >
              <ArrowLeftRight size={20} />
            </button>
          </div>

          {/* Destination Zone Panel */}
          <div className="flex flex-col justify-between rounded-2xl border border-teal-200 bg-teal-50/50 p-4 sm:p-5">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-700">
                <Globe2 size={14} />
                Destination Time Zone
              </div>

              <select
                value={toZone}
                onChange={(event) => {
                  setToZone(event.target.value);
                  setConverted(null);
                }}
                className="w-full rounded-xl border border-teal-200/80 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              >
                {TIME_ZONES.map((zone) => (
                  <option key={zone}>{zone}</option>
                ))}
              </select>

              <div className="rounded-xl border border-teal-200/80 bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Converted Time
                </p>
                <p className="mt-1.5 text-base font-bold text-slate-800 sm:text-lg">
                  {output || "Click Convert Time below"}
                </p>
                {converted && (
                  <p className="mt-2 font-mono text-xs text-teal-700">
                    UTC: {converted.toISOString()}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={convert}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-700 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800 active:scale-[0.99]"
        >
          <Globe2 size={18} />
          Convert Time
        </button>

        {error && (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <p className="mt-4 text-center text-xs text-slate-500">
          Time-zone rules and daylight-saving adjustments use your browser&apos;s
          internationalization database.
        </p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------
   4. DATE DIFFERENCE CALCULATOR
------------------------------------------------------- */

export function DateDifferenceCalculatorWorkspace() {
  const today = todayLocal();

  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrow = [
    tomorrowDate.getFullYear(),
    String(tomorrowDate.getMonth() + 1).padStart(2, "0"),
    String(tomorrowDate.getDate()).padStart(2, "0"),
  ].join("-");

  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(tomorrow);
  const [inclusive, setInclusive] = useState(false);

  const valid = Boolean(startDate && endDate);

  const start = valid ? Date.parse(`${startDate}T00:00:00Z`) : NaN;
  const end = valid ? Date.parse(`${endDate}T00:00:00Z`) : NaN;

  const earlier = Math.min(start, end);
  const later = Math.max(start, end);

  const rawDays = Number.isFinite(earlier)
    ? Math.round((later - earlier) / 86400000)
    : NaN;

  const dayCount = Number.isFinite(rawDays)
    ? rawDays + (inclusive ? 1 : 0)
    : NaN;

  let workingDays = 0;

  if (Number.isFinite(earlier) && Number.isFinite(later)) {
    const cursor = new Date(earlier);
    const last = later + (inclusive ? 0 : -86400000);

    while (cursor.getTime() <= last) {
      const weekday = cursor.getUTCDay();
      if (weekday !== 0 && weekday !== 6) {
        workingDays++;
      }
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
  }

  const weeks = Math.floor(Math.max(0, dayCount) / 7);
  const remainingDays = Math.max(0, dayCount) % 7;

  const direction =
    start === end
      ? "Same date selected"
      : start < end
        ? "End date is after start date"
        : "End date is before start date";

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 px-3 py-4 sm:px-6 sm:py-6">
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Date Selection */}
        <section className="space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-7">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-semibold text-slate-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                End Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-semibold text-slate-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              />
            </div>
          </div>

          {/* Visual Range Indicator */}
          <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-600">
              <span>{startDate || "Start"}</span>
              <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] text-teal-700">
                {direction}
              </span>
              <span>{endDate || "End"}</span>
            </div>
            <div className="mt-3 flex items-center">
              <span className="h-3 w-3 rounded-full bg-teal-600" />
              <span className="h-1 flex-1 bg-teal-200" />
              <span className="h-3 w-3 rounded-full bg-slate-700" />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-slate-200 p-4 transition hover:bg-slate-50">
            <input
              type="checkbox"
              checked={inclusive}
              onChange={(event) => setInclusive(event.target.checked)}
              className="h-4 w-4 accent-teal-600"
            />
            <div>
              <p className="text-sm font-semibold text-slate-800">
                Include both start and end dates
              </p>
              <p className="text-xs text-slate-500">
                Adds 1 day to the total count when enabled.
              </p>
            </div>
          </label>
        </section>

        {/* Right: Results */}
        <aside className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-5">
          <div className="space-y-4">
            <div className="rounded-2xl border border-teal-200 bg-teal-50/60 p-5 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                Total Calendar Days
              </p>
              <p className="mt-2 text-5xl font-extrabold tracking-tight text-slate-800">
                {Number.isFinite(dayCount) ? dayCount : "—"}
              </p>
              <p className="mt-2 text-xs font-medium text-teal-800">
                {weeks} weeks and {remainingDays} days
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                <p className="text-xs font-medium text-slate-500">Weeks</p>
                <p className="mt-1.5 text-2xl font-bold text-slate-800">
                  {Number.isFinite(dayCount) ? (dayCount / 7).toFixed(2) : "—"}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                <p className="text-xs font-medium text-slate-500">
                  Working Days
                </p>
                <p className="mt-1.5 text-2xl font-bold text-slate-800">
                  {Number.isFinite(dayCount) ? workingDays : "—"}
                </p>
              </div>
            </div>
          </div>

          <p className="text-xs leading-5 text-slate-500">
            Working days count Monday through Friday. Public holidays are not
            excluded.
          </p>
        </aside>
      </div>
    </div>
  );
}

/* -------------------------------------------------------
   5. DATA SIZE CONVERTER
------------------------------------------------------- */

export function DataSizeConverterWorkspace() {
  const [value, setValue] = useState("1");
  const [from, setFrom] = useState(2);
  const [to, setTo] = useState(3);
  const [standard, setStandard] = useState<"decimal" | "binary">("decimal");

  const base = standard === "decimal" ? 1000 : 1024;
  const labels =
    standard === "decimal"
      ? [
          "Byte (B)",
          "Kilobyte (KB)",
          "Megabyte (MB)",
          "Gigabyte (GB)",
          "Terabyte (TB)",
          "Petabyte (PB)",
        ]
      : [
          "Byte (B)",
          "Kibibyte (KiB)",
          "Mebibyte (MiB)",
          "Gibibyte (GiB)",
          "Tebibyte (TiB)",
          "Pebibyte (PiB)",
        ];

  const number = value.trim() === "" ? NaN : Number(value);
  const result = Number.isFinite(number)
    ? (number * Math.pow(base, from)) / Math.pow(base, to)
    : NaN;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 px-3 py-4 sm:px-6 sm:py-6">

      {/* Standard Selector */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setStandard("decimal")}
          className={`flex items-center justify-between rounded-2xl border p-4 text-left transition ${
            standard === "decimal"
              ? "border-teal-300 bg-teal-50 shadow-xs"
              : "border-slate-200 bg-white hover:bg-slate-50"
          }`}
        >
          <div>
            <p className="text-sm font-bold text-slate-800">Decimal (SI)</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Base 1,000 — 1 KB = 1,000 B
            </p>
          </div>
          {standard === "decimal" && (
            <CheckCircle2 size={20} className="text-teal-600" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setStandard("binary")}
          className={`flex items-center justify-between rounded-2xl border p-4 text-left transition ${
            standard === "binary"
              ? "border-teal-300 bg-teal-50 shadow-xs"
              : "border-slate-200 bg-white hover:bg-slate-50"
          }`}
        >
          <div>
            <p className="text-sm font-bold text-slate-800">Binary (IEC)</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Base 1,024 — 1 KiB = 1,024 B
            </p>
          </div>
          {standard === "binary" && (
            <CheckCircle2 size={20} className="text-teal-600" />
          )}
        </button>
      </div>

      {/* Conversion Panels */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-[1fr_auto_1fr]">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
            <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Input Size
            </span>
            <input
              type="number"
              min="0"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              className="mb-3 w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-2xl font-bold text-slate-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            />
            <select
              value={from}
              onChange={(event) => setFrom(Number(event.target.value))}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 outline-none focus:border-teal-500"
            >
              {labels.map((label, index) => (
                <option key={label} value={index}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => {
                setFrom(to);
                setTo(from);
              }}
              aria-label="Swap units"
              className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-teal-200 bg-teal-50 text-teal-700 shadow-sm transition hover:bg-teal-600 hover:text-white active:scale-95"
            >
              <ArrowLeftRight size={20} />
            </button>
          </div>

          <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-4 sm:p-5">
            <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-teal-700">
              Converted Size
            </span>
            <div className="mb-3 flex min-h-[60px] items-center rounded-xl border border-teal-200/80 bg-white px-4 py-3">
              <p className="break-all text-2xl font-bold text-slate-800">
                {Number.isFinite(result) ? formatNumber(result, 10) : "—"}
              </p>
            </div>
            <select
              value={to}
              onChange={(event) => setTo(Number(event.target.value))}
              className="w-full rounded-xl border border-teal-200/80 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 outline-none focus:border-teal-500"
            >
              {labels.map((label, index) => (
                <option key={label} value={index}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5 rounded-2xl bg-slate-50 p-4 text-xs leading-5 text-slate-600">
          <span className="font-semibold text-slate-800">Reference: </span>
          Decimal uses powers of 1,000 (commonly used by storage manufacturers).
          Binary uses powers of 1,024 (commonly used by operating systems).
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------
   6. STOPWATCH
------------------------------------------------------- */

function formatStopwatch(milliseconds: number) {
  const safe = Math.max(0, milliseconds);
  const centiseconds = Math.floor((safe % 1000) / 10);
  const seconds = Math.floor(safe / 1000) % 60;
  const minutes = Math.floor(safe / 60000) % 60;
  const hours = Math.floor(safe / 3600000);

  return (
    [
      String(hours).padStart(2, "0"),
      String(minutes).padStart(2, "0"),
      String(seconds).padStart(2, "0"),
    ].join(":") + `.${String(centiseconds).padStart(2, "0")}`
  );
}

export function StopwatchWorkspace() {
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [laps, setLaps] = useState<number[]>([]);

  const baseElapsed = useRef(0);
  const startedAt = useRef(0);

  useEffect(() => {
    if (!running) return;

    const interval = window.setInterval(() => {
      setElapsed(baseElapsed.current + (Date.now() - startedAt.current));
    }, 30);

    return () => window.clearInterval(interval);
  }, [running]);

  const start = () => {
    if (running) return;
    startedAt.current = Date.now();
    setRunning(true);
  };

  const pause = () => {
    if (!running) return;
    const current = baseElapsed.current + (Date.now() - startedAt.current);
    baseElapsed.current = current;
    setElapsed(current);
    setRunning(false);
  };

  const reset = () => {
    setRunning(false);
    baseElapsed.current = 0;
    startedAt.current = 0;
    setElapsed(0);
    setLaps([]);
  };

  const addLap = () => {
    if (!running) return;
    const current = baseElapsed.current + (Date.now() - startedAt.current);
    setLaps((previous) => [current, ...previous]);
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 px-3 py-4 sm:px-6 sm:py-6">

      <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-10">
        <div className="mb-4 flex justify-center">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              running
                ? "bg-teal-50 text-teal-700"
                : elapsed > 0
                  ? "bg-amber-50 text-amber-700"
                  : "bg-slate-100 text-slate-600"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                running
                  ? "animate-pulse bg-teal-500"
                  : elapsed > 0
                    ? "bg-amber-500"
                    : "bg-slate-400"
              }`}
            />
            {running ? "Running" : elapsed > 0 ? "Paused" : "Ready"}
          </span>
        </div>

        <p className="font-mono text-5xl font-extrabold tracking-tight text-slate-800 sm:text-7xl">
          {formatStopwatch(elapsed)}
        </p>

        <div className="mx-auto mt-8 flex max-w-lg flex-wrap justify-center gap-3">
          {!running ? (
            <button
              type="button"
              onClick={start}
              className="inline-flex items-center gap-2 rounded-2xl bg-teal-600 px-8 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-700 active:scale-95"
            >
              <Play size={18} />
              {elapsed > 0 ? "Resume" : "Start"}
            </button>
          ) : (
            <button
              type="button"
              onClick={pause}
              className="inline-flex items-center gap-2 rounded-2xl bg-slate-700 px-8 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800 active:scale-95"
            >
              <Pause size={18} />
              Pause
            </button>
          )}

          <button
            type="button"
            onClick={addLap}
            disabled={!running}
            className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 active:scale-95 disabled:opacity-40"
          >
            <Flag size={17} />
            Lap
          </button>

          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-95"
          >
            <RotateCcw size={17} />
            Reset
          </button>
        </div>
      </div>

      {/* Lap History Table */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-bold text-slate-800">
            Lap History ({laps.length})
          </h2>
          {laps.length > 0 && (
            <span className="text-xs text-slate-400">Newest first</span>
          )}
        </div>

        {laps.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-400">
            Start the stopwatch and click Lap to record times.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Lap</th>
                  <th className="px-5 py-3">Split</th>
                  <th className="px-5 py-3 text-right">Total Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {laps.map((lap, index) => {
                  const previousLap = laps[index + 1] ?? 0;
                  const split = lap - previousLap;
                  return (
                    <tr
                      key={`${lap}-${index}`}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-3 font-semibold text-slate-700">
                        Lap {laps.length - index}
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-teal-700">
                        +{formatStopwatch(split)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono font-bold text-slate-800">
                        {formatStopwatch(lap)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------
   7. TIMER
------------------------------------------------------- */

function formatCountdown(milliseconds: number) {
  const totalSeconds = Math.ceil(Math.max(0, milliseconds) / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [
    String(hours).padStart(2, "0"),
    String(minutes).padStart(2, "0"),
    String(seconds).padStart(2, "0"),
  ].join(":");
}

export function TimerWorkspace() {
  const [hours, setHours] = useState("0");
  const [minutes, setMinutes] = useState("5");
  const [seconds, setSeconds] = useState("0");

  const [remaining, setRemaining] = useState(0);
  const [totalDuration, setTotalDuration] = useState(0);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [error, setError] = useState("");

  const deadline = useRef(0);

  useEffect(() => {
    if (!running) return;

    const interval = window.setInterval(() => {
      const next = Math.max(0, deadline.current - Date.now());
      setRemaining(next);

      if (next <= 0) {
        setRunning(false);
        setFinished(true);
      }
    }, 100);

    return () => window.clearInterval(interval);
  }, [running]);

  const start = () => {
    if (running) return;

    setError("");
    const h = Number(hours);
    const m = Number(minutes);
    const s = Number(seconds);

    if (
      !Number.isInteger(h) ||
      !Number.isInteger(m) ||
      !Number.isInteger(s) ||
      h < 0 ||
      h > 23 ||
      m < 0 ||
      m > 59 ||
      s < 0 ||
      s > 59
    ) {
      setError("Enter hours from 0–23 and minutes/seconds from 0–59.");
      return;
    }

    const duration =
      remaining > 0 ? remaining : (h * 3600 + m * 60 + s) * 1000;

    if (duration <= 0) {
      setError("Set a timer duration greater than zero.");
      return;
    }

    if (remaining <= 0) {
      setTotalDuration(duration);
    }

    setFinished(false);
    deadline.current = Date.now() + duration;
    setRemaining(duration);
    setRunning(true);
  };

  const pause = () => {
    if (!running) return;
    const next = Math.max(0, deadline.current - Date.now());
    setRemaining(next);
    setRunning(false);
  };

  const reset = () => {
    setRunning(false);
    setRemaining(0);
    setTotalDuration(0);
    setFinished(false);
    setError("");
    deadline.current = 0;
  };

  const radius = 92;
  const circumference = 2 * Math.PI * radius;
  const progressFraction =
    totalDuration > 0 ? Math.min(1, Math.max(0, remaining / totalDuration)) : 1;
  const strokeDashoffset = circumference * (1 - progressFraction);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 px-3 py-4 sm:px-6 sm:py-6">
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Inputs & Presets */}
        <section className="flex flex-col justify-between space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-6">
          <div>
            <h2 className="mb-4 text-sm font-bold text-slate-800">
              Timer Duration
            </h2>

            <div className="grid grid-cols-3 gap-3">
              <label>
                <span className="mb-1.5 block text-center text-xs font-semibold text-slate-500">
                  Hours
                </span>
                <input
                  type="number"
                  min="0"
                  max="23"
                  value={hours}
                  disabled={running || remaining > 0}
                  onChange={(event) => setHours(event.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 px-3 py-3.5 text-center text-2xl font-bold text-slate-800 outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-100 disabled:opacity-60"
                />
              </label>

              <label>
                <span className="mb-1.5 block text-center text-xs font-semibold text-slate-500">
                  Minutes
                </span>
                <input
                  type="number"
                  min="0"
                  max="59"
                  value={minutes}
                  disabled={running || remaining > 0}
                  onChange={(event) => setMinutes(event.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 px-3 py-3.5 text-center text-2xl font-bold text-slate-800 outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-100 disabled:opacity-60"
                />
              </label>

              <label>
                <span className="mb-1.5 block text-center text-xs font-semibold text-slate-500">
                  Seconds
                </span>
                <input
                  type="number"
                  min="0"
                  max="59"
                  value={seconds}
                  disabled={running || remaining > 0}
                  onChange={(event) => setSeconds(event.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 px-3 py-3.5 text-center text-2xl font-bold text-slate-800 outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-100 disabled:opacity-60"
                />
              </label>
            </div>

            <div className="mt-5">
              <p className="mb-2 text-xs font-semibold text-slate-500">
                Quick Presets
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { label: "1 min", h: 0, m: 1, s: 0 },
                  { label: "5 min", h: 0, m: 5, s: 0 },
                  { label: "10 min", h: 0, m: 10, s: 0 },
                  { label: "30 min", h: 0, m: 30, s: 0 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setRunning(false);
                      setRemaining(0);
                      setTotalDuration(0);
                      setFinished(false);
                      setError("");
                      setHours(String(preset.h));
                      setMinutes(String(preset.m));
                      setSeconds(String(preset.s));
                    }}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          <p className="rounded-xl bg-slate-50 p-3.5 text-xs leading-5 text-slate-500">
            Uses your system clock for accurate countdown tracking. Keep this
            tab open while the timer runs.
          </p>
        </section>

        {/* Right: Circular Countdown Ring */}
        <aside className="flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-6">
          <div className="relative flex h-56 w-56 items-center justify-center">
            <svg
              className="h-full w-full -rotate-90"
              viewBox="0 0 220 220"
            >
              <circle
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="12"
              />
              <circle
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke={finished ? "#0d9488" : running ? "#0d9488" : "#334155"}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-150"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <p className="font-mono text-4xl font-extrabold tracking-tight text-slate-800">
                {formatCountdown(remaining)}
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-500">
                {finished
                  ? "Completed"
                  : running
                    ? "Running"
                    : remaining > 0
                      ? "Paused"
                      : "Ready"}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {!running ? (
              <button
                type="button"
                onClick={start}
                className="inline-flex items-center gap-2 rounded-2xl bg-teal-600 px-7 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-teal-700 active:scale-95"
              >
                <Play size={17} />
                {remaining > 0 ? "Resume" : "Start"}
              </button>
            ) : (
              <button
                type="button"
                onClick={pause}
                className="inline-flex items-center gap-2 rounded-2xl bg-slate-700 px-7 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800 active:scale-95"
              >
                <Pause size={17} />
                Pause
              </button>
            )}

            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-95"
            >
              <RotateCcw size={17} />
              Reset
            </button>
          </div>

          {finished && (
            <div className="mt-5 flex items-center gap-2 rounded-2xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-semibold text-teal-800">
              <CheckCircle2 size={18} />
              Your countdown has finished!
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
