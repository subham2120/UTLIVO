"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import {
  UploadCloud,
  Download,
  ShieldCheck,
  Trash2,
  Loader2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

type PageSize = "a4" | "letter";
type Orientation = "portrait" | "landscape";

interface PptxRendererLike {
  slideCount: number;
  load(
    source: File | Blob | ArrayBuffer | Uint8Array,
    onProgress?: (progress: number, message: string) => void
  ): Promise<void>;
  renderSlide(
    index: number,
    canvas: HTMLCanvasElement,
    width?: number
  ): Promise<void>;
  destroy(): void;
}

const MAX_FILE_SIZE = 25 * 1024 * 1024;
const MAX_SLIDES = 80;
const PREVIEW_WIDTH = 1280;
const EXPORT_WIDTH = 1600;

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function cleanFileName(name: string): string {
  return name.replace(/\.pptx$/i, "").replace(/[\\/:*?"<>|]/g, "-");
}

export default function PowerPointToPDFWorkspace() {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<PptxRendererLike | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [slideCount, setSlideCount] = useState(0);
  const [currentSlide, setCurrentSlide] = useState(0);

  const [pageSize, setPageSize] = useState<PageSize>("a4");
  const [orientation, setOrientation] = useState<Orientation>("landscape");

  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isRendering, setIsRendering] = useState(false);
  const [isConverting, setIsConverting] = useState(false);

  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    return () => {
      rendererRef.current?.destroy();
      rendererRef.current = null;
    };
  }, []);

  const renderPreview = async (slideIndex: number) => {
    const renderer = rendererRef.current;
    const canvas = previewCanvasRef.current;
    if (!renderer || !canvas) return;

    setError("");
    setIsRendering(true);

    try {
      await renderer.renderSlide(slideIndex, canvas, PREVIEW_WIDTH);
      setCurrentSlide(slideIndex);
    } catch (err) {
      console.error("Slide preview error:", err);
      setError("Unable to render this slide.");
    } finally {
      setIsRendering(false);
    }
  };

  const loadPowerPoint = async (selectedFile: File) => {
    setError("");
    setSuccess("");
    setSlideCount(0);
    setCurrentSlide(0);
    setProgress(0);

    if (!selectedFile.name.toLowerCase().endsWith(".pptx")) {
      setError("Please select a valid .pptx PowerPoint file.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("File size must be less than 25 MB.");
      return;
    }

    rendererRef.current?.destroy();
    rendererRef.current = null;

    if (previewCanvasRef.current) {
      previewCanvasRef.current.width = 0;
      previewCanvasRef.current.height = 0;
    }

    setFile(selectedFile);
    setIsLoading(true);
    setProgressText("Loading PowerPoint renderer...");

    try {
      // pptx-browser currently has no bundled TypeScript declarations.
      // @ts-expect-error pptx-browser does not provide TypeScript declarations.
      const pptxModule = await import("pptx-browser");

      const Renderer = (
        pptxModule as unknown as {
          PptxRenderer: new () => PptxRendererLike;
        }
      ).PptxRenderer;

      if (!Renderer) {
        throw new Error("PowerPoint rendering library could not be loaded.");
      }

      const renderer = new Renderer();
      rendererRef.current = renderer;

      await renderer.load(selectedFile, (value, message) => {
        setProgress(Math.min(65, Math.round(value * 65)));
        setProgressText(message || "Reading PowerPoint file...");
      });

      if (renderer.slideCount === 0) {
        throw new Error("No slides were found in this presentation.");
      }

      if (renderer.slideCount > MAX_SLIDES) {
        throw new Error(
          `This presentation contains ${renderer.slideCount} slides. Maximum supported slides: ${MAX_SLIDES}.`
        );
      }

      setSlideCount(renderer.slideCount);
      setProgress(75);
      setProgressText("Rendering first slide...");

      const canvas = previewCanvasRef.current;
      if (!canvas) {
        throw new Error("Slide preview area is unavailable.");
      }

      await renderer.renderSlide(0, canvas, PREVIEW_WIDTH);

      setCurrentSlide(0);
      setProgress(100);
      setProgressText("Presentation loaded successfully.");
    } catch (err) {
      console.error("PowerPoint loading error:", err);
      rendererRef.current?.destroy();
      rendererRef.current = null;
      setFile(null);
      setSlideCount(0);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to read this PowerPoint file."
      );
      setProgressText("");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      await loadPowerPoint(selectedFile);
    }
    event.target.value = "";
  };

  const handleDrop = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    if (isLoading || isConverting) return;

    const selectedFile = event.dataTransfer.files?.[0];
    if (selectedFile) {
      await loadPowerPoint(selectedFile);
    }
  };

  const resetWorkspace = () => {
    rendererRef.current?.destroy();
    rendererRef.current = null;

    if (previewCanvasRef.current) {
      previewCanvasRef.current.width = 0;
      previewCanvasRef.current.height = 0;
    }

    setFile(null);
    setSlideCount(0);
    setCurrentSlide(0);
    setError("");
    setSuccess("");
    setProgress(0);
    setProgressText("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const goToPreviousSlide = async () => {
    if (currentSlide > 0 && !isRendering) {
      await renderPreview(currentSlide - 1);
    }
  };

  const goToNextSlide = async () => {
    if (currentSlide < slideCount - 1 && !isRendering) {
      await renderPreview(currentSlide + 1);
    }
  };

  const convertToPDF = async () => {
    const renderer = rendererRef.current;

    if (!file || !renderer || slideCount === 0) {
      setError("Please upload a PowerPoint file first.");
      return;
    }

    setError("");
    setSuccess("");
    setIsConverting(true);
    setProgress(0);

    let temporaryCanvas: HTMLCanvasElement | null = null;

    try {
      setProgressText("Preparing PDF document...");
      const { jsPDF } = await import("jspdf");

      const pdf = new jsPDF({
        orientation,
        unit: "mm",
        format: pageSize,
      });

      const margin = 8;
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const availableWidth = pageWidth - margin * 2;
      const availableHeight = pageHeight - margin * 2;

      temporaryCanvas = document.createElement("canvas");

      for (let index = 0; index < slideCount; index++) {
        setProgressText(`Converting slide ${index + 1} of ${slideCount}...`);

        await renderer.renderSlide(index, temporaryCanvas, EXPORT_WIDTH);

        const imageData = temporaryCanvas.toDataURL("image/jpeg", 0.94);
        const imageWidth = temporaryCanvas.width;
        const imageHeight = temporaryCanvas.height;

        if (imageWidth === 0 || imageHeight === 0) {
          throw new Error(`Slide ${index + 1} could not be rendered.`);
        }

        const scale = Math.min(
          availableWidth / imageWidth,
          availableHeight / imageHeight
        );

        const finalWidth = imageWidth * scale;
        const finalHeight = imageHeight * scale;
        const x = (pageWidth - finalWidth) / 2;
        const y = (pageHeight - finalHeight) / 2;

        if (index > 0) {
          pdf.addPage();
        }

        pdf.addImage(
          imageData,
          "JPEG",
          x,
          y,
          finalWidth,
          finalHeight,
          undefined,
          "FAST"
        );

        temporaryCanvas.width = 0;
        temporaryCanvas.height = 0;
        setProgress(Math.round(((index + 1) / slideCount) * 95));
      }

      setProgressText("Generating downloadable PDF...");
      pdf.save(`${cleanFileName(file.name)}.pdf`);

      setProgress(100);
      setProgressText("Conversion completed.");
      setSuccess(`Successfully converted ${slideCount} slides into one PDF.`);
    } catch (err) {
      console.error("PowerPoint to PDF error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to convert this presentation."
      );
      setProgressText("");
    } finally {
      if (temporaryCanvas) {
        temporaryCanvas.width = 0;
        temporaryCanvas.height = 0;
      }
      setIsConverting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <input
        ref={inputRef}
        type="file"
        accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Fixed height 2-box grid so page never stretches or scrolls */}
      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-11rem)] lg:grid-cols-12">
        {/* LEFT BOX: Upload Area & Centered Slide Canvas Preview */}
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
                {file ? file.name : "Upload PowerPoint Presentation"}
              </h2>
              <p className="text-xs text-slate-500">
                {file
                  ? `${formatFileSize(file.size)}${
                      slideCount > 0 ? ` · ${slideCount} slides` : ""
                    }`
                  : "PPTX format only · Maximum size 25 MB"}
              </p>
            </div>

            {file && (
              <button
                type="button"
                onClick={resetWorkspace}
                disabled={isLoading || isConverting}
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
                Click to upload or drag & drop PPTX
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Convert your PowerPoint slides into a PDF directly in your browser
              </p>

              <button
                type="button"
                className="mt-5 rounded-xl bg-slate-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600"
              >
                Choose PPTX File
              </button>
            </div>
          )}

          {/* Loading State */}
          {isLoading && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 size={24} className="animate-spin text-teal-600" />
              <p>{progressText || "Loading presentation..."}</p>
              {progress > 0 && (
                <div className="mt-1 h-1.5 w-48 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-teal-600 transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              )}
            </div>
          )}

          {/* Always-mounted canvas container so ref is ready on first upload */}
          <div
            className={`flex flex-1 flex-col overflow-hidden gap-3 ${
              file && !isLoading ? "flex" : "hidden"
            }`}
          >
            <div className="relative flex flex-1 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <canvas
                ref={previewCanvasRef}
                className="max-h-full max-w-full rounded-md bg-white object-contain shadow-sm"
              />
              {isRendering && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/60 text-xs font-medium text-slate-600">
                  <Loader2 size={18} className="mr-2 animate-spin text-teal-600" />
                  Rendering slide...
                </div>
              )}
            </div>

            {/* Slide Navigation */}
            {slideCount > 0 && (
              <div className="flex shrink-0 items-center justify-between rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2">
                <button
                  type="button"
                  onClick={goToPreviousSlide}
                  disabled={currentSlide === 0 || isRendering || isConverting}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={15} />
                  Prev
                </button>

                <span className="text-xs font-bold text-slate-700">
                  Slide {currentSlide + 1} of {slideCount}
                </span>

                <button
                  type="button"
                  onClick={goToNextSlide}
                  disabled={
                    currentSlide >= slideCount - 1 ||
                    isRendering ||
                    isConverting
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight size={15} />
                </button>
              </div>
            )}
          </div>

          {/* Privacy Footer */}
          <div className="mt-3 flex shrink-0 items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <ShieldCheck size={14} className="text-teal-600" />
            Your PowerPoint file is processed locally in your browser.
          </div>
        </div>

        {/* RIGHT BOX: Zero-Scroll Compact Settings & Action Button */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div className="space-y-3">
            <h1 className="border-b border-slate-100 pb-2.5 text-base font-bold text-slate-800">
              PowerPoint to PDF
            </h1>

            {/* Page Size */}
            <div>
              <p className="mb-1 text-[11px] font-semibold text-slate-700">
                Page Size
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setPageSize("a4")}
                  disabled={isConverting}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    pageSize === "a4"
                      ? "border-teal-500 bg-teal-50 text-teal-800"
                      : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                  }`}
                >
                  A4
                </button>

                <button
                  type="button"
                  onClick={() => setPageSize("letter")}
                  disabled={isConverting}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    pageSize === "letter"
                      ? "border-teal-500 bg-teal-50 text-teal-800"
                      : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                  }`}
                >
                  Letter
                </button>
              </div>
            </div>

            {/* Orientation */}
            <div>
              <p className="mb-1 text-[11px] font-semibold text-slate-700">
                Orientation
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setOrientation("portrait")}
                  disabled={isConverting}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    orientation === "portrait"
                      ? "border-teal-500 bg-teal-50 text-teal-800"
                      : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                  }`}
                >
                  Portrait
                </button>

                <button
                  type="button"
                  onClick={() => setOrientation("landscape")}
                  disabled={isConverting}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    orientation === "landscape"
                      ? "border-teal-500 bg-teal-50 text-teal-800"
                      : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                  }`}
                >
                  Landscape
                </button>
              </div>
            </div>

            {/* Compact 3-Column Stats */}
            <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 py-2 text-center">
              <div>
                <p className="text-[10px] text-slate-500">Slides</p>
                <p className="text-xs font-bold text-slate-800">
                  {slideCount || "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Current</p>
                <p className="text-xs font-bold text-slate-800">
                  {slideCount ? currentSlide + 1 : "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Size</p>
                <p className="text-xs font-bold text-slate-800">
                  {file ? formatFileSize(file.size) : "—"}
                </p>
              </div>
            </div>

            {/* Conversion Progress */}
            {isConverting && (
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-medium text-slate-600">
                  <span className="truncate pr-2">{progressText}</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-teal-600 transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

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
          <div className="mt-3 space-y-2">
            <button
              type="button"
              onClick={convertToPDF}
              disabled={
                !file ||
                slideCount === 0 ||
                isLoading ||
                isRendering ||
                isConverting
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {isConverting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Converting...
                </>
              ) : (
                <>
                  <Download size={16} />
                  Convert to PDF
                </>
              )}
            </button>

            {file && (
              <button
                type="button"
                onClick={resetWorkspace}
                disabled={isConverting || isLoading}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:text-teal-600 disabled:opacity-50"
              >
                Convert Another PPTX
              </button>
            )}

            <p className="text-center text-[10px] leading-tight text-slate-400">
              .pptx only · Max 25 MB · 80 slides
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
