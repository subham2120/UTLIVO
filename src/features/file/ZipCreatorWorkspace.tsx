"use client";

import { useEffect, useRef, useState } from "react";
import {
  Archive,
  CheckCircle2,
  Download,
  File,
  FileArchive,
  FileImage,
  FileText,
  HardDrive,
  Loader2,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  AlertCircle,
} from "lucide-react";

const MAX_TOTAL_SIZE = 500 * 1024 * 1024;

type CompressionLevel = "STORE" | "DEFLATE";

type SelectedFile = {
  id: string;
  file: File;
  path: string;
};

function formatFileSize(bytes: number) {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 Bytes";
  if (bytes === 0) return "0 Bytes";

  const units = ["Bytes", "KB", "MB", "GB"];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );

  return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
}

function getSafePath(path: string) {
  return path
    .replace(/\\/g, "/")
    .split("/")
    .filter(
      (part) => part && part !== "." && part !== ".." && !part.includes("\0")
    )
    .join("/");
}

function getUniquePath(path: string, usedPaths: Set<string>) {
  if (!usedPaths.has(path)) {
    usedPaths.add(path);
    return path;
  }

  const lastSlash = path.lastIndexOf("/");
  const directory = lastSlash >= 0 ? path.slice(0, lastSlash + 1) : "";
  const filename = lastSlash >= 0 ? path.slice(lastSlash + 1) : path;

  const dotIndex = filename.lastIndexOf(".");
  const hasExtension = dotIndex > 0;

  const baseName = hasExtension ? filename.slice(0, dotIndex) : filename;
  const extension = hasExtension ? filename.slice(dotIndex) : "";

  let counter = 2;
  let candidate = "";

  do {
    candidate = `${directory}${baseName} (${counter})${extension}`;
    counter++;
  } while (usedPaths.has(candidate));

  usedPaths.add(candidate);
  return candidate;
}

function getFileIcon(file: File) {
  const type = file.type;

  if (type.startsWith("image/")) return FileImage;
  if (type.startsWith("text/")) return FileText;
  return File;
}

export default function ZipCreatorWorkspace() {
  const inputRef = useRef<HTMLInputElement>(null);

  const [files, setFiles] = useState<SelectedFile[]>([]);
  const [zipName, setZipName] = useState("my-archive");
  const [compression, setCompression] = useState<CompressionLevel>("DEFLATE");
  const [compressionLevel, setCompressionLevel] = useState(6);

  const [isDragging, setIsDragging] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("");

  const [error, setError] = useState("");
  const [outputURL, setOutputURL] = useState("");
  const [outputSize, setOutputSize] = useState(0);

  useEffect(() => {
    return () => {
      if (outputURL) {
        URL.revokeObjectURL(outputURL);
      }
    };
  }, [outputURL]);

  const totalSize = files.reduce((total, item) => total + item.file.size, 0);

  const addFiles = (selectedFiles: FileList | File[]) => {
    const incoming = Array.from(selectedFiles);
    if (incoming.length === 0) return;

    setError("");
    setStatus("");
    setOutputURL("");
    setOutputSize(0);
    setProgress(0);

    setFiles((previous) => {
      const existingIds = new Set(previous.map((item) => item.id));

      const additions: SelectedFile[] = incoming
        .filter((file) => file.size > 0)
        .map((file, index) => {
          const relativePath =
            (file as File & { webkitRelativePath?: string })
              .webkitRelativePath || file.name;

          const path = getSafePath(relativePath);

          return {
            id: `${file.name}-${file.size}-${file.lastModified}-${index}-${Date.now()}`,
            file,
            path: path || file.name,
          };
        })
        .filter((item) => !existingIds.has(item.id));

      const combined = [...previous, ...additions];

      const combinedSize = combined.reduce(
        (total, item) => total + item.file.size,
        0
      );

      if (combinedSize > MAX_TOTAL_SIZE) {
        setError(
          "Combined file size cannot exceed 500 MB. Remove some files and try again."
        );
        return previous;
      }

      return combined;
    });

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const removeFile = (id: string) => {
    setFiles((previous) => previous.filter((item) => item.id !== id));
    setOutputURL("");
    setOutputSize(0);
    setProgress(0);
    setStatus("");
    setError("");
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    if (isCreating) return;

    if (event.dataTransfer.files.length > 0) {
      addFiles(event.dataTransfer.files);
    }
  };

  const handleCreateZip = async () => {
    if (files.length === 0) {
      setError("Please add at least one file.");
      return;
    }

    if (totalSize > MAX_TOTAL_SIZE) {
      setError("Combined file size cannot exceed 500 MB.");
      return;
    }

    const cleanedName = zipName.trim().replace(/\.zip$/i, "");

    if (!cleanedName) {
      setError("Please enter a valid ZIP filename.");
      return;
    }

    setError("");
    setStatus("Preparing your files...");
    setProgress(0);
    setOutputURL("");
    setOutputSize(0);
    setIsCreating(true);

    try {
      const JSZip = (await import("jszip")).default;
      const zip = new JSZip();
      const usedPaths = new Set<string>();

      for (let index = 0; index < files.length; index++) {
        const item = files[index];
        const safePath = getSafePath(item.path);

        if (!safePath) continue;

        const uniquePath = getUniquePath(safePath, usedPaths);

        zip.file(uniquePath, item.file, {
          binary: true,
          createFolders: true,
        });
      }

      if (usedPaths.size === 0) {
        throw new Error("No valid files were found to add to the ZIP.");
      }

      setStatus("Creating ZIP archive...");

      const blob = await zip.generateAsync(
        {
          type: "blob",
          compression,
          compressionOptions:
            compression === "DEFLATE" ? { level: compressionLevel } : undefined,
          streamFiles: true,
        },
        (metadata) => {
          setProgress(Math.min(100, Math.round(metadata.percent)));

          if (metadata.currentFile) {
            setStatus(`Adding: ${metadata.currentFile}`);
          }
        }
      );

      const url = URL.createObjectURL(blob);

      setOutputURL(url);
      setOutputSize(blob.size);
      setProgress(100);
      setStatus("ZIP archive created successfully!");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while creating the ZIP archive."
      );
      setStatus("");
    } finally {
      setIsCreating(false);
    }
  };

  const handleDownload = () => {
    if (!outputURL) return;

    const cleanedName = zipName.trim().replace(/\.zip$/i, "") || "my-archive";

    const link = document.createElement("a");
    link.href = outputURL;
    link.download = `${cleanedName}.zip`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleReset = () => {
    setFiles([]);
    setZipName("my-archive");
    setCompression("DEFLATE");
    setCompressionLevel(6);
    setProgress(0);
    setStatus("");
    setError("");
    setOutputURL("");
    setOutputSize(0);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
      {/* Mobile-first 2-box grid — zero inner scrolling */}
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT BOX: Dropzone & Selected Files List */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5 lg:col-span-8">
          {/* Header */}
          <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3 sm:mb-4">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                Select Files
              </h2>
              <p className="text-[11px] text-slate-500 sm:text-xs">
                Combine multiple files into one ZIP archive (max 500 MB)
              </p>
            </div>

            <button
              type="button"
              onClick={handleReset}
              disabled={isCreating}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 active:scale-95 disabled:opacity-40"
            >
              <RotateCcw size={13} />
              Reset
            </button>
          </div>

          <div className="space-y-4">
            {/* Dropzone */}
            <div
              onDragOver={(event) => {
                event.preventDefault();
                if (!isCreating) setIsDragging(true);
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                  setIsDragging(false);
                }
              }}
              onDrop={handleDrop}
              className={`rounded-xl border-2 border-dashed px-4 py-7 text-center transition ${
                isDragging
                  ? "border-teal-500 bg-teal-50"
                  : "border-slate-200 bg-slate-50/70 hover:border-teal-400 hover:bg-teal-50/40"
              }`}
            >
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-white text-teal-600 shadow-sm">
                <Upload size={23} />
              </div>

              <h3 className="text-sm font-bold text-slate-800">
                Drop files here
              </h3>

              <p className="mt-1 text-[11px] text-slate-500">
                Drag and drop files or choose them from your device.
              </p>

              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={isCreating}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-slate-700 active:scale-95 disabled:opacity-50"
              >
                <Plus size={16} />
                Add Files
              </button>

              <p className="mt-3 text-[10px] text-slate-400">
                Maximum combined size: 500 MB
              </p>

              <input
                ref={inputRef}
                type="file"
                multiple
                className="hidden"
                onChange={(event) => addFiles(event.target.files || [])}
              />
            </div>

            {/* Selected Files List (natural height, no inner scroll) */}
            {files.length > 0 && (
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50/40">
                <div className="flex items-center justify-between gap-2 border-b border-slate-200/70 bg-slate-50 px-3.5 py-2.5">
                  <div>
                    <h3 className="text-xs font-bold text-slate-800">
                      Selected files ({files.length})
                    </h3>
                    <p className="text-[10px] text-slate-500">
                      Total size: {formatFileSize(totalSize)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    disabled={isCreating}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    <Plus size={13} />
                    Add More
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {files.map((item) => {
                    const Icon = getFileIcon(item.file);

                    return (
                      <div
                        key={item.id}
                        className="flex items-center gap-2.5 px-3.5 py-2.5"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
                          <Icon size={16} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-slate-800">
                            {item.file.name}
                          </p>
                          <p className="truncate text-[10px] text-slate-500">
                            {item.path} · {formatFileSize(item.file.size)}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeFile(item.id)}
                          disabled={isCreating}
                          aria-label={`Remove ${item.file.name}`}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Progress Bar */}
            {isCreating && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-700">
                    Creating archive
                  </span>
                  <span className="text-xs font-bold tabular-nums text-teal-700">
                    {progress}%
                  </span>
                </div>

                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200/70">
                  <div
                    className="h-full rounded-full bg-teal-600 transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <p className="mt-1.5 break-words text-[10px] text-slate-500">
                  {status}
                </p>
              </div>
            )}
          </div>

          {/* Privacy Footer */}
          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-center text-[11px] text-slate-500 lg:mt-auto">
            <ShieldCheck size={14} className="shrink-0 text-teal-600" />
            <span>
              Created locally in your browser. Files are not uploaded.
            </span>
          </div>
        </section>

        {/* RIGHT BOX: Archive Settings, Create & Download */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:col-span-4">
          <div className="space-y-3.5">
            {/* Title */}
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <FileArchive size={17} className="text-teal-600" />
                ZIP Creator
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Configure archive & download ZIP
              </p>
            </div>

            {/* Filename */}
            <div>
              <label
                htmlFor="zip-name"
                className="mb-1.5 block text-[11px] font-semibold text-slate-700"
              >
                ZIP filename
              </label>

              <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 focus-within:border-teal-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-teal-50">
                <input
                  id="zip-name"
                  type="text"
                  value={zipName}
                  disabled={isCreating}
                  onChange={(event) => setZipName(event.target.value)}
                  placeholder="my-archive"
                  className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-xs font-semibold text-slate-800 outline-none disabled:opacity-60"
                />
                <span className="flex items-center bg-slate-100 px-3 text-xs font-semibold text-slate-500">
                  .zip
                </span>
              </div>
            </div>

            {/* Compression Method */}
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold text-slate-700">
                Compression method
              </label>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isCreating}
                  onClick={() => setCompression("DEFLATE")}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    compression === "DEFLATE"
                      ? "border-teal-300 bg-teal-50"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">
                      DEFLATE
                    </span>
                    {compression === "DEFLATE" && (
                      <CheckCircle2 size={15} className="text-teal-600" />
                    )}
                  </div>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    Smaller size
                  </p>
                </button>

                <button
                  type="button"
                  disabled={isCreating}
                  onClick={() => setCompression("STORE")}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    compression === "STORE"
                      ? "border-teal-300 bg-teal-50"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">
                      STORE
                    </span>
                    {compression === "STORE" && (
                      <CheckCircle2 size={15} className="text-teal-600" />
                    )}
                  </div>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    No compression
                  </p>
                </button>
              </div>
            </div>

            {/* Compression Level Slider */}
            {compression === "DEFLATE" && (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="compression-level"
                    className="text-[11px] font-semibold text-slate-700"
                  >
                    Compression level
                  </label>
                  <span className="text-xs font-bold text-teal-700">
                    {compressionLevel}
                  </span>
                </div>

                <input
                  id="compression-level"
                  type="range"
                  min={1}
                  max={9}
                  step={1}
                  value={compressionLevel}
                  disabled={isCreating}
                  onChange={(event) =>
                    setCompressionLevel(Number(event.target.value))
                  }
                  className="w-full accent-teal-600"
                />

                <div className="mt-0.5 flex justify-between text-[10px] text-slate-400">
                  <span>Faster</span>
                  <span>Smaller</span>
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700"
              >
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <span className="break-words">{error}</span>
              </div>
            )}

            {/* Output Ready Card */}
            {outputURL && (
              <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3.5">
                <div className="mb-2 flex items-center gap-1.5">
                  <CheckCircle2 size={16} className="text-teal-600" />
                  <h2 className="text-xs font-bold text-slate-800">
                    ZIP archive ready!
                  </h2>
                </div>

                <div className="flex items-center gap-2.5 rounded-lg bg-white p-2.5 shadow-sm">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
                    <Archive size={17} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-800">
                      {zipName.replace(/\.zip$/i, "") || "my-archive"}.zip
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {files.length} files · {formatFileSize(outputSize)}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="mt-4 space-y-2">
            <button
              type="button"
              onClick={handleCreateZip}
              disabled={files.length === 0 || isCreating}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {isCreating ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Creating ZIP...
                </>
              ) : (
                <>
                  <Archive size={16} />
                  Create ZIP Archive
                </>
              )}
            </button>

            {outputURL && (
              <button
                type="button"
                onClick={handleDownload}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs font-bold text-teal-700 transition hover:bg-teal-100 active:scale-[0.99]"
              >
                <Download size={15} />
                Download ZIP
              </button>
            )}

            <p className="flex items-center justify-center gap-1 pt-0.5 text-center text-[10px] text-slate-400">
              <HardDrive size={11} className="shrink-0" />
              Runs in browser memory; no password encryption.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
