"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  UploadCloud,
  Crop,
  Download,
  RefreshCw,
  Trash2,
  ShieldCheck,
  CheckCircle2,
  Loader2,
} from "lucide-react";

type CropBox = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type OutputFormat = "image/png" | "image/jpeg";
type AspectRatio = "free" | "1:1" | "4:3" | "16:9" | "3:2";

const aspectRatios: Record<AspectRatio, number | null> = {
  free: null,
  "1:1": 1,
  "4:3": 4 / 3,
  "16:9": 16 / 9,
  "3:2": 3 / 2,
};

function formatBytes(bytes: number): string {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ImageCropperWorkspace() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const startPointRef = useRef<{ x: number; y: number } | null>(null);

  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState("image");
  const [fileSize, setFileSize] = useState(0);

  const [cropBox, setCropBox] = useState<CropBox | null>(null);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("free");
  const [isDragging, setIsDragging] = useState(false);

  const [outputFormat, setOutputFormat] = useState<OutputFormat>("image/png");
  const [quality, setQuality] = useState(90);

  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputName, setOutputName] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    };
  }, [sourceUrl]);

  useEffect(() => {
    return () => {
      if (outputUrl) URL.revokeObjectURL(outputUrl);
    };
  }, [outputUrl]);

  const openFile = (file?: File) => {
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/gif"];
    if (!allowedTypes.includes(file.type)) {
      setError("Please upload a JPG, PNG or GIF image.");
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setError("Image size must be less than 20 MB.");
      return;
    }

    setError("");
    setCropBox(null);
    setOutputUrl(null);
    setOutputName("");

    const newUrl = URL.createObjectURL(file);
    setSourceUrl(newUrl);
    setFileName(file.name.replace(/\.[^/.]+$/, "") || "image");
    setFileSize(file.size);
    setOutputFormat("image/png");
    setAspectRatio("free");
  };

  const getPointerPosition = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(
        0,
        Math.min(100, ((event.clientX - rect.left) / rect.width) * 100)
      ),
      y: Math.max(
        0,
        Math.min(100, ((event.clientY - rect.top) / rect.height) * 100)
      ),
    };
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!sourceUrl) return;

    const position = getPointerPosition(event);
    event.currentTarget.setPointerCapture(event.pointerId);

    startPointRef.current = position;
    setIsDragging(true);
    setCropBox({ x: position.x, y: position.y, width: 0, height: 0 });
    setOutputUrl(null);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !startPointRef.current) return;

    const rect = event.currentTarget.getBoundingClientRect();
    const position = getPointerPosition(event);
    const start = startPointRef.current;

    const startX = (start.x / 100) * rect.width;
    const startY = (start.y / 100) * rect.height;
    const currentX = (position.x / 100) * rect.width;
    const currentY = (position.y / 100) * rect.height;

    const dx = currentX - startX;
    const dy = currentY - startY;

    let width = Math.abs(dx);
    let height = Math.abs(dy);

    const ratio = aspectRatios[aspectRatio];
    if (ratio !== null) {
      if (width / Math.max(height, 0.001) > ratio) {
        height = width / ratio;
      } else {
        width = height * ratio;
      }

      const maxWidth = dx >= 0 ? rect.width - startX : startX;
      const maxHeight = dy >= 0 ? rect.height - startY : startY;
      const scale = Math.min(
        1,
        maxWidth / Math.max(width, 0.001),
        maxHeight / Math.max(height, 0.001)
      );

      width *= scale;
      height *= scale;
    }

    const endX = startX + (dx >= 0 ? width : -width);
    const endY = startY + (dy >= 0 ? height : -height);

    setCropBox({
      x: (Math.min(startX, endX) / rect.width) * 100,
      y: (Math.min(startY, endY) / rect.height) * 100,
      width: (width / rect.width) * 100,
      height: (height / rect.height) * 100,
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    startPointRef.current = null;
  };

  const resetCrop = () => {
    setCropBox(null);
    setOutputUrl(null);
    setOutputName("");
    setError("");
  };

  const createCroppedImage = async () => {
    const image = imageRef.current;

    if (!image || !cropBox) {
      setError("Please select an area to crop first.");
      return;
    }

    if (cropBox.width < 1 || cropBox.height < 1) {
      setError("Please drag to select a larger crop area.");
      return;
    }

    setIsProcessing(true);
    setError("");

    try {
      const sourceWidth = image.naturalWidth;
      const sourceHeight = image.naturalHeight;

      const sourceX = Math.round((cropBox.x / 100) * sourceWidth);
      const sourceY = Math.round((cropBox.y / 100) * sourceHeight);
      const cropWidth = Math.max(
        1,
        Math.round((cropBox.width / 100) * sourceWidth)
      );
      const cropHeight = Math.max(
        1,
        Math.round((cropBox.height / 100) * sourceHeight)
      );

      const canvas = document.createElement("canvas");
      canvas.width = cropWidth;
      canvas.height = cropHeight;

      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Could not create the image canvas.");
      }

      if (outputFormat === "image/jpeg") {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, cropWidth, cropHeight);
      }

      context.drawImage(
        image,
        sourceX,
        sourceY,
        cropWidth,
        cropHeight,
        0,
        0,
        cropWidth,
        cropHeight
      );

      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(
          resolve,
          outputFormat,
          outputFormat === "image/jpeg" ? quality / 100 : undefined
        );
      });

      if (!blob) {
        throw new Error("Image export failed. Please try again.");
      }

      const newOutputUrl = URL.createObjectURL(blob);
      const extension = outputFormat === "image/png" ? "png" : "jpg";

      setOutputUrl(newOutputUrl);
      setOutputName(`${fileName}-cropped.${extension}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadImage = () => {
    if (!outputUrl) return;
    const link = document.createElement("a");
    link.href = outputUrl;
    link.download = outputName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const clearWorkspace = () => {
    setSourceUrl(null);
    setCropBox(null);
    setOutputUrl(null);
    setOutputName("");
    setFileName("image");
    setFileSize(0);
    setError("");
    setIsDragging(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif"
        className="hidden"
        onChange={(event) => openFile(event.target.files?.[0])}
      />

      {/* Fixed height 2-box grid so page never stretches or scrolls */}
      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-11rem)] lg:grid-cols-12">
        {/* LEFT BOX: Upload Area & Interactive Crop Canvas */}
        <div
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            openFile(event.dataTransfer.files?.[0]);
          }}
          className="flex min-h-[420px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-8 lg:h-full xl:col-span-9"
        >
          {/* Header */}
          <div className="mb-3 flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                {sourceUrl ? fileName : "Upload Image"}
              </h2>
              <p className="text-xs text-slate-500">
                {sourceUrl
                  ? `${formatBytes(fileSize)} · Drag over the image to select crop area`
                  : "Supports JPG, PNG and GIF · Maximum 20 MB"}
              </p>
            </div>

            {sourceUrl && (
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={resetCrop}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
                >
                  <RefreshCw size={13} />
                  Reset
                </button>
                <button
                  type="button"
                  onClick={clearWorkspace}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 size={14} />
                  Remove
                </button>
              </div>
            )}
          </div>

          {/* Empty Upload State */}
          {!sourceUrl ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="flex flex-1 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-8 text-center transition-colors hover:border-teal-400 hover:bg-teal-50/30"
            >
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                <UploadCloud size={26} />
              </div>

              <h3 className="text-sm font-bold text-slate-800">
                Click to upload or drag & drop image
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Crop images with custom dimensions or ready-made aspect ratios
              </p>

              <button
                type="button"
                className="mt-5 rounded-xl bg-slate-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600"
              >
                Choose Image
              </button>
            </div>
          ) : (
            <div className="flex flex-1 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100/80 p-3">
              <div
                ref={previewRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="relative inline-block max-h-full max-w-full cursor-crosshair touch-none select-none overflow-hidden"
              >
                <img
                  ref={imageRef}
                  src={sourceUrl}
                  alt="Image to crop"
                  draggable={false}
                  className="block max-h-[calc(100vh-19rem)] w-auto max-w-full select-none object-contain"
                />

                {cropBox && (
                  <div
                    className="pointer-events-none absolute border-2 border-teal-500 bg-teal-400/10 shadow-[0_0_0_9999px_rgba(15,23,42,0.38)]"
                    style={{
                      left: `${cropBox.x}%`,
                      top: `${cropBox.y}%`,
                      width: `${cropBox.width}%`,
                      height: `${cropBox.height}%`,
                    }}
                  >
                    <div className="absolute -left-1 -top-1 h-2.5 w-2.5 rounded-sm border border-white bg-teal-500" />
                    <div className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-sm border border-white bg-teal-500" />
                    <div className="absolute -bottom-1 -left-1 h-2.5 w-2.5 rounded-sm border border-white bg-teal-500" />
                    <div className="absolute -bottom-1 -right-1 h-2.5 w-2.5 rounded-sm border border-white bg-teal-500" />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Privacy Footer */}
          <div className="mt-3 flex shrink-0 items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <ShieldCheck size={14} className="text-teal-600" />
            Your image is cropped locally in your browser.
          </div>
        </div>

        {/* RIGHT BOX: Zero-Scroll Compact Settings & Action Button */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div className="space-y-3">
            <h1 className="border-b border-slate-100 pb-2 text-base font-bold text-slate-800">
              Image Cropper
            </h1>

            {/* Aspect Ratio */}
            <div>
              <label
                htmlFor="crop-ratio"
                className="mb-1 block text-[11px] font-semibold text-slate-700"
              >
                Aspect Ratio
              </label>
              <select
                id="crop-ratio"
                value={aspectRatio}
                onChange={(event) => {
                  setAspectRatio(event.target.value as AspectRatio);
                  setCropBox(null);
                  setOutputUrl(null);
                }}
                disabled={!sourceUrl}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-50"
              >
                <option value="free">Free Crop</option>
                <option value="1:1">Square (1:1)</option>
                <option value="4:3">Landscape (4:3)</option>
                <option value="16:9">Widescreen (16:9)</option>
                <option value="3:2">Photo (3:2)</option>
              </select>
            </div>

            {/* Output Format */}
            <div>
              <label
                htmlFor="output-format"
                className="mb-1 block text-[11px] font-semibold text-slate-700"
              >
                Output Format
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setOutputFormat("image/png");
                    setOutputUrl(null);
                  }}
                  disabled={!sourceUrl}
                  className={`rounded-lg border py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                    outputFormat === "image/png"
                      ? "border-teal-500 bg-teal-50 text-teal-800"
                      : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                  }`}
                >
                  PNG
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOutputFormat("image/jpeg");
                    setOutputUrl(null);
                  }}
                  disabled={!sourceUrl}
                  className={`rounded-lg border py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                    outputFormat === "image/jpeg"
                      ? "border-teal-500 bg-teal-50 text-teal-800"
                      : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                  }`}
                >
                  JPG
                </button>
              </div>
            </div>

            {/* JPG Quality */}
            {outputFormat === "image/jpeg" && (
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
                <div className="mb-1 flex items-center justify-between">
                  <label
                    htmlFor="image-quality"
                    className="text-[11px] font-semibold text-slate-700"
                  >
                    JPG Quality
                  </label>
                  <span className="text-xs font-bold text-teal-700">
                    {quality}%
                  </span>
                </div>
                <input
                  id="image-quality"
                  type="range"
                  min="50"
                  max="100"
                  value={quality}
                  onChange={(event) => setQuality(Number(event.target.value))}
                  disabled={!sourceUrl}
                  className="w-full cursor-pointer accent-teal-600"
                />
              </div>
            )}

            {/* Cropped Result Preview Thumbnail */}
            {outputUrl && (
              <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-2.5">
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-teal-700">
                  <CheckCircle2 size={13} />
                  Image Ready
                </div>
                <div className="flex h-24 items-center justify-center overflow-hidden rounded-lg bg-white p-1">
                  <img
                    src={outputUrl}
                    alt="Cropped result"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <p className="mt-1 truncate text-center text-[10px] text-slate-500">
                  {outputName}
                </p>
              </div>
            )}

            {/* Error Alert */}
            {error && (
              <p
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 p-2 text-[11px] text-rose-600"
              >
                {error}
              </p>
            )}
          </div>

          {/* Bottom Actions */}
          <div className="mt-3 space-y-1.5">
            <button
              type="button"
              onClick={createCroppedImage}
              disabled={!sourceUrl || !cropBox || isProcessing}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {isProcessing ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Cropping...
                </>
              ) : (
                <>
                  <Crop size={16} />
                  Crop Image
                </>
              )}
            </button>

            {outputUrl && (
              <button
                type="button"
                onClick={downloadImage}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2 text-xs font-bold text-teal-700 transition-colors hover:bg-teal-100"
              >
                <Download size={15} />
                Download Image
              </button>
            )}

            <p className="text-center text-[10px] leading-tight text-slate-400">
              JPG, PNG, GIF (still) · Max 20 MB
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
