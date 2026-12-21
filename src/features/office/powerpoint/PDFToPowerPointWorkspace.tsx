"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import {
  FileType,
  UploadCloud,
  Download,
  ShieldCheck,
  Trash2,
  Loader2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

type SlideFormat = "wide" | "standard";

interface PdfPageLike {
  getViewport: (options: { scale: number }) => {
    width: number;
    height: number;
  };
  render: (options: {
    canvasContext: CanvasRenderingContext2D;
    viewport: unknown;
    background?: string;
  }) => {
    promise: Promise<void>;
  };
  cleanup: () => void;
}

interface PdfDocumentLike {
  numPages: number;
  getPage: (pageNumber: number) => Promise<PdfPageLike>;
  destroy: () => Promise<void>;
}

const MAX_FILE_SIZE = 25 * 1024 * 1024;
const MAX_PAGES = 60;
const PREVIEW_WIDTH = 1100;
const EXPORT_WIDTH = 2000;

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function cleanFileName(name: string): string {
  return name.replace(/\.pdf$/i, "").replace(/[\\/:*?"<>|]/g, "-");
}

export default function PDFToPowerPointWorkspace() {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const pdfRef = useRef<PdfDocumentLike | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);

  const [slideFormat, setSlideFormat] = useState<SlideFormat>("wide");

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
      const pdf = pdfRef.current;
      pdfRef.current = null;
      if (pdf) {
        void pdf.destroy().catch((err) => {
          console.warn("PDF cleanup warning:", err);
        });
      }
    };
  }, []);

  const renderPage = async (
    pdf: PdfDocumentLike,
    pageNumber: number,
    canvas: HTMLCanvasElement,
    maxWidth: number
  ) => {
    const page = await pdf.getPage(pageNumber);

    try {
      const originalViewport = page.getViewport({ scale: 1 });
      const scale = Math.min(maxWidth / originalViewport.width, 2);
      const viewport = page.getViewport({ scale });

      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Unable to create canvas context.");
      }

      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);

      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({
        canvasContext: context,
        viewport,
        background: "rgb(255,255,255)",
      }).promise;
    } finally {
      page.cleanup();
    }
  };

  const loadPDF = async (selectedFile: File) => {
    setError("");
    setSuccess("");
    setPageCount(0);
    setCurrentPage(1);
    setProgress(0);

    if (!selectedFile.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a valid PDF file.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("File size must be less than 25 MB.");
      return;
    }

    const previousPdf = pdfRef.current;
    pdfRef.current = null;
    if (previousPdf) {
      await previousPdf.destroy().catch(() => undefined);
    }

    if (previewCanvasRef.current) {
      previewCanvasRef.current.width = 0;
      previewCanvasRef.current.height = 0;
    }

    setFile(selectedFile);
    setIsLoading(true);
    setProgressText("Loading PDF processing engine...");

    try {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

      const fileData = new Uint8Array(await selectedFile.arrayBuffer());
      const loadingTask = pdfjs.getDocument({ data: fileData });
      const pdf = await loadingTask.promise;

      pdfRef.current = pdf as unknown as PdfDocumentLike;

      if (pdf.numPages === 0) {
        throw new Error("No pages were found in this PDF.");
      }

      if (pdf.numPages > MAX_PAGES) {
        throw new Error(
          `This PDF contains ${pdf.numPages} pages. Maximum supported pages: ${MAX_PAGES}.`
        );
      }

      setPageCount(pdf.numPages);
      setProgress(30);
      setProgressText("Preparing page preview...");

      if (!previewCanvasRef.current) {
        throw new Error("PDF preview area is unavailable.");
      }

      await renderPage(
        pdf as unknown as PdfDocumentLike,
        1,
        previewCanvasRef.current,
        PREVIEW_WIDTH
      );

      setCurrentPage(1);
      setProgress(100);
      setProgressText("PDF loaded successfully.");
    } catch (err) {
      console.error("PDF loading error:", err);

      const failedPdf = pdfRef.current;
      pdfRef.current = null;
      if (failedPdf) {
        await failedPdf.destroy().catch(() => undefined);
      }

      setFile(null);
      setPageCount(0);
      setError(
        err instanceof Error ? err.message : "Unable to read this PDF file."
      );
      setProgressText("");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      await loadPDF(selectedFile);
    }
    event.target.value = "";
  };

  const handleDrop = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    if (isLoading || isConverting) return;

    const selectedFile = event.dataTransfer.files?.[0];
    if (selectedFile) {
      await loadPDF(selectedFile);
    }
  };

  const changePage = async (pageNumber: number) => {
    const pdf = pdfRef.current;
    const canvas = previewCanvasRef.current;

    if (
      !pdf ||
      !canvas ||
      pageNumber < 1 ||
      pageNumber > pageCount ||
      isRendering
    ) {
      return;
    }

    setIsRendering(true);
    setError("");

    try {
      await renderPage(pdf, pageNumber, canvas, PREVIEW_WIDTH);
      setCurrentPage(pageNumber);
    } catch (err) {
      console.error("Page preview error:", err);
      setError("Unable to render this PDF page.");
    } finally {
      setIsRendering(false);
    }
  };

  const resetWorkspace = async () => {
    const pdf = pdfRef.current;
    pdfRef.current = null;

    if (pdf) {
      await pdf.destroy().catch(() => undefined);
    }

    if (previewCanvasRef.current) {
      previewCanvasRef.current.width = 0;
      previewCanvasRef.current.height = 0;
    }

    setFile(null);
    setPageCount(0);
    setCurrentPage(1);
    setError("");
    setSuccess("");
    setProgress(0);
    setProgressText("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const convertToPowerPoint = async () => {
    const pdf = pdfRef.current;

    if (!file || !pdf || pageCount === 0) {
      setError("Please upload a PDF file first.");
      return;
    }

    setError("");
    setSuccess("");
    setIsConverting(true);
    setProgress(0);

    let canvas: HTMLCanvasElement | null = null;

    try {
      setProgressText("Loading PowerPoint generator...");
      const pptxModule = await import("pptxgenjs");
      const PptxGenJS = pptxModule.default;

      const pptx = new PptxGenJS();

      const slideWidth = slideFormat === "wide" ? 13.333 : 10;
      const slideHeight = 7.5;
      const customLayoutName =
        slideFormat === "wide" ? "UTLIVO_PDF_WIDE" : "UTLIVO_PDF_STANDARD";

      pptx.defineLayout({
        name: customLayoutName,
        width: slideWidth,
        height: slideHeight,
      });

      pptx.layout = customLayoutName;
      pptx.author = "UTLIVO";
      pptx.subject = "PDF to PowerPoint conversion";
      pptx.title = cleanFileName(file.name);
      pptx.company = "UTLIVO";
      // Removed pptx.lang = "en-US" (not in PptxGenJS TypeScript types)

      canvas = document.createElement("canvas");

      for (let pageNumber = 1; pageNumber <= pageCount; pageNumber++) {
        setProgressText(`Converting page ${pageNumber} of ${pageCount}...`);

        const page = await pdf.getPage(pageNumber);

        try {
          const originalViewport = page.getViewport({ scale: 1 });
          const scale = Math.min(EXPORT_WIDTH / originalViewport.width, 3);
          const viewport = page.getViewport({ scale });

          const context = canvas.getContext("2d");
          if (!context) {
            throw new Error("Unable to create export canvas.");
          }

          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);

          context.fillStyle = "#ffffff";
          context.fillRect(0, 0, canvas.width, canvas.height);

          await page.render({
            canvasContext: context,
            viewport,
            background: "rgb(255,255,255)",
          }).promise;

          const imageData = canvas.toDataURL("image/jpeg", 0.93);
          const imageAspectRatio = canvas.width / canvas.height;
          const slideAspectRatio = slideWidth / slideHeight;

          let imageWidth = slideWidth;
          let imageHeight = slideHeight;
          let imageX = 0;
          let imageY = 0;

          if (imageAspectRatio > slideAspectRatio) {
            imageHeight = slideWidth / imageAspectRatio;
            imageY = (slideHeight - imageHeight) / 2;
          } else {
            imageWidth = slideHeight * imageAspectRatio;
            imageX = (slideWidth - imageWidth) / 2;
          }

          const slide = pptx.addSlide();
          slide.background = { color: "FFFFFF" };
          slide.addImage({
            data: imageData,
            x: imageX,
            y: imageY,
            w: imageWidth,
            h: imageHeight,
          });
        } finally {
          page.cleanup();
          canvas.width = 0;
          canvas.height = 0;
        }

        setProgress(Math.round((pageNumber / pageCount) * 85));
      }

      setProgressText("Generating PowerPoint file...");
      setProgress(90);

      await pptx.writeFile({
        fileName: `${cleanFileName(file.name)}.pptx`,
        compression: true,
      });

      setProgress(100);
      setProgressText("Conversion completed.");
      setSuccess(
        `Successfully converted ${pageCount} PDF pages into PowerPoint slides.`
      );
    } catch (err) {
      console.error("PDF to PowerPoint error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to convert this PDF into PowerPoint."
      );
      setProgressText("");
    } finally {
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
      setIsConverting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Fixed height 2-box grid so page never stretches or scrolls */}
      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-11rem)] lg:grid-cols-12">
        {/* LEFT BOX: Upload Area & Centered PDF Canvas Preview */}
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
                {file ? file.name : "Upload PDF Document"}
              </h2>
              <p className="text-xs text-slate-500">
                {file
                  ? `${formatFileSize(file.size)}${
                      pageCount > 0 ? ` · ${pageCount} pages` : ""
                    }`
                  : "PDF format only · Maximum size 25 MB"}
              </p>
            </div>

            {file && (
              <button
                type="button"
                onClick={resetWorkspace}
                disabled={isConverting || isLoading}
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
                Click to upload or drag & drop PDF
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Convert PDF pages into PowerPoint slides directly in your browser
              </p>

              <button
                type="button"
                className="mt-5 rounded-xl bg-slate-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600"
              >
                Choose PDF File
              </button>
            </div>
          )}

          {/* Loading State */}
          {isLoading && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 size={24} className="animate-spin text-teal-600" />
              <p>{progressText || "Loading PDF..."}</p>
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
            className={`flex-1 flex-col gap-3 overflow-hidden ${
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
                  <Loader2
                    size={18}
                    className="mr-2 animate-spin text-teal-600"
                  />
                  Rendering page...
                </div>
              )}
            </div>

            {/* Page Navigation */}
            {pageCount > 0 && (
              <div className="flex shrink-0 items-center justify-between rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2">
                <button
                  type="button"
                  onClick={() => changePage(currentPage - 1)}
                  disabled={currentPage === 1 || isRendering || isConverting}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={15} />
                  Prev
                </button>

                <span className="text-xs font-bold text-slate-700">
                  Page {currentPage} of {pageCount}
                </span>

                <button
                  type="button"
                  onClick={() => changePage(currentPage + 1)}
                  disabled={
                    currentPage === pageCount || isRendering || isConverting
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
            Your PDF is processed locally in your browser.
          </div>
        </div>

        {/* RIGHT BOX: Zero-Scroll Compact Settings & Action Button */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div className="space-y-3">
            <h1 className="border-b border-slate-100 pb-2.5 text-base font-bold text-slate-800">
              PDF to PowerPoint
            </h1>

            {/* Slide Format */}
            <div>
              <p className="mb-1 text-[11px] font-semibold text-slate-700">
                Slide Format
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setSlideFormat("wide")}
                  disabled={isConverting}
                  className={`rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ${
                    slideFormat === "wide"
                      ? "border-teal-500 bg-teal-50 text-teal-800"
                      : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                  }`}
                >
                  Widescreen
                  <span className="block text-[10px] font-normal opacity-75">
                    16:9
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setSlideFormat("standard")}
                  disabled={isConverting}
                  className={`rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ${
                    slideFormat === "standard"
                      ? "border-teal-500 bg-teal-50 text-teal-800"
                      : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
                  }`}
                >
                  Standard
                  <span className="block text-[10px] font-normal opacity-75">
                    4:3
                  </span>
                </button>
              </div>
            </div>

            {/* Info Note */}
            <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-[11px] leading-4 text-slate-600">
              <FileType size={14} className="mt-0.5 shrink-0 text-teal-600" />
              <span>
                Each PDF page becomes one full-slide image in your .pptx file.
              </span>
            </div>

            {/* Compact 3-Column Stats */}
            <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 py-2 text-center">
              <div>
                <p className="text-[10px] text-slate-500">Pages</p>
                <p className="text-xs font-bold text-slate-800">
                  {pageCount || "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Current</p>
                <p className="text-xs font-bold text-slate-800">
                  {pageCount ? currentPage : "—"}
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
              onClick={convertToPowerPoint}
              disabled={
                !file ||
                pageCount === 0 ||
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
                  Convert to PowerPoint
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
                Convert Another PDF
              </button>
            )}

            <p className="text-center text-[10px] leading-tight text-slate-400">
              .pdf only · Max 25 MB · 60 pages
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
