"use client";

import { useEffect, useRef, useState } from "react";
import JsBarcode from "jsbarcode";
import {
  Barcode,
  Download,
  Copy,
  RotateCcw,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

type BarcodeFormat =
  | "CODE128"
  | "EAN13"
  | "EAN8"
  | "UPC"
  | "CODE39"
  | "ITF"
  | "codabar";

const formatOptions: {
  value: BarcodeFormat;
  label: string;
  description: string;
}[] = [
  {
    value: "CODE128",
    label: "Code 128",
    description: "General purpose text and numbers",
  },
  {
    value: "EAN13",
    label: "EAN-13",
    description: "13-digit retail product barcode",
  },
  {
    value: "EAN8",
    label: "EAN-8",
    description: "8-digit compact retail barcode",
  },
  {
    value: "UPC",
    label: "UPC-A",
    description: "12-digit product barcode",
  },
  {
    value: "CODE39",
    label: "Code 39",
    description: "Alphanumeric inventory barcode",
  },
  {
    value: "ITF",
    label: "ITF",
    description: "Even-length numeric barcode",
  },
  {
    value: "codabar",
    label: "Codabar",
    description: "Numeric barcode with A–D start and stop characters",
  },
];

function validateBarcode(value: string, format: BarcodeFormat): string {
  const input = value.trim();

  if (!input) {
    return "Please enter a value to generate a barcode.";
  }

  if (input.length > 80) {
    return "Please enter no more than 80 characters.";
  }

  switch (format) {
    case "EAN13":
      if (!/^\d{13}$/.test(input)) {
        return "EAN-13 requires exactly 13 digits.";
      }
      break;

    case "EAN8":
      if (!/^\d{8}$/.test(input)) {
        return "EAN-8 requires exactly 8 digits.";
      }
      break;

    case "UPC":
      if (!/^\d{12}$/.test(input)) {
        return "UPC-A requires exactly 12 digits.";
      }
      break;

    case "CODE39":
      if (!/^[0-9A-Z.\- $/+%]+$/i.test(input)) {
        return "Code 39 supports letters, digits, spaces and . - $ / + % characters.";
      }
      break;

    case "ITF":
      if (!/^\d+$/.test(input) || input.length % 2 !== 0) {
        return "ITF requires an even number of numeric digits.";
      }
      break;

    case "codabar":
      if (!/^[A-D][0-9\-$:/.+]+[A-D]$/i.test(input)) {
        return "Codabar must start and end with A, B, C or D and contain valid numeric characters.";
      }
      break;

    case "CODE128":
      if (!/^[\x20-\x7E]+$/.test(input)) {
        return "Code 128 supports printable ASCII characters.";
      }
      break;
  }

  return "";
}

export default function BarcodeGeneratorWorkspace() {
  const svgRef = useRef<SVGSVGElement>(null);

  const [value, setValue] = useState("UTLIVO-2026");
  const [format, setFormat] = useState<BarcodeFormat>("CODE128");
  const [lineColor, setLineColor] = useState("#1E293B");
  const [backgroundColor, setBackgroundColor] = useState("#FFFFFF");
  const [barWidth, setBarWidth] = useState(2);
  const [barHeight, setBarHeight] = useState(100);
  const [showText, setShowText] = useState(true);
  const [fontSize, setFontSize] = useState(18);
  const [margin, setMargin] = useState(12);

  const [error, setError] = useState("");
  const [generated, setGenerated] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const validationMessage = validateBarcode(value, format);

    if (validationMessage) {
      svg.innerHTML = "";
      setError(validationMessage);
      setGenerated(false);
      return;
    }

    try {
      JsBarcode(svg, value.trim(), {
        format,
        lineColor,
        background: backgroundColor,
        width: barWidth,
        height: barHeight,
        displayValue: showText,
        font: "Arial",
        fontSize,
        textMargin: 8,
        margin,
        marginTop: margin,
        marginBottom: margin,
        marginLeft: margin,
        marginRight: margin,
        xmlDocument: document,
      });

      setError("");
      setGenerated(true);
    } catch (err) {
      svg.innerHTML = "";
      setGenerated(false);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate this barcode. Check your input."
      );
    }
  }, [
    value,
    format,
    lineColor,
    backgroundColor,
    barWidth,
    barHeight,
    showText,
    fontSize,
    margin,
  ]);

  const handleReset = () => {
    setValue("UTLIVO-2026");
    setFormat("CODE128");
    setLineColor("#1E293B");
    setBackgroundColor("#FFFFFF");
    setBarWidth(2);
    setBarHeight(100);
    setShowText(true);
    setFontSize(18);
    setMargin(12);
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!generated) return;

    try {
      await navigator.clipboard.writeText(value.trim());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Unable to copy barcode text. Please copy it manually.");
    }
  };

  const getSvgBlob = () => {
    const svg = svgRef.current;
    if (!svg || !generated) return null;

    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");

    const serialized = new XMLSerializer().serializeToString(clone);

    return new Blob([serialized], {
      type: "image/svg+xml;charset=utf-8",
    });
  };

  const handleDownloadSVG = () => {
    const blob = getSvgBlob();
    if (!blob) return;

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "utlivo-barcode.svg";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPNG = () => {
    const blob = getSvgBlob();
    if (!blob) return;

    const svgUrl = URL.createObjectURL(blob);
    const image = new Image();

    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const scale = 3;

        canvas.width = image.naturalWidth * scale;
        canvas.height = image.naturalHeight * scale;

        const context = canvas.getContext("2d");
        if (!context) {
          throw new Error("Unable to create PNG image.");
        }

        context.fillStyle = backgroundColor;
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.scale(scale, scale);
        context.drawImage(image, 0, 0);

        canvas.toBlob((pngBlob) => {
          if (!pngBlob) {
            setError("Unable to export PNG. Please try SVG download.");
            return;
          }

          const pngUrl = URL.createObjectURL(pngBlob);
          const link = document.createElement("a");
          link.href = pngUrl;
          link.download = "utlivo-barcode.png";
          document.body.appendChild(link);
          link.click();
          link.remove();
          URL.revokeObjectURL(pngUrl);
        }, "image/png");
      } catch {
        setError("Unable to export PNG. Please try SVG download.");
      } finally {
        URL.revokeObjectURL(svgUrl);
      }
    };

    image.onerror = () => {
      URL.revokeObjectURL(svgUrl);
      setError("Unable to convert barcode to PNG.");
    };

    image.src = svgUrl;
  };

  const selectedFormat = formatOptions.find(
    (option) => option.value === format
  );

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
      {/* Mobile-first 2-box grid — zero inner scrolling */}
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT BOX: Barcode Details & Appearance */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5 lg:col-span-7">
          {/* Header */}
          <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3 sm:mb-4">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                Barcode Details & Style
              </h2>
              <p className="text-[11px] text-slate-500 sm:text-xs">
                Choose a format, enter value & customize appearance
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
            {/* Format & Value Row */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="barcode-format"
                  className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                >
                  Barcode Format
                </label>

                <select
                  id="barcode-format"
                  value={format}
                  onChange={(e) => {
                    setFormat(e.target.value as BarcodeFormat);
                    setCopied(false);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500"
                >
                  {formatOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>

                <p className="mt-1 text-[10px] text-slate-400">
                  {selectedFormat?.description}
                </p>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="barcode-value"
                    className="text-[11px] font-semibold text-slate-700"
                  >
                    Barcode Value
                  </label>
                  <span className="text-[10px] text-slate-400">
                    {value.length}/80
                  </span>
                </div>

                <input
                  id="barcode-value"
                  type="text"
                  value={value}
                  maxLength={80}
                  onChange={(e) => {
                    setValue(e.target.value);
                    setCopied(false);
                  }}
                  placeholder="Enter barcode value"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-50"
                />
              </div>
            </div>

            {/* Appearance */}
            <div className="space-y-4 border-t border-slate-100 pt-4">
              <h3 className="text-xs font-bold text-slate-800">Appearance</h3>

              {/* Colors */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="barcode-line-color"
                    className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                  >
                    Barcode Color
                  </label>
                  <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2">
                    <input
                      id="barcode-line-color"
                      type="color"
                      value={lineColor}
                      onChange={(e) => setLineColor(e.target.value)}
                      className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent"
                    />
                    <span className="font-mono text-xs font-semibold text-slate-700">
                      {lineColor.toUpperCase()}
                    </span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="barcode-bg-color"
                    className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                  >
                    Background Color
                  </label>
                  <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2">
                    <input
                      id="barcode-bg-color"
                      type="color"
                      value={backgroundColor}
                      onChange={(e) => setBackgroundColor(e.target.value)}
                      className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent"
                    />
                    <span className="font-mono text-xs font-semibold text-slate-700">
                      {backgroundColor.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Compact 2-Column Sliders Grid */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <div className="mb-1 flex justify-between">
                    <label
                      htmlFor="barcode-width"
                      className="text-[11px] font-semibold text-slate-700"
                    >
                      Bar Width
                    </label>
                    <span className="text-[11px] font-bold text-teal-700">
                      {barWidth}px
                    </span>
                  </div>
                  <input
                    id="barcode-width"
                    type="range"
                    min="1"
                    max="4"
                    step="1"
                    value={barWidth}
                    onChange={(e) => setBarWidth(Number(e.target.value))}
                    className="w-full accent-teal-600"
                  />
                </div>

                <div>
                  <div className="mb-1 flex justify-between">
                    <label
                      htmlFor="barcode-height"
                      className="text-[11px] font-semibold text-slate-700"
                    >
                      Barcode Height
                    </label>
                    <span className="text-[11px] font-bold text-teal-700">
                      {barHeight}px
                    </span>
                  </div>
                  <input
                    id="barcode-height"
                    type="range"
                    min="40"
                    max="200"
                    step="10"
                    value={barHeight}
                    onChange={(e) => setBarHeight(Number(e.target.value))}
                    className="w-full accent-teal-600"
                  />
                </div>

                <div>
                  <div className="mb-1 flex justify-between">
                    <label
                      htmlFor="barcode-margin"
                      className="text-[11px] font-semibold text-slate-700"
                    >
                      Margin
                    </label>
                    <span className="text-[11px] font-bold text-teal-700">
                      {margin}px
                    </span>
                  </div>
                  <input
                    id="barcode-margin"
                    type="range"
                    min="0"
                    max="30"
                    step="2"
                    value={margin}
                    onChange={(e) => setMargin(Number(e.target.value))}
                    className="w-full accent-teal-600"
                  />
                </div>

                {showText && (
                  <div>
                    <div className="mb-1 flex justify-between">
                      <label
                        htmlFor="barcode-font-size"
                        className="text-[11px] font-semibold text-slate-700"
                      >
                        Text Size
                      </label>
                      <span className="text-[11px] font-bold text-teal-700">
                        {fontSize}px
                      </span>
                    </div>
                    <input
                      id="barcode-font-size"
                      type="range"
                      min="10"
                      max="30"
                      step="1"
                      value={fontSize}
                      onChange={(e) => setFontSize(Number(e.target.value))}
                      className="w-full accent-teal-600"
                    />
                  </div>
                )}
              </div>

              {/* Show Value Toggle */}
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/50 p-3 transition hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={showText}
                  onChange={(e) => setShowText(e.target.checked)}
                  className="h-4 w-4 accent-teal-600"
                />
                <span>
                  <span className="block text-xs font-semibold text-slate-700">
                    Show value below barcode
                  </span>
                  <span className="block text-[10px] text-slate-500">
                    Display the entered text beneath the bars.
                  </span>
                </span>
              </label>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700"
              >
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Privacy Footer */}
          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-center text-[11px] text-slate-500 lg:mt-auto">
            <ShieldCheck size={14} className="shrink-0 text-teal-600" />
            <span>
              Barcodes are generated locally in your browser. Nothing is uploaded.
            </span>
          </div>
        </section>

        {/* RIGHT BOX: Live Preview & Export Actions */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:col-span-5">
          <div className="space-y-3">
            {/* Title */}
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <Barcode size={18} className="text-teal-600" />
                Barcode Generator
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Live preview updates automatically as you edit
              </p>
            </div>

            {/* Preview Box */}
            <div className="flex min-h-[220px] flex-col items-center justify-center overflow-x-auto rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 sm:min-h-[260px]">
              <svg
                ref={svgRef}
                className={generated ? "h-auto max-w-full" : "hidden"}
                role="img"
                aria-label={`Generated ${format} barcode for ${value}`}
              />

              {!generated && (
                <div className="text-center">
                  <Barcode size={48} className="mx-auto text-slate-300" />
                  <p className="mt-2.5 text-xs font-semibold text-slate-500">
                    Barcode preview will appear here
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Enter a valid value to generate it.
                  </p>
                </div>
              )}

              {generated && (
                <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-700">
                  <CheckCircle2 size={13} />
                  Barcode Ready
                </div>
              )}
            </div>
          </div>

          {/* Export Actions */}
          <div className="mt-4 space-y-2">
            <button
              type="button"
              onClick={handleDownloadPNG}
              disabled={!generated}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              <Download size={16} />
              Download PNG
            </button>

            <button
              type="button"
              onClick={handleDownloadSVG}
              disabled={!generated}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download size={14} />
              Download SVG
            </button>

            <button
              type="button"
              onClick={handleCopy}
              disabled={!generated}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Copy size={14} />
              {copied ? "Value Copied!" : "Copy Barcode Value"}
            </button>

            <p className="pt-1 text-center text-[10px] leading-relaxed text-slate-400">
              EAN/UPC generation does not register an official product ID.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
