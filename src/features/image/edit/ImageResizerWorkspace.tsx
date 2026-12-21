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
  Lock,
  Unlock,
} from "lucide-react";

type ImageFormat = "image/jpeg" | "image/png" | "image/webp";

interface ImageInfo {
  width: number;
  height: number;
  size: number;
  name: string;
  type: string;
}

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const MAX_OUTPUT_DIMENSION = 10000;
const MAX_OUTPUT_PIXELS = 30_000_000;

const FORMATS: {
  value: ImageFormat;
  label: string;
  extension: string;
}[] = [
  { value: "image/jpeg", label: "JPG", extension: "jpg" },
  { value: "image/png", label: "PNG", extension: "png" },
  { value: "image/webp", label: "WebP", extension: "webp" },
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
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
          reject(new Error("Unable to generate resized image."));
          return;
        }
        resolve(blob);
      },
      format,
      format === "image/png" ? undefined : quality
    );
  });
}

function getOutputName(name: string, format: ImageFormat) {
  const extension =
    FORMATS.find((item) => item.value === format)?.extension ?? "jpg";
  return `${name.replace(/\.[^/.]+$/, "")}-resized.${extension}`;
}

export default function ImageResizerWorkspace() {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const outputUrlRef = useRef<string | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [outputUrl, setOutputUrl] = useState("");
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);

  const [imageInfo, setImageInfo] = useState<ImageInfo | null>(null);

  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");

  const [keepAspectRatio, setKeepAspectRatio] = useState(true);
  const [format, setFormat] = useState<ImageFormat>("image/jpeg");
  const [quality, setQuality] = useState(85);

  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isResizing, setIsResizing] = useState(false);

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

      if (pixels > MAX_OUTPUT_PIXELS) {
        throw new Error(
          "Original image is too large. Maximum supported resolution is 30 megapixels."
        );
      }

      const url = URL.createObjectURL(selectedFile);
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }

      previewUrlRef.current = url;
      setFile(selectedFile);
      setPreviewUrl(url);
      setImageInfo({
        width: bitmap.width,
        height: bitmap.height,
        size: selectedFile.size,
        name: selectedFile.name,
        type: selectedFile.type,
      });

      setWidth(String(bitmap.width));
      setHeight(String(bitmap.height));
    } catch (err) {
      console.error("Image loading error:", err);
      setFile(null);
      setPreviewUrl("");
      setImageInfo(null);
      setError(
        err instanceof Error ? err.message : "Unable to load this image."
      );
    } finally {
      bitmap?.close();
      setIsLoading(false);
    }
  };

  const updateWidth = (value: string) => {
    setWidth(value);
    clearOutput();

    if (!keepAspectRatio || !imageInfo) return;

    const newWidth = Number(value);
    if (Number.isFinite(newWidth) && newWidth > 0) {
      const ratio = imageInfo.height / imageInfo.width;
      setHeight(String(Math.round(newWidth * ratio)));
    }
  };

  const updateHeight = (value: string) => {
    setHeight(value);
    clearOutput();

    if (!keepAspectRatio || !imageInfo) return;

    const newHeight = Number(value);
    if (Number.isFinite(newHeight) && newHeight > 0) {
      const ratio = imageInfo.width / imageInfo.height;
      setWidth(String(Math.round(newHeight * ratio)));
    }
  };

  const setPreset = (percentage: number) => {
    if (!imageInfo) return;

    const newWidth = Math.max(1, Math.round(imageInfo.width * percentage));
    const newHeight = Math.max(1, Math.round(imageInfo.height * percentage));

    setWidth(String(newWidth));
    setHeight(String(newHeight));
    clearOutput();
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

    if (isLoading || isResizing) return;

    const selectedFile = event.dataTransfer.files?.[0];
    if (selectedFile) {
      await loadImage(selectedFile);
    }
  };

  const resizeImage = async () => {
    if (!file || !imageInfo) {
      setError("Please upload an image first.");
      return;
    }

    const outputWidth = Number(width);
    const outputHeight = Number(height);

    if (
      !Number.isInteger(outputWidth) ||
      !Number.isInteger(outputHeight) ||
      outputWidth < 1 ||
      outputHeight < 1
    ) {
      setError("Enter valid image dimensions.");
      return;
    }

    if (
      outputWidth > MAX_OUTPUT_DIMENSION ||
      outputHeight > MAX_OUTPUT_DIMENSION
    ) {
      setError(
        `Maximum output width and height are ${MAX_OUTPUT_DIMENSION} pixels.`
      );
      return;
    }

    if (outputWidth * outputHeight > MAX_OUTPUT_PIXELS) {
      setError("Output resolution must not exceed 30 megapixels.");
      return;
    }

    setError("");
    setSuccess("");
    clearOutput();
    setIsResizing(true);

    let bitmap: ImageBitmap | null = null;

    try {
      bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      canvas.width = outputWidth;
      canvas.height = outputHeight;

      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Unable to create image canvas.");
      }

      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";

      if (format === "image/jpeg") {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, outputWidth, outputHeight);
      }

      context.drawImage(bitmap, 0, 0, outputWidth, outputHeight);

      const blob = await canvasToBlob(canvas, format, quality / 100);

      bitmap.close();
      bitmap = null;
      canvas.width = 0;
      canvas.height = 0;

      const url = URL.createObjectURL(blob);
      outputUrlRef.current = url;
      setOutputBlob(blob);
      setOutputUrl(url);
      setSuccess("Image resized successfully.");
    } catch (err) {
      console.error("Image resizing error:", err);
      setError(
        err instanceof Error ? err.message : "Unable to resize this image."
      );
    } finally {
      bitmap?.close();
      setIsResizing(false);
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
    setImageInfo(null);
    setWidth("");
    setHeight("");
    setFormat("image/jpeg");
    setQuality(85);
    setKeepAspectRatio(true);
    setError("");
    setSuccess("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const outputDimensions = width && height ? `${width} × ${height}` : "—";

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
            if (!isLoading && !isResizing) {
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
                {file && imageInfo
                  ? `${formatFileSize(file.size)} · ${imageInfo.width} × ${imageInfo.height} px`
                  : "JPG, PNG or WebP · Maximum size 20 MB"}
              </p>
            </div>

            {file && (
              <button
                type="button"
                onClick={resetWorkspace}
                disabled={isResizing}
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
                Resize images to exact dimensions while keeping aspect ratio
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
          {file && !isLoading && previewUrl && imageInfo && (
            <div className="flex flex-1 overflow-hidden">
              {outputUrl && outputBlob ? (
                <div className="grid h-full w-full grid-cols-1 gap-3 sm:grid-cols-2">
                  {/* Original */}
                  <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                    <div className="mb-2 flex shrink-0 items-center justify-between text-xs">
                      <span className="font-semibold text-slate-600">
                        Original ({imageInfo.width}×{imageInfo.height})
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

                  {/* Resized */}
                  <div className="flex flex-col overflow-hidden rounded-xl border border-teal-200 bg-teal-50/40 p-3">
                    <div className="mb-2 flex shrink-0 items-center justify-between text-xs">
                      <span className="font-semibold text-teal-700">
                        Resized ({width}×{height})
                      </span>
                      <span className="font-bold text-teal-700">
                        {formatFileSize(outputBlob.size)}
                      </span>
                    </div>
                    <div className="flex flex-1 items-center justify-center overflow-hidden rounded-lg bg-white p-2">
                      <img
                        src={outputUrl}
                        alt="Resized"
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
            Your image is resized locally in your browser.
          </div>
        </div>

        {/* RIGHT BOX: Zero-Scroll Compact Settings & Action Button */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div className="space-y-2.5">
            <h1 className="border-b border-slate-100 pb-2 text-base font-bold text-slate-800">
              Image Resizer
            </h1>

            {/* Width & Height Side-by-Side */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="resize-width"
                  className="mb-1 block text-[11px] font-semibold text-slate-700"
                >
                  Width (px)
                </label>
                <input
                  id="resize-width"
                  type="number"
                  min="1"
                  max={MAX_OUTPUT_DIMENSION}
                  value={width}
                  onChange={(event) => updateWidth(event.target.value)}
                  disabled={!file || isResizing}
                  placeholder="Width"
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-50"
                />
              </div>

              <div>
                <label
                  htmlFor="resize-height"
                  className="mb-1 block text-[11px] font-semibold text-slate-700"
                >
                  Height (px)
                </label>
                <input
                  id="resize-height"
                  type="number"
                  min="1"
                  max={MAX_OUTPUT_DIMENSION}
                  value={height}
                  onChange={(event) => updateHeight(event.target.value)}
                  disabled={!file || isResizing}
                  placeholder="Height"
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-50"
                />
              </div>
            </div>

            {/* Aspect Ratio Toggle */}
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5">
              <span className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                {keepAspectRatio ? (
                  <Lock size={13} className="text-teal-600" />
                ) : (
                  <Unlock size={13} className="text-slate-400" />
                )}
                Lock aspect ratio
              </span>

              <input
                type="checkbox"
                checked={keepAspectRatio}
                onChange={(event) => {
                  setKeepAspectRatio(event.target.checked);

                  if (event.target.checked && imageInfo) {
                    const newHeight = Math.round(
                      (Number(width || imageInfo.width) * imageInfo.height) /
                        imageInfo.width
                    );
                    setHeight(String(newHeight));
                  }

                  clearOutput();
                }}
                disabled={!file || isResizing}
                className="h-3.5 w-3.5 accent-teal-600"
              />
            </label>

            {/* Quick Presets */}
            <div>
              <p className="mb-1 text-[11px] font-semibold text-slate-700">
                Quick Resize
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { value: 0.25, label: "25%" },
                  { value: 0.5, label: "50%" },
                  { value: 0.75, label: "75%" },
                ].map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setPreset(preset.value)}
                    disabled={!file || isResizing}
                    className="rounded-lg border border-slate-200 bg-white py-1 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 disabled:opacity-40"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Output Format */}
            <div>
              <p className="mb-1 text-[11px] font-semibold text-slate-700">
                Output Format
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {FORMATS.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => {
                      setFormat(item.value);
                      clearOutput();
                    }}
                    disabled={isResizing}
                    className={`rounded-lg border py-1 text-xs font-semibold transition-colors ${
                      format === item.value
                        ? "border-teal-500 bg-teal-50 text-teal-800"
                        : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Quality Slider */}
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
              <div className="mb-1 flex items-center justify-between">
                <label className="text-[11px] font-semibold text-slate-700">
                  Quality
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
                disabled={format === "image/png" || !file || isResizing}
                className="w-full cursor-pointer accent-teal-600 disabled:cursor-not-allowed disabled:opacity-40"
              />
            </div>

            {/* Compact 3-Column Stats */}
            <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 py-1.5 text-center">
              <div>
                <p className="text-[10px] text-slate-500">Original</p>
                <p className="text-[11px] font-bold text-slate-800">
                  {imageInfo ? `${imageInfo.width}×${imageInfo.height}` : "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">New</p>
                <p className="text-[11px] font-bold text-slate-800">
                  {outputDimensions}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Size</p>
                <p className="text-[11px] font-bold text-teal-700">
                  {outputBlob ? formatFileSize(outputBlob.size) : "—"}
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
          <div className="mt-2.5 space-y-1.5">
            <button
              type="button"
              onClick={resizeImage}
              disabled={!file || isLoading || isResizing}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {isResizing ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Resizing...
                </>
              ) : (
                <>
                  <ImageIcon size={16} />
                  Resize Image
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
                Download Resized Image
              </button>
            )}

            {file && !outputBlob && (
              <button
                type="button"
                onClick={resetWorkspace}
                disabled={isResizing || isLoading}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:text-teal-600 disabled:opacity-50"
              >
                Upload Another Image
              </button>
            )}

            <p className="text-center text-[10px] leading-tight text-slate-400">
              JPG, PNG, WebP · Max 20 MB · 10,000 px
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
