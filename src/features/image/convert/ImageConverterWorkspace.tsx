"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import {
  Image as ImageIcon,
  UploadCloud,
  Download,
  ShieldCheck,
  Trash2,
  Loader2,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";

type ImageFormat = "image/jpeg" | "image/png" | "image/webp";

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const MAX_PIXELS = 30_000_000;

const FORMATS: {
  value: ImageFormat;
  label: string;
  extension: string;
  description: string;
}[] = [
  {
    value: "image/jpeg",
    label: "JPG",
    extension: "jpg",
    description: "Smaller files, no transparency",
  },
  {
    value: "image/png",
    label: "PNG",
    extension: "png",
    description: "Lossless, supports transparency",
  },
  {
    value: "image/webp",
    label: "WebP",
    extension: "webp",
    description: "Modern format, smaller sizes",
  },
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getOutputName(name: string, format: ImageFormat) {
  const extension =
    FORMATS.find((item) => item.value === format)?.extension ?? "jpg";
  return `${name.replace(/\.[^/.]+$/, "")}-converted.${extension}`;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  format: ImageFormat,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Unable to generate converted image."));
          return;
        }

        if (blob.type !== format) {
          reject(
            new Error(
              `Your browser could not export this image as ${format
                .replace("image/", "")
                .toUpperCase()}.`
            )
          );
          return;
        }

        resolve(blob);
      },
      format,
      format === "image/png" ? undefined : quality
    );
  });
}

export default function ImageConverterWorkspace() {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const outputUrlRef = useRef<string | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [outputUrl, setOutputUrl] = useState("");
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);

  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);

  const [format, setFormat] = useState<ImageFormat>("image/webp");
  const [quality, setQuality] = useState(85);

  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isConverting, setIsConverting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
      if (outputUrlRef.current) {
        URL.revokeObjectURL(outputUrlRef.current);
      }
    };
  }, []);

  const clearOutput = () => {
    if (outputUrlRef.current) {
      URL.revokeObjectURL(outputUrlRef.current);
      outputUrlRef.current = null;
    }
    setOutputUrl("");
    setOutputBlob(null);
    setSuccess("");
  };

  const loadImage = async (selectedFile: File) => {
    setError("");
    setSuccess("");
    clearOutput();

    if (!selectedFile.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      return;
    }

    const supportedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!supportedTypes.includes(selectedFile.type)) {
      setError("Only JPG, PNG and WebP images are supported.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("Image size must be less than 20 MB.");
      return;
    }

    setIsLoading(true);
    let bitmap: ImageBitmap | null = null;

    try {
      bitmap = await createImageBitmap(selectedFile);
      const pixels = bitmap.width * bitmap.height;

      if (pixels > MAX_PIXELS) {
        throw new Error(
          "Image dimensions are too large. Maximum supported resolution is 30 megapixels."
        );
      }

      const url = URL.createObjectURL(selectedFile);
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }

      previewUrlRef.current = url;
      setFile(selectedFile);
      setPreviewUrl(url);
      setWidth(bitmap.width);
      setHeight(bitmap.height);
    } catch (err) {
      console.error("Image loading error:", err);
      setFile(null);
      setPreviewUrl("");
      setError(
        err instanceof Error ? err.message : "Unable to load this image."
      );
    } finally {
      bitmap?.close();
      setIsLoading(false);
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      await loadImage(selectedFile);
    }
    event.target.value = "";
  };

  const handleDrop = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    if (isLoading || isConverting) return;

    const selectedFile = event.dataTransfer.files?.[0];
    if (selectedFile) {
      await loadImage(selectedFile);
    }
  };

  const convertImage = async () => {
    if (!file) {
      setError("Please upload an image first.");
      return;
    }

    setError("");
    setSuccess("");
    clearOutput();
    setIsConverting(true);

    let bitmap: ImageBitmap | null = null;

    try {
      bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;

      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Unable to create image canvas.");
      }

      if (format === "image/jpeg") {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
      }

      context.drawImage(bitmap, 0, 0);

      const blob = await canvasToBlob(canvas, format, quality / 100);

      bitmap.close();
      bitmap = null;
      canvas.width = 0;
      canvas.height = 0;

      const url = URL.createObjectURL(blob);
      outputUrlRef.current = url;
      setOutputBlob(blob);
      setOutputUrl(url);
      setSuccess("Image format converted successfully.");
    } catch (err) {
      console.error("Image conversion error:", err);
      setError(
        err instanceof Error ? err.message : "Unable to convert this image."
      );
    } finally {
      bitmap?.close();
      setIsConverting(false);
    }
  };

  const downloadImage = () => {
    if (!file || !outputBlob || !outputUrlRef.current) return;

    const anchor = document.createElement("a");
    anchor.href = outputUrlRef.current;
    anchor.download = getOutputName(file.name, format);
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  };

  const resetWorkspace = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }

    clearOutput();
    setFile(null);
    setPreviewUrl("");
    setWidth(0);
    setHeight(0);
    setFormat("image/webp");
    setQuality(85);
    setError("");
    setSuccess("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const selectedFormatLabel =
    FORMATS.find((item) => item.value === format)?.label ?? "WebP";

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Fixed height 2-box grid so page never stretches or scrolls */}
      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-11rem)] lg:grid-cols-12">
        {/* LEFT BOX: Upload Area & Image Preview / Side-by-Side Comparison */}
        <div
          onDragOver={(event) => {
            event.preventDefault();
            if (!isLoading && !isConverting) {
              setIsDragging(true);
            }
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`flex min-h-[420px] flex-col overflow-hidden rounded-2xl border p-4 shadow-sm transition-colors lg:col-span-8 lg:h-full xl:col-span-9 ${
            isDragging
              ? "border-teal-400 bg-teal-50/40"
              : "border-slate-200 bg-white"
          }`}
        >
          {/* Header */}
          <div className="mb-3 flex shrink-0 items-center justify-between border-b border-slate-100 pb-3">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                {file ? file.name : "Upload Image"}
              </h2>
              <p className="text-xs text-slate-500">
                {file
                  ? `${formatFileSize(file.size)} · ${width} × ${height} px · ${file.type
                      .replace("image/", "")
                      .toUpperCase()}`
                  : "JPG, PNG or WebP · Maximum size 20 MB"}
              </p>
            </div>

            {file && (
              <button
                type="button"
                onClick={resetWorkspace}
                disabled={isConverting}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
              >
                <Trash2 size={14} />
                Remove
              </button>
            )}
          </div>

          {/* Empty Upload State */}
          {!file && !isLoading && (
            <div
              onClick={() => inputRef.current?.click()}
              className="flex flex-1 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-8 text-center transition-colors hover:border-teal-400 hover:bg-teal-50/30"
            >
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                <UploadCloud size={26} />
              </div>

              <h3 className="text-sm font-bold text-slate-800">
                Click to upload or drag & drop image
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Convert images between JPG, PNG and WebP formats
              </p>

              <button
                type="button"
                className="mt-5 rounded-xl bg-slate-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600"
              >
                Choose Image
              </button>
            </div>
          )}

          {/* Loading Spinner */}
          {isLoading && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 size={24} className="animate-spin text-teal-600" />
              <p>Loading image...</p>
            </div>
          )}

          {/* Image Preview (Single OR Side-by-Side Comparison) */}
          {file && !isLoading && previewUrl && (
            <div className="flex flex-1 overflow-hidden">
              {outputUrl && outputBlob ? (
                <div className="grid h-full w-full grid-cols-1 gap-3 sm:grid-cols-2">
                  {/* Original */}
                  <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                    <div className="mb-2 flex shrink-0 items-center justify-between text-xs">
                      <span className="font-semibold text-slate-600">
                        Original (
                        {file.type.replace("image/", "").toUpperCase()})
                      </span>
                      <span className="font-bold text-slate-700">
                        {formatFileSize(file.size)}
                      </span>
                    </div>
                    <div className="flex flex-1 items-center justify-center overflow-hidden rounded-lg bg-white p-2">
                      <img
                        src={previewUrl}
                        alt="Original"
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                  </div>

                  {/* Converted */}
                  <div className="flex flex-col overflow-hidden rounded-xl border border-teal-200 bg-teal-50/40 p-3">
                    <div className="mb-2 flex shrink-0 items-center justify-between text-xs">
                      <span className="font-semibold text-teal-700">
                        Converted ({selectedFormatLabel})
                      </span>
                      <span className="font-bold text-teal-700">
                        {formatFileSize(outputBlob.size)}
                      </span>
                    </div>
                    <div className="flex flex-1 items-center justify-center overflow-hidden rounded-lg bg-white p-2">
                      <img
                        src={outputUrl}
                        alt="Converted"
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <img
                    src={previewUrl}
                    alt="Original uploaded image"
                    className="max-h-full max-w-full rounded-md object-contain shadow-sm"
                  />
                </div>
              )}
            </div>
          )}

          {/* Privacy Footer */}
          <div className="mt-3 flex shrink-0 items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <ShieldCheck size={14} className="text-teal-600" />
            Your image is converted locally in your browser.
          </div>
        </div>

        {/* RIGHT BOX: Zero-Scroll Compact Settings & Action Button */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div className="space-y-3">
            <h1 className="border-b border-slate-100 pb-2 text-base font-bold text-slate-800">
              Image Converter
            </h1>

            {/* Convert To Format Cards */}
            <div>
              <p className="mb-1.5 text-[11px] font-semibold text-slate-700">
                Convert To
              </p>
              <div className="space-y-1.5">
                {FORMATS.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => {
                      setFormat(item.value);
                      clearOutput();
                    }}
                    disabled={isConverting}
                    className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-2 text-left transition-colors ${
                      format === item.value
                        ? "border-teal-500 bg-teal-50"
                        : "border-slate-200 bg-white hover:border-teal-300"
                    }`}
                  >
                    <div>
                      <p
                        className={`text-xs font-bold ${
                          format === item.value
                            ? "text-teal-700"
                            : "text-slate-700"
                        }`}
                      >
                        {item.label}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {item.description}
                      </p>
                    </div>

                    {format === item.value && (
                      <CheckCircle2
                        size={15}
                        className="shrink-0 text-teal-600"
                      />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Quality Slider */}
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
              <div className="mb-1 flex items-center justify-between">
                <label className="text-[11px] font-semibold text-slate-700">
                  Image Quality
                </label>
                <span className="text-xs font-bold text-teal-700">
                  {quality}%
                </span>
              </div>

              <input
                type="range"
                min="10"
                max="100"
                step="5"
                value={quality}
                onChange={(event) => {
                  setQuality(Number(event.target.value));
                  clearOutput();
                }}
                disabled={format === "image/png" || isConverting}
                className="w-full cursor-pointer accent-teal-600 disabled:cursor-not-allowed disabled:opacity-40"
              />

              {format === "image/png" && (
                <p className="mt-1 text-[10px] leading-tight text-slate-500">
                  PNG is lossless — quality slider doesn&apos;t apply.
                </p>
              )}
            </div>

            {/* Compact 3-Column Stats */}
            <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 py-1.5 text-center">
              <div>
                <p className="text-[10px] text-slate-500">Original</p>
                <p className="text-[11px] font-bold text-slate-800">
                  {file ? formatFileSize(file.size) : "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Output</p>
                <p className="text-[11px] font-bold text-teal-700">
                  {outputBlob ? formatFileSize(outputBlob.size) : "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Format</p>
                <p className="text-[11px] font-bold text-slate-800">
                  {selectedFormatLabel}
                </p>
              </div>
            </div>

            {/* Alerts */}
            {error && (
              <p
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 p-2 text-[11px] text-rose-600"
              >
                {error}
              </p>
            )}

            {success && (
              <p
                role="status"
                className="flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 p-2 text-[11px] text-teal-700"
              >
                <CheckCircle2 size={14} className="shrink-0" />
                {success}
              </p>
            )}
          </div>

          {/* Bottom Actions */}
          <div className="mt-3 space-y-1.5">
            <button
              type="button"
              onClick={convertImage}
              disabled={!file || isLoading || isConverting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {isConverting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Converting...
                </>
              ) : (
                <>
                  <ArrowRight size={16} />
                  Convert Image
                </>
              )}
            </button>

            {outputBlob && (
              <button
                type="button"
                onClick={downloadImage}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2 text-xs font-bold text-teal-700 transition-colors hover:bg-teal-100"
              >
                <Download size={15} />
                Download Image
              </button>
            )}

            {file && !outputBlob && (
              <button
                type="button"
                onClick={resetWorkspace}
                disabled={isConverting || isLoading}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:text-teal-600 disabled:opacity-50"
              >
                Upload Another Image
              </button>
            )}

            <p className="text-center text-[10px] leading-tight text-slate-400">
              JPG, PNG, WebP · Max 20 MB · 30 MP
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
