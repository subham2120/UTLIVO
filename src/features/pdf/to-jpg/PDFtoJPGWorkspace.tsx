"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import type { PDFDocumentLoadingTask } from "pdfjs-dist";

import {
  UploadCloud,
  FileText,
  Image as ImageIcon,
  Download,
  Loader2,
  ShieldCheck,
  Trash2,
  Archive,
  ExternalLink,
} from "lucide-react";


interface ConvertedPage {
  pageNumber: number;
  blob: Blob;
  url: string;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function PDFtoJPGWorkspace() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [quality, setQuality] = useState(0.85);
  const [scale, setScale] = useState(1.5);

  const [pages, setPages] = useState<ConvertedPage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState("");
  const [zipProgress, setZipProgress] = useState(0);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const outputUrlsRef = useRef<string[]>([]);

  function clearOutputs() {
    outputUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    outputUrlsRef.current = [];
    setPages([]);
    setMessage("");
    setZipProgress(0);
  }

  function clearPreview() {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreviewUrl(null);
  }

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
      outputUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      outputUrlsRef.current = [];
    };
  }, []);

  function canvasToBlob(
    canvas: HTMLCanvasElement,
    imageQuality: number
  ): Promise<Blob> {
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Unable to create JPG image."));
            return;
          }
          resolve(blob);
        },
        "image/jpeg",
        imageQuality
      );
    });
  }

  async function processSelectedFile(selectedFile: File) {
    clearOutputs();
    clearPreview();

    setFile(null);
    setPageCount(0);
    setError("");
    setMessage("");
    setProgress("Reading PDF...");
    setIsLoading(true);

    const isPDF =
      selectedFile.type === "application/pdf" ||
      selectedFile.name.toLowerCase().endsWith(".pdf");

    if (!isPDF) {
      setError("Please select a valid PDF file.");
      setIsLoading(false);
      setProgress("");
      return;
    }

    if (selectedFile.size > 50 * 1024 * 1024) {
      setError("Maximum supported file size is 50 MB.");
      setIsLoading(false);
      setProgress("");
      return;
    }

    let loadingTask: PDFDocumentLoadingTask | null = null;

    try {
      const pdfjsLib = await import("pdfjs-dist");
      pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      const buffer = await selectedFile.arrayBuffer();

      loadingTask = pdfjsLib.getDocument({
        data: new Uint8Array(buffer),
      });

      const pdf = await loadingTask.promise;

      if (pdf.numPages > 50) {
        throw new Error(
          "This tool currently supports up to 50 pages per conversion."
        );
      }

      const url = URL.createObjectURL(selectedFile);
      previewUrlRef.current = url;
      setPreviewUrl(url);

      setFile(selectedFile);
      setPageCount(pdf.numPages);
      setMessage("PDF loaded successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to read this PDF.");
    } finally {
      if (loadingTask) {
        await loadingTask.destroy();
      }
      setIsLoading(false);
      setProgress("");
    }
  }

  async function handleFileSelection(event: ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.target.files?.[0];
    event.target.value = "";
    if (!selectedFile) return;
    await processSelectedFile(selectedFile);
  }

  async function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const droppedFile = event.dataTransfer.files?.[0];
    if (!droppedFile) return;
    await processSelectedFile(droppedFile);
  }

  async function convertPDF() {
    if (!file) {
      setError("Please select a PDF file first.");
      return;
    }

    setIsLoading(true);
    setError("");
    clearOutputs();

    const generatedPages: ConvertedPage[] = [];
    const generatedUrls: string[] = [];

    let loadingTask: PDFDocumentLoadingTask | null = null;

    try {
      const pdfjsLib = await import("pdfjs-dist");
      pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      const buffer = await file.arrayBuffer();

      loadingTask = pdfjsLib.getDocument({
        data: new Uint8Array(buffer),
      });

      const pdf = await loadingTask.promise;

      if (pdf.numPages > 50) {
        throw new Error("PDF contains more than 50 pages.");
      }

      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        setProgress(`Converting page ${pageNumber} of ${pdf.numPages}...`);

        const page = await pdf.getPage(pageNumber);
        const viewport = page.getViewport({ scale });

        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);

        const totalPixels = canvas.width * canvas.height;

        if (totalPixels > 32_000_000) {
          throw new Error(
            `Page ${pageNumber} is too large at this resolution. Select a lower resolution and try again.`
          );
        }

        const context = canvas.getContext("2d");

        if (!context) {
          throw new Error("Unable to create canvas context.");
        }

        context.fillStyle = "#FFFFFF";
        context.fillRect(0, 0, canvas.width, canvas.height);

        await page.render({
          canvas,
          viewport,
        }).promise;

        const blob = await canvasToBlob(canvas, quality);
        const url = URL.createObjectURL(blob);

        generatedUrls.push(url);
        generatedPages.push({
          pageNumber,
          blob,
          url,
        });

        page.cleanup();
        canvas.width = 0;
        canvas.height = 0;
      }

      outputUrlsRef.current = generatedUrls;
      setPages(generatedPages);
      setMessage("All PDF pages converted successfully to JPG.");
    } catch (err) {
      generatedUrls.forEach((url) => URL.revokeObjectURL(url));
      setError(err instanceof Error ? err.message : "PDF conversion failed.");
    } finally {
      if (loadingTask) {
        await loadingTask.destroy();
      }
      setIsLoading(false);
      setProgress("");
    }
  }

  function downloadImage(page: ConvertedPage) {
    const link = document.createElement("a");
    link.href = page.url;
    link.download = `ezlivo-page-${page.pageNumber}.jpg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
  async function downloadAllImages() {
    if (pages.length === 0) return;

    // Single page: Download JPG directly
    if (pages.length === 1) {
      downloadImage(pages[0]);
      setMessage("JPG image downloaded successfully.");
      return;
    }

    // Multiple pages: Download as ZIP
    setZipProgress(0);
    setError("");

    try {
      const JSZip = (await import("jszip")).default;
      const zip = new JSZip();

      pages.forEach((page) => {
        zip.file(
          `page-${page.pageNumber}.jpg`,
          page.blob
        );
      });

      const zipBlob = await zip.generateAsync(
        { type: "blob" },
        (metadata) => {
          setZipProgress(Math.round(metadata.percent));
        }
      );

      const zipUrl = URL.createObjectURL(zipBlob);
      const link = document.createElement("a");

      link.href = zipUrl;
      link.download = "ezlivo-pdf-images.zip";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        URL.revokeObjectURL(zipUrl);
      }, 1000);

      setMessage("All JPG images downloaded as ZIP.");
    } catch {
      setError("Unable to create ZIP file.");
    } finally {
      setZipProgress(0);
    }
  }

  function removeFile() {
    clearOutputs();
    clearPreview();
    setFile(null);
    setPageCount(0);
    setError("");
    setMessage("");
    setProgress("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        onChange={handleFileSelection}
        className="hidden"
      />

      {/* Fixed height grid so page never stretches or scrolls */}
      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-11rem)] lg:grid-cols-12">
        {/* LEFT BOX: Upload Area / PDF Preview / Scrollable JPG Cards */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="flex min-h-[420px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-8 lg:h-full xl:col-span-9"
        >
          {/* Header */}
          <div className="mb-4 flex shrink-0 items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-800">
                {pages.length > 0
                  ? `Converted JPG Images (${pages.length})`
                  : file
                    ? "Selected PDF"
                    : "Upload PDF"}
              </h2>
              <p className="text-xs text-slate-500">
                {pages.length > 0
                  ? "Click any image to preview or use JPG button to download"
                  : file
                    ? `${pageCount} pages · ${formatSize(file.size)}`
                    : "Maximum 50 MB and 50 pages per conversion"}
              </p>
            </div>

            {file && (
              <button
                type="button"
                onClick={removeFile}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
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
                Convert your PDF pages into high-quality JPG images
              </p>

              <button
                type="button"
                className="mt-5 rounded-xl bg-slate-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600"
              >
                Choose PDF File
              </button>
            </div>
          )}

          {/* Reading / Converting Spinner */}
          {isLoading && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 size={24} className="animate-spin text-teal-600" />
              <p>{progress || "Processing PDF..."}</p>
            </div>
          )}

          {/* Centered PDF Preview OR Scrollable Converted JPG Cards */}
          {file && !isLoading && (
            <div
              className={`flex flex-1 flex-wrap justify-center gap-4 overflow-y-auto py-2 pr-1 ${pages.length === 0 ? "items-center" : "items-start content-start"
                }`}
            >
              {pages.length === 0 ? (
                <div
                  onClick={() =>
                    previewUrl &&
                    window.open(previewUrl, "_blank", "noopener,noreferrer")
                  }
                  title="Click to open PDF"
                  className="group flex h-64 w-52 cursor-pointer flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3 transition-all hover:border-teal-300 hover:bg-white hover:shadow-md"
                >
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="rounded bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600 ring-1 ring-slate-200">
                      {pageCount} pages
                    </span>
                    <ExternalLink
                      size={13}
                      className="text-slate-400 opacity-0 transition-opacity group-hover:opacity-100"
                    />
                  </div>

                  <div className="relative flex flex-1 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white">
                    {previewUrl && (
                      <iframe
                        src={`${previewUrl}#page=1&toolbar=0&navpanes=0&scrollbar=0&view=Fit`}
                        title={file.name}
                        className="pointer-events-none h-full w-full border-0"
                      />
                    )}
                    <div className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center bg-slate-50">
                      <FileText size={28} className="text-teal-600" />
                    </div>
                  </div>

                  <div className="mt-2 text-center">
                    <p
                      title={file.name}
                      className="truncate text-[11px] font-semibold text-slate-700 group-hover:text-teal-700"
                    >
                      {file.name}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {formatSize(file.size)}
                    </p>
                  </div>
                </div>
              ) : (
                pages.map((page) => (
                  <div
                    key={page.pageNumber}
                    onClick={() =>
                      window.open(page.url, "_blank", "noopener,noreferrer")
                    }
                    title={`Open page ${page.pageNumber} JPG`}
                    className="group flex h-64 w-48 cursor-pointer flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 transition-all hover:border-teal-300 hover:bg-white hover:shadow-md"
                  >
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="rounded bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600 ring-1 ring-slate-200">
                        Page {page.pageNumber}
                      </span>
                      <ExternalLink
                        size={12}
                        className="text-slate-400 opacity-0 transition-opacity group-hover:opacity-100"
                      />
                    </div>

                    <div className="flex flex-1 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white p-1.5">
                      <img
                        src={page.url}
                        alt={`Converted PDF page ${page.pageNumber}`}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>

                    <div className="mt-2 space-y-1.5">
                      <p className="text-center text-[10px] text-slate-500">
                        {formatSize(page.blob.size)}
                      </p>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          downloadImage(page);
                        }}
                        className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-700 px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-teal-600"
                      >
                        <Download size={12} />
                        Download JPG
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Privacy Footer */}
          <div className="mt-4 flex shrink-0 items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <ShieldCheck size={14} className="text-teal-600" />
            Your PDF is processed locally in your browser.
          </div>
        </div>

        {/* RIGHT BOX: Locked Height Settings & Actions */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div>
            <h1 className="border-b border-slate-100 pb-3 text-lg font-bold text-slate-800">
              PDF to JPG
            </h1>

            {pages.length === 0 ? (
              <div className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="jpg-quality"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    JPG Quality
                  </label>
                  <select
                    id="jpg-quality"
                    value={quality}
                    onChange={(event) => setQuality(Number(event.target.value))}
                    disabled={isLoading}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-700 outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-50"
                  >
                    <option value={0.65}>Low - Smaller size</option>
                    <option value={0.85}>Medium - Balanced</option>
                    <option value={0.95}>High - Better quality</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="jpg-resolution"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Image Resolution
                  </label>
                  <select
                    id="jpg-resolution"
                    value={scale}
                    onChange={(event) => setScale(Number(event.target.value))}
                    disabled={isLoading}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-700 outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-50"
                  >
                    <option value={1}>Standard</option>
                    <option value={1.5}>High</option>
                    <option value={2}>Very High</option>
                  </select>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Total images</span>
                  <span className="font-bold text-slate-800">
                    {pages.length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Quality</span>
                  <span className="font-bold text-slate-800">
                    {Math.round(quality * 100)}%
                  </span>
                </div>
              </div>
            )}

            {zipProgress > 0 && (
              <p className="mt-3 text-xs text-slate-500">
                Creating ZIP: {zipProgress}%
              </p>
            )}

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-600"
              >
                {error}
              </p>
            )}

            {message && !error && (
              <p
                role="status"
                className="mt-4 rounded-xl border border-teal-200 bg-teal-50 p-2.5 text-xs text-teal-700"
              >
                {message}
              </p>
            )}
          </div>

          <div className="mt-6 space-y-2">
            {pages.length === 0 ? (
              <button
                type="button"
                onClick={convertPDF}
                disabled={!file || isLoading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
              >
                {isLoading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Converting...
                  </>
                ) : (
                  <>
                    <ImageIcon size={16} />
                    Convert PDF to JPG
                  </>
                )}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={downloadAllImages}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700"
                >
                  {pages.length === 1 ? (
                    <Download size={17} />
                  ) : (
                    <Archive size={17} />
                  )}

                  {pages.length === 1
                    ? "Download JPG"
                    : "Download All ZIP"}
                </button>

                <button
                  type="button"
                  onClick={removeFile}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:text-teal-600"
                >
                  Convert Another PDF
                </button>
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
