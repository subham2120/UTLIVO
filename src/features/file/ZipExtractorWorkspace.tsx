"use client";

import { useEffect, useRef, useState } from "react";
import type JSZipType from "jszip";
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Download,
  File,
  FileArchive,
  FileImage,
  FileText,
  FolderOpen,
  HardDrive,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Upload,
  Video,
} from "lucide-react";

const MAX_ARCHIVE_SIZE = 500 * 1024 * 1024;
const MAX_EXTRACTED_SIZE = 500 * 1024 * 1024;
const MAX_ENTRIES = 1000;

type ArchiveFile = {
  name: string;
  safeName: string;
  size: number | null;
  entry: JSZipType.JSZipObject;
};

function formatFileSize(bytes: number | null) {
  if (bytes === null || !Number.isFinite(bytes) || bytes < 0) {
    return "Unknown";
  }

  if (bytes === 0) return "0 Bytes";

  const units = ["Bytes", "KB", "MB", "GB"];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );

  return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
}

function getSafeDisplayPath(path: string) {
  return path
    .replace(/\\/g, "/")
    .split("/")
    .filter((part) => part && part !== "." && part !== "..")
    .join("/");
}

function getDownloadName(path: string) {
  const safePath = getSafeDisplayPath(path);

  return (
    safePath.replace(/\//g, "__").replace(/[<>:"|?*]/g, "_") ||
    "extracted-file"
  );
}

function getFileIcon(fileName: string) {
  const extension = fileName.split(".").pop()?.toLowerCase();

  if (
    ["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp"].includes(
      extension || ""
    )
  ) {
    return FileImage;
  }

  if (["mp4", "mov", "avi", "mkv", "webm"].includes(extension || "")) {
    return Video;
  }

  if (
    ["txt", "pdf", "doc", "docx", "csv", "json", "md"].includes(
      extension || ""
    )
  ) {
    return FileText;
  }

  return File;
}

function getDeclaredSize(entry: JSZipType.JSZipObject): number | null {
  const internal = entry as JSZipType.JSZipObject & {
    _data?: {
      uncompressedSize?: number;
    } | null;
  };

  const size = internal._data?.uncompressedSize;

  return typeof size === "number" && Number.isFinite(size) ? size : null;
}

export default function ZipExtractorWorkspace() {
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [archiveFiles, setArchiveFiles] = useState<ArchiveFile[]>([]);
  const [folderCount, setFolderCount] = useState(0);
  const [totalExtractedSize, setTotalExtractedSize] = useState<number | null>(
    null
  );

  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [downloadingName, setDownloadingName] = useState("");

  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [progress, setProgress] = useState(0);
  const [search, setSearch] = useState("");

  const totalFiles = archiveFiles.length;

  useEffect(() => {
    return () => {
      // No archive contents are stored in browser storage.
    };
  }, []);

  const handleFileChange = (selectedFile?: File) => {
    if (!selectedFile) return;

    setError("");
    setStatus("");
    setArchiveFiles([]);
    setFolderCount(0);
    setTotalExtractedSize(null);
    setProgress(0);
    setSearch("");

    const isZip =
      selectedFile.type === "application/zip" ||
      selectedFile.type === "application/x-zip-compressed" ||
      /\.zip$/i.test(selectedFile.name);

    if (!isZip) {
      setError("Please select a valid ZIP archive.");
      return;
    }

    if (selectedFile.size > MAX_ARCHIVE_SIZE) {
      setError("ZIP archive must be smaller than 500 MB.");
      return;
    }

    if (selectedFile.size === 0) {
      setError("The selected ZIP archive is empty.");
      return;
    }

    setFile(selectedFile);
  };

  const handleInspectArchive = async () => {
    if (!file) {
      setError("Please upload a ZIP archive first.");
      return;
    }

    setIsLoading(true);
    setError("");
    setStatus("Reading archive contents...");
    setArchiveFiles([]);
    setFolderCount(0);
    setTotalExtractedSize(null);
    setProgress(0);

    try {
      const JSZip = (await import("jszip")).default;
      const zip = await JSZip.loadAsync(file, {
        checkCRC32: false,
        createFolders: false,
      });

      const entries = Object.values(zip.files);

      if (entries.length > MAX_ENTRIES) {
        throw new Error(
          `This archive contains more than ${MAX_ENTRIES} entries.`
        );
      }

      const folders = entries.filter((entry) => entry.dir);
      const files = entries.filter((entry) => !entry.dir);

      if (files.length === 0) {
        throw new Error("No files were found in this ZIP archive.");
      }

      let declaredTotal = 0;
      let hasUnknownSize = false;

      const archiveItems: ArchiveFile[] = [];

      for (const entry of files) {
        const safeName = getSafeDisplayPath(entry.name);
        if (!safeName) continue;

        const size = getDeclaredSize(entry);

        if (size === null) {
          hasUnknownSize = true;
        } else {
          declaredTotal += size;
        }

        archiveItems.push({
          name: entry.name,
          safeName,
          size,
          entry,
        });
      }

      if (declaredTotal > MAX_EXTRACTED_SIZE) {
        throw new Error(
          "The estimated uncompressed archive size exceeds 500 MB. Extraction was stopped."
        );
      }

      if (archiveItems.length === 0) {
        throw new Error("No extractable files were found.");
      }

      setArchiveFiles(archiveItems);
      setFolderCount(folders.length);
      setTotalExtractedSize(hasUnknownSize ? null : declaredTotal);
      setProgress(100);
      setStatus("Archive contents loaded successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not read this ZIP archive."
      );
      setStatus("");
      setArchiveFiles([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadFile = async (item: ArchiveFile) => {
    if (downloadingName) return;

    setDownloadingName(item.name);
    setError("");
    setProgress(0);

    try {
      if (item.size !== null && item.size > MAX_EXTRACTED_SIZE) {
        throw new Error(
          "This individual file exceeds the 500 MB extraction limit."
        );
      }

      setStatus(`Extracting ${item.safeName}...`);

      const blob = await item.entry.async("blob", (metadata) => {
        setProgress(Math.min(99, Math.max(0, Math.round(metadata.percent))));
      });

      if (blob.size > MAX_EXTRACTED_SIZE) {
        throw new Error("Extracted file exceeds the 500 MB safety limit.");
      }

      const objectURL = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = objectURL;
      link.download = getDownloadName(item.safeName);

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        URL.revokeObjectURL(objectURL);
      }, 30000);

      setProgress(100);
      setStatus(`${item.safeName} extracted successfully.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not extract this file."
      );
      setStatus("");
    } finally {
      setDownloadingName("");
    }
  };

  const handleReset = () => {
    setFile(null);
    setArchiveFiles([]);
    setFolderCount(0);
    setTotalExtractedSize(null);
    setError("");
    setStatus("");
    setProgress(0);
    setSearch("");
    setDownloadingName("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    if (isLoading || downloadingName) return;

    const droppedFile = event.dataTransfer.files[0];
    if (droppedFile) {
      handleFileChange(droppedFile);
    }
  };

  const filteredFiles = archiveFiles.filter((item) =>
    item.safeName.toLowerCase().includes(search.toLowerCase())
  );

  const isBusy = isLoading || Boolean(downloadingName);

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
      {/* Mobile-first 2-box grid — zero inner scrolling */}
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT BOX: Upload, Extract & Searchable Archive Contents */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5 lg:col-span-8">
          {/* Header */}
          <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3 sm:mb-4">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                Upload & Extract ZIP
              </h2>
              <p className="text-[11px] text-slate-500 sm:text-xs">
                Explore ZIP archives and download individual files (max 500 MB)
              </p>
            </div>

            <button
              type="button"
              onClick={handleReset}
              disabled={isBusy}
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
                if (!isBusy) setIsDragging(true);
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
                <FileArchive size={23} />
              </div>

              <h3 className="text-sm font-bold text-slate-800">
                Upload your ZIP file
              </h3>

              <p className="mt-1 text-[11px] text-slate-500">
                Drag and drop a ZIP archive or choose it from your device.
              </p>

              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={isBusy}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-slate-700 active:scale-95 disabled:opacity-50"
              >
                <Upload size={15} />
                Choose ZIP File
              </button>

              <p className="mt-3 text-[10px] text-slate-400">
                Maximum archive size: 500 MB
              </p>

              <input
                ref={inputRef}
                type="file"
                accept=".zip,application/zip,application/x-zip-compressed"
                className="hidden"
                onChange={(event) => handleFileChange(event.target.files?.[0])}
              />
            </div>

            {/* Selected File & Extract Button */}
            {file && (
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
                      <FileArchive size={20} />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-800">
                        {file.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {formatFileSize(file.size)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    disabled={isBusy}
                    className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    Change ZIP
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleInspectArchive}
                  disabled={isBusy}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
                >
                  {isLoading ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Reading Archive...
                    </>
                  ) : (
                    <>
                      <FolderOpen size={17} />
                      Extract ZIP
                    </>
                  )}
                </button>
              </div>
            )}

            {isLoading && (
              <div className="flex items-center gap-2.5 rounded-xl bg-teal-50 px-3.5 py-2.5 text-xs font-semibold text-teal-700">
                <Loader2 size={15} className="animate-spin" />
                {status}
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700"
              >
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span className="break-words">{error}</span>
              </div>
            )}

            {/* Extraction Progress */}
            {downloadingName && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-700">
                    Extracting file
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
                  {downloadingName}
                </p>
              </div>
            )}

            {/* Archive Contents List (natural height, no inner scroll) */}
            {archiveFiles.length > 0 && (
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50/40">
                <div className="border-b border-slate-200/70 bg-slate-50 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-bold text-slate-800">
                        Archive contents ({totalFiles})
                      </h3>
                      <p className="text-[10px] text-slate-500">
                        {totalFiles} files · {folderCount} folders
                      </p>
                    </div>

                    <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold text-teal-700">
                      <CheckCircle2 size={12} />
                      Loaded
                    </span>
                  </div>

                  <input
                    type="search"
                    placeholder="Search files in archive..."
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    className="mt-2.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-50"
                  />
                </div>

                <div className="divide-y divide-slate-100">
                  {filteredFiles.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500">
                      No files match your search.
                    </div>
                  ) : (
                    filteredFiles.map((item) => {
                      const Icon = getFileIcon(item.safeName);

                      return (
                        <div
                          key={item.name}
                          className="flex items-center gap-2.5 px-3.5 py-2.5"
                        >
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
                            <Icon size={16} />
                          </div>

                          <div className="min-w-0 flex-1">
                            <p
                              className="truncate text-xs font-semibold text-slate-800"
                              title={item.safeName}
                            >
                              {item.safeName}
                            </p>
                            <p className="text-[10px] text-slate-500">
                              {formatFileSize(item.size)}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleDownloadFile(item)}
                            disabled={isBusy}
                            aria-label={`Download ${item.safeName}`}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 disabled:opacity-50"
                          >
                            {downloadingName === item.name ? (
                              <Loader2 size={13} className="animate-spin" />
                            ) : (
                              <Download size={13} />
                            )}
                            <span className="hidden sm:inline">Download</span>
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="border-t border-slate-100 bg-slate-50 px-3.5 py-2.5">
                  <p className="text-[10px] text-slate-500">
                    Folder paths are preserved in download filenames using
                    underscores.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Privacy Footer */}
          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-center text-[11px] text-slate-500 lg:mt-auto">
            <ShieldCheck size={14} className="shrink-0 text-teal-600" />
            <span>
              Extracted locally in your browser. Files are not uploaded.
            </span>
          </div>
        </section>

        {/* RIGHT BOX: Archive Overview, Safety & Status */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:col-span-4">
          <div className="space-y-3.5">
            {/* Title */}
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <Archive size={17} className="text-teal-600" />
                ZIP Extractor
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Archive information & safety details
              </p>
            </div>

            {/* Archive Info */}
            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Archive name</span>
                <span className="max-w-[160px] truncate font-bold text-slate-800">
                  {file?.name || "Not selected"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Compressed size</span>
                <span className="font-bold text-slate-800">
                  {file ? formatFileSize(file.size) : "—"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Files found</span>
                <span className="font-bold text-slate-800">
                  {archiveFiles.length || "—"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Folders found</span>
                <span className="font-bold text-slate-800">
                  {archiveFiles.length ? folderCount : "—"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2">
                <span className="text-slate-500">Est. extracted size</span>
                <span className="font-bold text-slate-800">
                  {archiveFiles.length
                    ? formatFileSize(totalExtractedSize)
                    : "—"}
                </span>
              </div>
            </div>

            {/* Safety Notice */}
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5">
              <div className="flex items-center gap-1.5 text-amber-800">
                <AlertCircle size={15} />
                <h3 className="text-xs font-bold">Archive safety</h3>
              </div>

              <p className="mt-1.5 text-[11px] leading-relaxed text-amber-800">
                Only open archives from trusted sources. Password-protected
                ZIPs are not supported, and archives over 500 MB extracted size
                are rejected.
              </p>
            </div>

            {status && !isLoading && !downloadingName && (
              <div className="flex items-start gap-2 rounded-xl bg-teal-50 p-3 text-xs font-medium text-teal-800">
                <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
                <p>{status}</p>
              </div>
            )}
          </div>

          {/* Processing Info Footer */}
          <p className="mt-4 flex items-center justify-center gap-1 pt-2 text-center text-[10px] leading-relaxed text-slate-400">
            <HardDrive size={11} className="shrink-0" />
            Extracted in browser memory using JSZip via temporary Blob URLs.
          </p>
        </aside>
      </div>
    </div>
  );
}
