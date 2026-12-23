"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";

import {
  UploadCloud,
  FileText,
  Trash2,
  Download,
  Loader2,
  ShieldCheck,
  RefreshCw,
  Plus,
  GripVertical,
  ExternalLink,
} from "lucide-react";

interface SelectedImage {
  id: string;
  file: File;
  previewUrl: string;
}

type PageSize = "a4" | "letter" | "original";
type Orientation = "portrait" | "landscape";

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function JPGtoPDFWorkspace() {
  const [images, setImages] = useState<SelectedImage[]>([]);
  const [pageSize, setPageSize] = useState<PageSize>("a4");
  const [orientation, setOrientation] = useState<Orientation>("portrait");

  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputSize, setOutputSize] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrlsRef = useRef<string[]>([]);
  const outputUrlRef = useRef<string | null>(null);

  const MAX_FILES = 30;
  const MAX_FILE_SIZE = 20 * 1024 * 1024;

  function clearOutput() {
    if (outputUrlRef.current) {
      URL.revokeObjectURL(outputUrlRef.current);
      outputUrlRef.current = null;
    }
    setOutputUrl(null);
    setOutputSize(0);
    setMessage("");
  }

  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      if (outputUrlRef.current) URL.revokeObjectURL(outputUrlRef.current);
    };
  }, []);

  function addFiles(selectedFiles: File[]) {
    if (selectedFiles.length === 0) return;

    clearOutput();
    setError("");

    const validImages: SelectedImage[] = [];
    const rejectedMessages: string[] = [];
    let remainingSlots = MAX_FILES - images.length;

    for (const file of selectedFiles) {
      const isJPG =
        file.type === "image/jpeg" || /\.(jpe?g)$/i.test(file.name);

      if (!isJPG) {
        rejectedMessages.push(`${file.name}: JPG files only.`);
        continue;
      }

      if (file.size > MAX_FILE_SIZE) {
        rejectedMessages.push(`${file.name}: Maximum 20 MB per image.`);
        continue;
      }

      if (remainingSlots <= 0) {
        rejectedMessages.push("Maximum 30 images allowed.");
        continue;
      }

      const previewUrl = URL.createObjectURL(file);
      previewUrlsRef.current.push(previewUrl);

      validImages.push({
        id: crypto.randomUUID(),
        file,
        previewUrl,
      });

      remainingSlots--;
    }

    if (validImages.length > 0) {
      setImages((previous) => [...previous, ...validImages]);
    }

    if (rejectedMessages.length > 0) {
      setError(rejectedMessages.join(" "));
    }

    setMessage("");
  }

  function handleImageSelection(event: ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.target.files ?? []);
    event.target.value = "";
    addFiles(selectedFiles);
  }

  function handleDropZone(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (dragIndex !== null || outputUrl) return;
    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      addFiles(Array.from(event.dataTransfer.files));
    }
  }

  function removeImage(id: string) {
    const selectedImage = images.find((image) => image.id === id);

    if (selectedImage) {
      URL.revokeObjectURL(selectedImage.previewUrl);
      previewUrlsRef.current = previewUrlsRef.current.filter(
        (url) => url !== selectedImage.previewUrl
      );
    }

    setImages((previous) => previous.filter((image) => image.id !== id));
    clearOutput();
    setError("");
  }

  function handleCardDragStart(
    e: DragEvent<HTMLDivElement>,
    index: number
  ) {
    setDragIndex(index);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(index));
  }

  function handleCardDragOver(
    e: DragEvent<HTMLDivElement>,
    index: number
  ) {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "move";
    if (overIndex !== index) {
      setOverIndex(index);
    }
  }

  function handleCardDrop(e: DragEvent<HTMLDivElement>, dropIndex: number) {
    e.preventDefault();
    e.stopPropagation();

    const fromIndex =
      dragIndex !== null
        ? dragIndex
        : Number(e.dataTransfer.getData("text/plain"));

    if (
      Number.isNaN(fromIndex) ||
      fromIndex < 0 ||
      fromIndex >= images.length ||
      fromIndex === dropIndex
    ) {
      setDragIndex(null);
      setOverIndex(null);
      return;
    }

    setImages((previous) => {
      const updated = [...previous];
      const [moved] = updated.splice(fromIndex, 1);
      updated.splice(dropIndex, 0, moved);
      return updated;
    });

    clearOutput();
    setDragIndex(null);
    setOverIndex(null);
  }

  function handleCardDragEnd() {
    setDragIndex(null);
    setOverIndex(null);
  }

  function resetWorkspace() {
    previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrlsRef.current = [];

    setImages([]);
    setError("");
    setProgress("");
    setMessage("");
    clearOutput();

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  async function generatePDF() {
    if (images.length === 0) {
      setError("Please upload at least one JPG image.");
      return;
    }

    setIsGenerating(true);
    setError("");
    clearOutput();

    try {
      const { PDFDocument } = await import("pdf-lib");
      const pdf = await PDFDocument.create();

      for (let index = 0; index < images.length; index++) {
        const selectedImage = images[index];
        setProgress(`Adding image ${index + 1} of ${images.length}...`);

        const imageBytes = await selectedImage.file.arrayBuffer();
        const embeddedImage = await pdf.embedJpg(imageBytes);

        let pageWidth: number;
        let pageHeight: number;

        if (pageSize === "original") {
          pageWidth = embeddedImage.width * 0.75;
          pageHeight = embeddedImage.height * 0.75;
        } else {
          const a4 = { width: 595.28, height: 841.89 };
          const letter = { width: 612, height: 792 };
          const dimensions = pageSize === "a4" ? a4 : letter;

          pageWidth = dimensions.width;
          pageHeight = dimensions.height;

          if (orientation === "landscape") {
            [pageWidth, pageHeight] = [pageHeight, pageWidth];
          }
        }

        const page = pdf.addPage([pageWidth, pageHeight]);
        const margin = pageSize === "original" ? 0 : 24;
        const availableWidth = pageWidth - margin * 2;
        const availableHeight = pageHeight - margin * 2;

        const scale = Math.min(
          availableWidth / embeddedImage.width,
          availableHeight / embeddedImage.height
        );

        const drawWidth = embeddedImage.width * scale;
        const drawHeight = embeddedImage.height * scale;

        page.drawImage(embeddedImage, {
          x: (pageWidth - drawWidth) / 2,
          y: (pageHeight - drawHeight) / 2,
          width: drawWidth,
          height: drawHeight,
        });
      }

      setProgress("Generating PDF...");
      const pdfBytes = await pdf.save();
      const blob = new Blob([new Uint8Array(pdfBytes)], {
        type: "application/pdf",
      });

      const url = URL.createObjectURL(blob);
      outputUrlRef.current = url;
      setOutputUrl(url);
      setOutputSize(blob.size);
      setMessage("PDF generated successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate PDF. Please check your JPG files."
      );
    } finally {
      setIsGenerating(false);
      setProgress("");
    }
  }

  function downloadPDF() {
    if (!outputUrl) return;
    const link = document.createElement("a");
    link.href = outputUrl;
    link.download = "utlivo-images-to-pdf.pdf";
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,image/jpeg"
        multiple
        onChange={handleImageSelection}
        className="hidden"
      />

      {/* Fixed height grid so page never stretches or scrolls */}
      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-11rem)] lg:grid-cols-12">
        {/* LEFT BOX: Upload Area / Scrollable Image Cards / Generated PDF Preview */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDropZone}
          className="flex min-h-[420px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-8 lg:h-full xl:col-span-9"
        >
          {/* Header */}
          <div className="mb-4 flex shrink-0 items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-800">
                {outputUrl
                  ? "PDF Ready"
                  : `Selected Images (${images.length})`}
              </h2>
              <p className="text-xs text-slate-500">
                {outputUrl
                  ? "Click the card to open your generated PDF"
                  : images.length === 0
                    ? "JPG/JPEG only · Maximum 30 images · 20 MB each"
                    : "Drag cards to reorder or click to preview"}
              </p>
            </div>

            {images.length > 0 && !outputUrl && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetWorkspace}
                  disabled={isGenerating}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                >
                  <Trash2 size={14} />
                  Clear
                </button>

                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  disabled={isGenerating || images.length >= MAX_FILES}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600 disabled:opacity-50"
                >
                  <Plus size={14} />
                  Add more
                </button>
              </div>
            )}
          </div>

          {/* Empty Upload State */}
          {images.length === 0 && !outputUrl && (
            <div
              onClick={() => inputRef.current?.click()}
              className="flex flex-1 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-8 text-center transition-colors hover:border-teal-400 hover:bg-teal-50/30"
            >
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                <UploadCloud size={26} />
              </div>

              <h3 className="text-sm font-bold text-slate-800">
                Click to upload or drag & drop JPG images
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Select multiple JPG/JPEG images to combine into one PDF
              </p>

              <button
                type="button"
                className="mt-5 rounded-xl bg-slate-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600"
              >
                Choose Images
              </button>
            </div>
          )}

          {/* Generating Spinner */}
          {isGenerating && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 size={24} className="animate-spin text-teal-600" />
              <p>{progress || "Creating PDF..."}</p>
            </div>
          )}

          {/* Centered Image Cards (Drag-Drop Reorder) OR Generated PDF Preview */}
          {!isGenerating && (images.length > 0 || outputUrl) && (
            <div
              className={`flex flex-1 flex-wrap justify-center gap-4 overflow-y-auto py-2 pr-1 ${
                outputUrl ? "items-center" : "items-start content-start"
              }`}
            >
              {outputUrl ? (
                <div
                  onClick={() =>
                    window.open(outputUrl, "_blank", "noopener,noreferrer")
                  }
                  title="Click to open PDF"
                  className="group flex h-64 w-52 cursor-pointer flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3 transition-all hover:border-teal-300 hover:bg-white hover:shadow-md"
                >
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="rounded bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-700 ring-1 ring-teal-200">
                      {images.length} {images.length === 1 ? "page" : "pages"}
                    </span>
                    <ExternalLink
                      size={13}
                      className="text-slate-400 opacity-0 transition-opacity group-hover:opacity-100"
                    />
                  </div>

                  <div className="relative flex flex-1 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white">
                    <iframe
                      src={`${outputUrl}#page=1&toolbar=0&navpanes=0&scrollbar=0&view=Fit`}
                      title="Generated PDF"
                      className="pointer-events-none h-full w-full border-0"
                    />
                    <div className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center bg-slate-50">
                      <FileText size={28} className="text-teal-600" />
                    </div>
                  </div>

                  <div className="mt-2 text-center">
                    <p className="truncate text-[11px] font-semibold text-slate-700 group-hover:text-teal-700">
                      utlivo-images-to-pdf.pdf
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {formatSize(outputSize)}
                    </p>
                  </div>
                </div>
              ) : (
                images.map((image, index) => {
                  const isDragging = dragIndex === index;
                  const isOver = overIndex === index && dragIndex !== index;

                  return (
                    <div
                      key={image.id}
                      draggable
                      onClick={() =>
                        window.open(
                          image.previewUrl,
                          "_blank",
                          "noopener,noreferrer"
                        )
                      }
                      onDragStart={(e) => handleCardDragStart(e, index)}
                      onDragOver={(e) => handleCardDragOver(e, index)}
                      onDragLeave={() => setOverIndex(null)}
                      onDrop={(e) => handleCardDrop(e, index)}
                      onDragEnd={handleCardDragEnd}
                      title="Drag to reorder or click to preview"
                      className={`group flex h-56 w-44 cursor-pointer select-none flex-col justify-between rounded-xl border p-2.5 transition-all active:cursor-grabbing ${
                        isDragging
                          ? "scale-[0.97] border-teal-400 bg-white opacity-60 shadow-md"
                          : isOver
                            ? "scale-[1.03] border-2 border-teal-500 bg-teal-50/40 shadow-md ring-2 ring-teal-100"
                            : "border-slate-200 bg-slate-50/70 hover:border-teal-300 hover:bg-white hover:shadow-sm"
                      }`}
                    >
                      <div className="mb-1.5 flex w-full items-center justify-between">
                        <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-600 ring-1 ring-slate-200">
                          #{index + 1}
                        </span>

                        <div className="flex items-center gap-0.5">
                          <GripVertical size={13} className="text-slate-400" />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeImage(image.id);
                            }}
                            title="Remove image"
                            className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-1 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white p-1.5">
                        <img
                          src={image.previewUrl}
                          alt={image.file.name}
                          className="pointer-events-none max-h-full max-w-full object-contain"
                        />
                      </div>

                      <div className="mt-2 w-full text-center">
                        <p
                          title={image.file.name}
                          className="truncate text-[11px] font-semibold text-slate-700 group-hover:text-teal-700"
                        >
                          {image.file.name}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {formatSize(image.file.size)}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Privacy Footer */}
          <div className="mt-4 flex shrink-0 items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <ShieldCheck size={14} className="text-teal-600" />
            Your images are processed locally in your browser.
          </div>
        </div>

        {/* RIGHT BOX: Locked Height Settings & Actions */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div>
            <h1 className="border-b border-slate-100 pb-3 text-lg font-bold text-slate-800">
              JPG to PDF
            </h1>

            {!outputUrl ? (
              <div className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="pdf-page-size"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    PDF Page Size
                  </label>
                  <select
                    id="pdf-page-size"
                    value={pageSize}
                    disabled={isGenerating}
                    onChange={(event) => {
                      setPageSize(event.target.value as PageSize);
                      clearOutput();
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-700 outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-50"
                  >
                    <option value="a4">A4</option>
                    <option value="letter">Letter</option>
                    <option value="original">Original Image Size</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="pdf-orientation"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Orientation
                  </label>
                  <select
                    id="pdf-orientation"
                    value={orientation}
                    disabled={isGenerating || pageSize === "original"}
                    onChange={(event) => {
                      setOrientation(event.target.value as Orientation);
                      clearOutput();
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-700 outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-50 disabled:cursor-not-allowed disabled:bg-slate-50"
                  >
                    <option value="portrait">Portrait</option>
                    <option value="landscape">Landscape</option>
                  </select>
                </div>

                <div className="space-y-2 rounded-xl bg-slate-50 p-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Total images</span>
                    <span className="font-bold text-slate-800">
                      {images.length}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Total size</span>
                    <span className="font-bold text-slate-800">
                      {formatSize(
                        images.reduce((acc, img) => acc + img.file.size, 0)
                      )}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Total pages</span>
                  <span className="font-bold text-slate-800">
                    {images.length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">PDF size</span>
                  <span className="font-bold text-teal-700">
                    {formatSize(outputSize)}
                  </span>
                </div>
              </div>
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
            {!outputUrl ? (
              <button
                type="button"
                onClick={generatePDF}
                disabled={images.length === 0 || isGenerating}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
              >
                {isGenerating ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Creating PDF...
                  </>
                ) : (
                  <>
                    <FileText size={16} />
                    Convert JPG to PDF
                  </>
                )}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={downloadPDF}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700"
                >
                  <Download size={16} />
                  Download PDF
                </button>

                <button
                  type="button"
                  onClick={resetWorkspace}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:text-teal-600"
                >
                  <RefreshCw size={14} />
                  Create Another PDF
                </button>
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
