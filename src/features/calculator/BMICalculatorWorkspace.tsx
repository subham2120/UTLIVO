
"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  Scale,
  Ruler,
  Calculator,
  RefreshCw,
  ShieldCheck,
  CheckCircle2,
  HeartPulse,
  Info,
} from "lucide-react";

type UnitSystem = "metric" | "imperial";

interface BMIResult {
  bmi: number;
  category: string;
  description: string;
  minHealthyWeight: number;
  maxHealthyWeight: number;
  heightMeters: number;
  weightKg: number;
}

function calculateBMI(
  unit: UnitSystem,
  heightCm: string,
  weightKg: string,
  heightFeet: string,
  heightInches: string,
  weightLbs: string
): BMIResult | null {
  let heightMeters: number;
  let weight: number;

  if (unit === "metric") {
    if (!heightCm.trim() || !weightKg.trim()) return null;

    const height = Number(heightCm);
    weight = Number(weightKg);

    if (!Number.isFinite(height) || !Number.isFinite(weight)) {
      throw new Error("Please enter valid numeric values.");
    }

    if (height < 50 || height > 300) {
      throw new Error("Height must be between 50 cm and 300 cm.");
    }

    if (weight <= 0 || weight > 500) {
      throw new Error("Weight must be greater than 0 and at most 500 kg.");
    }

    heightMeters = height / 100;
  } else {
    if (
      !heightFeet.trim() ||
      !heightInches.trim() ||
      !weightLbs.trim()
    ) {
      return null;
    }

    const feet = Number(heightFeet);
    const inches = Number(heightInches);
    const pounds = Number(weightLbs);

    if (
      !Number.isFinite(feet) ||
      !Number.isFinite(inches) ||
      !Number.isFinite(pounds)
    ) {
      throw new Error("Please enter valid numeric values.");
    }

    if (
      !Number.isInteger(feet) ||
      feet < 1 ||
      feet > 9 ||
      inches < 0 ||
      inches >= 12
    ) {
      throw new Error("Enter a valid height in feet and inches.");
    }

    if (pounds <= 0 || pounds > 1100) {
      throw new Error("Weight must be greater than 0 and at most 1100 lbs.");
    }

    heightMeters = (feet * 12 + inches) * 0.0254;
    weight = pounds * 0.45359237;
  }

  const bmi = weight / (heightMeters * heightMeters);

  if (!Number.isFinite(bmi) || bmi <= 0) {
    throw new Error("Unable to calculate BMI for these values.");
  }

  let category: string;
  let description: string;

  if (bmi < 18.5) {
    category = "Underweight";
    description = "Your BMI falls below the standard adult healthy-weight range.";
  } else if (bmi < 25) {
    category = "Healthy Weight";
    description = "Your BMI falls within the standard adult healthy-weight range.";
  } else if (bmi < 30) {
    category = "Overweight";
    description = "Your BMI falls within the standard adult overweight range.";
  } else {
    category = "Obesity";
    description = "Your BMI falls within the standard adult obesity range.";
  }

  return {
    bmi,
    category,
    description,
    minHealthyWeight: 18.5 * heightMeters * heightMeters,
    maxHealthyWeight: 24.9 * heightMeters * heightMeters,
    heightMeters,
    weightKg: weight,
  };
}

function formatNumber(value: number, digits = 1): string {
  return value.toLocaleString("en-IN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function formatWeight(value: number, unit: UnitSystem): string {
  if (unit === "metric") {
    return `${formatNumber(value)} kg`;
  }

  return `${formatNumber(value * 2.20462262)} lbs`;
}

function formatHeight(value: number, unit: UnitSystem): string {
  if (unit === "metric") {
    return `${formatNumber(value * 100)} cm`;
  }

  const totalInches = value / 0.0254;
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;

  return `${feet} ft ${formatNumber(inches)} in`;
}

function getBMIColor(bmi: number): string {
  if (bmi < 18.5) return "text-amber-600";
  if (bmi < 25) return "text-teal-700";
  if (bmi < 30) return "text-orange-600";
  return "text-rose-600";
}

export default function BMICalculatorWorkspace() {
  const [unit, setUnit] = useState<UnitSystem>("metric");

  const [heightCm, setHeightCm] = useState("170");
  const [weightKg, setWeightKg] = useState("70");

  const [heightFeet, setHeightFeet] = useState("5");
  const [heightInches, setHeightInches] = useState("7");
  const [weightLbs, setWeightLbs] = useState("154.3");

  const [showResult, setShowResult] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const calculation = useMemo(() => {
    try {
      return {
        data: calculateBMI(
          unit,
          heightCm,
          weightKg,
          heightFeet,
          heightInches,
          weightLbs
        ),
        error: "",
      };
    } catch (err) {
      return {
        data: null,
        error:
          err instanceof Error
            ? err.message
            : "Unable to calculate BMI.",
      };
    }
  }, [
    unit,
    heightCm,
    weightKg,
    heightFeet,
    heightInches,
    weightLbs,
  ]);

  const result = calculation.data;

  const switchUnit = (nextUnit: UnitSystem) => {
    if (nextUnit === unit) return;

    if (nextUnit === "imperial") {
      const height = Number(heightCm);
      const weight = Number(weightKg);

      if (height > 0 && weight > 0) {
        const totalInches = height / 2.54;

        setHeightFeet(String(Math.floor(totalInches / 12)));
        setHeightInches(
          (totalInches % 12).toFixed(1)
        );
        setWeightLbs((weight * 2.20462262).toFixed(1));
      }
    } else {
      const feet = Number(heightFeet);
      const inches = Number(heightInches);
      const pounds = Number(weightLbs);

      const totalInches = feet * 12 + inches;

      if (totalInches > 0 && pounds > 0) {
        setHeightCm((totalInches * 2.54).toFixed(1));
        setWeightKg((pounds * 0.45359237).toFixed(1));
      }
    }

    setUnit(nextUnit);
    setShowResult(false);
    setError("");
    setSuccess("");
  };

  const updateInput = (
    setter: (value: string) => void,
    value: string
  ) => {
    setter(value);
    setShowResult(false);
    setError("");
    setSuccess("");
  };

  const calculate = () => {
    if (!result) {
      setShowResult(false);
      setError(
        calculation.error || "Please enter your height and weight."
      );
      setSuccess("");
      return;
    }

    setShowResult(true);
    setError("");
    setSuccess("BMI calculated successfully.");
  };

  const resetCalculator = () => {
    setUnit("metric");
    setHeightCm("");
    setWeightKg("");
    setHeightFeet("");
    setHeightInches("");
    setWeightLbs("");
    setShowResult(false);
    setError("");
    setSuccess("");
  };

  const resultCards = result
    ? [
        {
          label: "Height",
          value: formatHeight(result.heightMeters, unit),
          icon: Ruler,
        },
        {
          label: "Weight",
          value: formatWeight(result.weightKg, unit),
          icon: Scale,
        },
        {
          label: "BMI Category",
          value: result.category,
          icon: Activity,
        },
      ]
    : [];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* LEFT PANEL: INPUT AND RESULT */}

        <section className="flex min-h-[540px] flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-8 xl:col-span-9">
          <div className="mb-5 flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-800">
                Body Measurements
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Enter your height and weight to calculate BMI.
              </p>
            </div>

            <button
              type="button"
              onClick={resetCalculator}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
            >
              <RefreshCw size={14} />
              Reset
            </button>
          </div>

          {/* UNIT SELECTOR */}

          <div className="mb-5">
            <p className="mb-2 text-xs font-semibold text-slate-700">
              Measurement System
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => switchUnit("metric")}
                className={`rounded-lg border px-4 py-3 text-xs font-bold transition-colors ${
                  unit === "metric"
                    ? "border-teal-300 bg-teal-50 text-teal-700"
                    : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                }`}
              >
                Metric (cm / kg)
              </button>

              <button
                type="button"
                onClick={() => switchUnit("imperial")}
                className={`rounded-lg border px-4 py-3 text-xs font-bold transition-colors ${
                  unit === "imperial"
                    ? "border-teal-300 bg-teal-50 text-teal-700"
                    : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                }`}
              >
                Imperial (ft / lbs)
              </button>
            </div>
          </div>

          {/* HEIGHT INPUT */}

          <div className="mb-4">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Ruler size={15} className="text-teal-600" />
              Height
            </p>

            {unit === "metric" ? (
              <div>
                <label
                  htmlFor="bmi-height-cm"
                  className="mb-1.5 block text-[11px] text-slate-500"
                >
                  Centimeters (cm)
                </label>

                <input
                  id="bmi-height-cm"
                  type="number"
                  min="50"
                  max="300"
                  step="any"
                  value={heightCm}
                  onChange={(event) =>
                    updateInput(setHeightCm, event.target.value)
                  }
                  placeholder="Example: 170"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-3 text-sm font-semibold text-slate-800 outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-50"
                />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="bmi-height-feet"
                    className="mb-1.5 block text-[11px] text-slate-500"
                  >
                    Feet
                  </label>

                  <input
                    id="bmi-height-feet"
                    type="number"
                    min="1"
                    max="9"
                    step="1"
                    value={heightFeet}
                    onChange={(event) =>
                      updateInput(setHeightFeet, event.target.value)
                    }
                    placeholder="Feet"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-3 text-sm font-semibold text-slate-800 outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-50"
                  />
                </div>

                <div>
                  <label
                    htmlFor="bmi-height-inches"
                    className="mb-1.5 block text-[11px] text-slate-500"
                  >
                    Inches
                  </label>

                  <input
                    id="bmi-height-inches"
                    type="number"
                    min="0"
                    max="11.99"
                    step="any"
                    value={heightInches}
                    onChange={(event) =>
                      updateInput(setHeightInches, event.target.value)
                    }
                    placeholder="Inches"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-3 text-sm font-semibold text-slate-800 outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-50"
                  />
                </div>
              </div>
            )}
          </div>

          {/* WEIGHT INPUT */}

          <div>
            <label
              htmlFor={unit === "metric" ? "bmi-weight-kg" : "bmi-weight-lbs"}
              className="mb-2 block text-xs font-semibold text-slate-700"
            >
              <span className="flex items-center gap-1.5">
                <Scale size={15} className="text-teal-600" />
                Weight ({unit === "metric" ? "kg" : "lbs"})
              </span>
            </label>

            <input
              id={unit === "metric" ? "bmi-weight-kg" : "bmi-weight-lbs"}
              type="number"
              min="0"
              step="any"
              value={unit === "metric" ? weightKg : weightLbs}
              onChange={(event) =>
                updateInput(
                  unit === "metric" ? setWeightKg : setWeightLbs,
                  event.target.value
                )
              }
              placeholder={unit === "metric" ? "Example: 70" : "Example: 154"}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-3 text-sm font-semibold text-slate-800 outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-50"
            />
          </div>

          {/* CALCULATE BUTTON */}

          <button
            type="button"
            onClick={calculate}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700"
          >
            <Calculator size={16} />
            Calculate BMI
          </button>

          {/* RESULT */}

          <div className="mt-5 flex flex-1 flex-col rounded-xl border border-teal-200 bg-teal-50/40 p-5">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-100 text-teal-700">
                <HeartPulse size={19} />
              </div>

              <div>
                <p className="text-xs font-bold text-slate-800">
                  Your BMI Result
                </p>
                <p className="text-[10px] text-slate-500">
                  Adult BMI screening estimate
                </p>
              </div>
            </div>

            {showResult && result ? (
              <>
                <div className="mt-5 text-center">
                  <p className="text-xs font-semibold text-slate-500">
                    Body Mass Index
                  </p>

                  <p
                    className={`mt-2 text-5xl font-bold tracking-tight ${getBMIColor(result.bmi)}`}
                  >
                    {formatNumber(result.bmi, 1)}
                  </p>

                  <span className="mt-3 inline-flex rounded-full border border-teal-200 bg-white px-4 py-1.5 text-xs font-bold text-slate-700">
                    {result.category}
                  </span>

                  <p className="mt-3 text-xs leading-relaxed text-slate-600">
                    {result.description}
                  </p>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {resultCards.map((card) => {
                    const Icon = card.icon;

                    return (
                      <div
                        key={card.label}
                        className="rounded-lg border border-teal-100 bg-white p-3"
                      >
                        <Icon size={16} className="text-teal-600" />
                        <p className="mt-2 break-words text-sm font-bold text-slate-800">
                          {card.value}
                        </p>
                        <p className="mt-1 text-[10px] text-slate-500">
                          {card.label}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 rounded-lg border border-teal-100 bg-white p-3">
                  <p className="text-xs font-semibold text-slate-700">
                    Reference healthy-weight range
                  </p>

                  <p className="mt-2 text-lg font-bold text-teal-700">
                    {formatWeight(result.minHealthyWeight, unit)}
                    {" – "}
                    {formatWeight(result.maxHealthyWeight, unit)}
                  </p>

                  <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                    Estimated weight range corresponding to an adult BMI
                    of 18.5–24.9 at this height.
                  </p>
                </div>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
                <Activity size={32} className="text-teal-600" />

                <p className="mt-3 text-sm font-semibold text-slate-700">
                  Your BMI will appear here
                </p>

                <p className="mt-1 max-w-sm text-xs text-slate-500">
                  Enter your height and weight, then click Calculate BMI.
                </p>
              </div>
            )}

            {calculation.error && (
              <p
                role="alert"
                className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-600"
              >
                {calculation.error}
              </p>
            )}
          </div>

          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <ShieldCheck size={14} className="text-teal-600" />
            Measurements are processed locally in your browser.
          </div>
        </section>

        {/* RIGHT PANEL: BMI REFERENCE */}

        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 xl:col-span-3">
          <div className="space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h1 className="flex items-center gap-2 text-base font-bold text-slate-800">
                <Activity size={19} className="text-teal-600" />
                BMI Calculator
              </h1>

              <p className="mt-1 text-xs text-slate-500">
                Understand your BMI category.
              </p>
            </div>

            {/* BMI CATEGORIES */}

            <div>
              <p className="mb-2 text-xs font-semibold text-slate-700">
                Standard Adult BMI Categories
              </p>

              <div className="space-y-2">
                {[
                  {
                    label: "Underweight",
                    range: "Below 18.5",
                    color: "bg-amber-100 text-amber-700",
                  },
                  {
                    label: "Healthy Weight",
                    range: "18.5 – 24.9",
                    color: "bg-teal-100 text-teal-700",
                  },
                  {
                    label: "Overweight",
                    range: "25.0 – 29.9",
                    color: "bg-orange-100 text-orange-700",
                  },
                  {
                    label: "Obesity",
                    range: "30.0 and above",
                    color: "bg-rose-100 text-rose-700",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3"
                  >
                    <span className="text-xs font-semibold text-slate-700">
                      {item.label}
                    </span>

                    <span
                      className={`rounded-md px-2 py-1 text-[10px] font-bold ${item.color}`}
                    >
                      {item.range}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* SUCCESS MESSAGE */}

            {success && (
              <p
                role="status"
                className="flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 p-3 text-xs text-teal-700"
              >
                <CheckCircle2 size={14} className="shrink-0" />
                {success}
              </p>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-600"
              >
                {error}
              </p>
            )}

            {/* IMPORTANT INFORMATION */}

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
              <div className="flex items-center gap-2 text-amber-800">
                <Info size={16} />
                <span className="text-xs font-bold">
                  Important Information
                </span>
              </div>

              <p className="mt-2 text-[10px] leading-relaxed text-amber-800">
                BMI is a screening measure, not a diagnosis. It does not
                directly measure body fat or distinguish muscle from fat.
                The categories shown are intended for adults and are not
                suitable for children or teenagers.
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-lg bg-slate-50 p-3 text-[10px] leading-relaxed text-slate-500">
            For a complete health assessment, BMI should be considered
            alongside other health information by a qualified professional.
          </div>
        </aside>
      </div>
    </div>
  );
}
