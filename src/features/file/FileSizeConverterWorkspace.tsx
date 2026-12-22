"use client";

import { useRef, useState } from "react";
import type { DragEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  File,
  FileArchive,
  FileAudio,
  FileImage,
  FileText,
  FileVideo,
  Info,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react";

type Detection = {
  format: string;
  mime: string;
  description: string;
  extensions: string[];
  signature: string;
};

type CheckedFile = {
  id: string;
  file: File;
  extension: string;
  browserMime: string;
  detection: Detection | null;
  signatureHex: string;
  match: "match" | "mismatch" | "unknown";
  error?: string;
};

const MAX_FILES = 20;
const MAX_FILE_SIZE = 500 * 1024 * 1024;

function getExtension(name: string) {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
}

function formatFileSize(bytes: number) {
  if (!Number.isFinite(bytes) || bytes < 0) return "Unknown";
  if (bytes === 0) return "0 Bytes";

  const units = ["Bytes", "KB", "MB", "GB"];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );

  return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
}

function toHex(bytes: Uint8Array) {
  if (bytes.length === 0) return "No data";

  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0").toUpperCase())
    .join(" ");
}

function startsWith(bytes: Uint8Array, signature: number[]) {
  return signature.every((byte, index) => bytes[index] === byte);
}

function asciiAt(bytes: Uint8Array, offset: number, length: number) {
  return new TextDecoder().decode(bytes.slice(offset, offset + length));
}

function detectFileType(bytes: Uint8Array): Detection | null {
  if (bytes.length === 0) return null;

  // Images
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return {
      format: "PNG",
      mime: "image/png",
      description: "Portable Network Graphics image",
      extensions: ["png"],
      signature: "89 50 4E 47",
    };
  }

  if (startsWith(bytes, [0xff, 0xd8, 0xff])) {
    return {
      format: "JPEG",
      mime: "image/jpeg",
      description: "JPEG image",
      extensions: ["jpg", "jpeg", "jpe"],
      signature: "FF D8 FF",
    };
  }

  if (
    asciiAt(bytes, 0, 6) === "GIF87a" ||
    asciiAt(bytes, 0, 6) === "GIF89a"
  ) {
    return {
      format: "GIF",
      mime: "image/gif",
      description: "Graphics Interchange Format image",
      extensions: ["gif"],
      signature: "GIF87a / GIF89a",
    };
  }

  if (asciiAt(bytes, 0, 4) === "RIFF" && asciiAt(bytes, 8, 4) === "WEBP") {
    return {
      format: "WebP",
      mime: "image/webp",
      description: "WebP image",
      extensions: ["webp"],
      signature: "RIFF....WEBP",
    };
  }

  if (asciiAt(bytes, 0, 2) === "BM") {
    return {
      format: "BMP",
      mime: "image/bmp",
      description: "Bitmap image",
      extensions: ["bmp", "dib"],
      signature: "42 4D",
    };
  }

  if (
    startsWith(bytes, [0x49, 0x49, 0x2a, 0x00]) ||
    startsWith(bytes, [0x4d, 0x4d, 0x00, 0x2a])
  ) {
    return {
      format: "TIFF",
      mime: "image/tiff",
      description: "Tagged Image File Format",
      extensions: ["tif", "tiff"],
      signature: "TIFF header",
    };
  }

  if (
    startsWith(bytes, [0x00, 0x00, 0x01, 0x00]) ||
    startsWith(bytes, [0x00, 0x00, 0x02, 0x00])
  ) {
    return {
      format: "ICO / CUR",
      mime: "image/x-icon",
      description: "Windows icon or cursor image",
      extensions: ["ico", "cur"],
      signature: "00 00 01 00 / 00 00 02 00",
    };
  }

  // Documents
  if (asciiAt(bytes, 0, 5) === "%PDF-") {
    return {
      format: "PDF",
      mime: "application/pdf",
      description: "Portable Document Format",
      extensions: ["pdf"],
      signature: "%PDF-",
    };
  }

  if (
    startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])
  ) {
    return {
      format: "OLE Compound Document",
      mime: "application/x-ole-storage",
      description:
        "Microsoft Compound Document container (legacy Office formats may use it)",
      extensions: ["doc", "xls", "ppt", "msg", "ole"],
      signature: "D0 CF 11 E0",
    };
  }

  if (
    startsWith(bytes, [0x50, 0x4b, 0x03, 0x04]) ||
    startsWith(bytes, [0x50, 0x4b, 0x05, 0x06]) ||
    startsWith(bytes, [0x50, 0x4b, 0x07, 0x08])
  ) {
    return {
      format: "ZIP",
      mime: "application/zip",
      description:
        "ZIP archive container; may also contain DOCX, XLSX or PPTX files",
      extensions: [
        "zip",
        "docx",
        "xlsx",
        "pptx",
        "odt",
        "ods",
        "odp",
        "epub",
        "jar",
        "apk",
        "cbz",
      ],
      signature: "50 4B 03 04 / ZIP header",
    };
  }

  if (
    asciiAt(bytes, 0, 4) === "Rar!" &&
    startsWith(bytes, [0x52, 0x61, 0x72, 0x21, 0x1a, 0x07])
  ) {
    const isRar5 = bytes[6] === 0x01;

    return {
      format: isRar5 ? "RAR 5" : "RAR",
      mime: "application/vnd.rar",
      description: "RAR compressed archive",
      extensions: ["rar"],
      signature: "52 61 72 21 1A 07",
    };
  }

  if (startsWith(bytes, [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c])) {
    return {
      format: "7-Zip",
      mime: "application/x-7z-compressed",
      description: "7-Zip archive",
      extensions: ["7z"],
      signature: "37 7A BC AF 27 1C",
    };
  }

  if (startsWith(bytes, [0x1f, 0x8b])) {
    return {
      format: "GZIP",
      mime: "application/gzip",
      description: "GZIP compressed data",
      extensions: ["gz", "tgz"],
      signature: "1F 8B",
    };
  }

  // Audio
  if (asciiAt(bytes, 0, 3) === "ID3") {
    return {
      format: "MP3",
      mime: "audio/mpeg",
      description: "MP3 audio with ID3 metadata",
      extensions: ["mp3"],
      signature: "49 44 33",
    };
  }

  if (
    bytes.length >= 2 &&
    bytes[0] === 0xff &&
    (bytes[1] & 0xe0) === 0xe0
  ) {
    return {
      format: "MP3 / MPEG Audio",
      mime: "audio/mpeg",
      description: "Possible MPEG audio frame header",
      extensions: ["mp3", "mp2", "mp1"],
      signature: "MPEG frame sync",
    };
  }

  if (asciiAt(bytes, 0, 4) === "RIFF" && asciiAt(bytes, 8, 4) === "WAVE") {
    return {
      format: "WAV",
      mime: "audio/wav",
      description: "Waveform Audio File Format",
      extensions: ["wav"],
      signature: "RIFF....WAVE",
    };
  }

  if (asciiAt(bytes, 0, 4) === "fLaC") {
    return {
      format: "FLAC",
      mime: "audio/flac",
      description: "Free Lossless Audio Codec",
      extensions: ["flac"],
      signature: "66 4C 61 43",
    };
  }

  if (asciiAt(bytes, 0, 4) === "OggS") {
    return {
      format: "OGG",
      mime: "audio/ogg",
      description:
        "Ogg media container (audio or video streams may be present)",
      extensions: ["ogg", "oga", "ogv", "opus"],
      signature: "4F 67 67 53",
    };
  }

  if (
    asciiAt(bytes, 0, 4) === "FORM" &&
    ["AIFF", "AIFC"].includes(asciiAt(bytes, 8, 4))
  ) {
    return {
      format: "AIFF",
      mime: "audio/aiff",
      description: "Audio Interchange File Format",
      extensions: ["aiff", "aif", "aifc"],
      signature: "FORM....AIFF",
    };
  }

  if (asciiAt(bytes, 0, 4) === "MThd") {
    return {
      format: "MIDI",
      mime: "audio/midi",
      description: "Musical Instrument Digital Interface file",
      extensions: ["mid", "midi"],
      signature: "4D 54 68 64",
    };
  }

  // Video and media containers
  if (asciiAt(bytes, 0, 4) === "RIFF" && asciiAt(bytes, 8, 3) === "AVI") {
    return {
      format: "AVI",
      mime: "video/x-msvideo",
      description: "Audio Video Interleave container",
      extensions: ["avi"],
      signature: "RIFF....AVI",
    };
  }

  if (asciiAt(bytes, 4, 4) === "ftyp") {
    const brand = asciiAt(bytes, 8, 4).trim();

    return {
      format: "MP4 / ISO Base Media",
      mime: "video/mp4",
      description: `ISO Base Media container (brand: ${brand || "unknown"})`,
      extensions: ["mp4", "m4v", "m4a", "mov", "3gp", "3g2", "heic", "heif"],
      signature: "....ftyp",
    };
  }

  if (startsWith(bytes, [0x1a, 0x45, 0xdf, 0xa3])) {
    const headerText = new TextDecoder("latin1").decode(bytes);
    const isWebM = headerText.toLowerCase().includes("webm");

    return {
      format: isWebM ? "WebM" : "Matroska / EBML",
      mime: isWebM ? "video/webm" : "video/x-matroska",
      description: "Extensible Binary Meta Language media container",
      extensions: isWebM ? ["webm"] : ["mkv", "mka", "mks", "webm"],
      signature: "1A 45 DF A3",
    };
  }

  // Executables and binary data
  if (startsWith(bytes, [0x4d, 0x5a])) {
    return {
      format: "Windows Executable",
      mime: "application/vnd.microsoft.portable-executable",
      description: "Windows PE/DOS executable header",
      extensions: ["exe", "dll", "sys", "scr", "com"],
      signature: "4D 5A",
    };
  }

  if (startsWith(bytes, [0x7f, 0x45, 0x4c, 0x46])) {
    return {
      format: "ELF",
      mime: "application/x-elf",
      description: "Executable and Linkable Format",
      extensions: ["elf", "so", "o", "bin"],
      signature: "7F 45 4C 46",
    };
  }

  if (asciiAt(bytes, 0, 16) === "SQLite format 3\u0000") {
    return {
      format: "SQLite",
      mime: "application/vnd.sqlite3",
      description: "SQLite database file",
      extensions: ["db", "sqlite", "sqlite3"],
      signature: "SQLite format 3",
    };
  }

  // Fonts
  if (asciiAt(bytes, 0, 4) === "wOFF") {
    return {
      format: "WOFF",
      mime: "font/woff",
      description: "Web Open Font Format",
      extensions: ["woff"],
      signature: "77 4F 46 46",
    };
  }

  if (asciiAt(bytes, 0, 4) === "wOF2") {
    return {
      format: "WOFF2",
      mime: "font/woff2",
      description: "Web Open Font Format 2",
      extensions: ["woff2"],
      signature: "77 4F 46 32",
    };
  }

  if (asciiAt(bytes, 0, 4) === "OTTO") {
    return {
      format: "OpenType Font",
      mime: "font/otf",
      description: "OpenType font file",
      extensions: ["otf"],
      signature: "4F 54 54 4F",
    };
  }

  if (
    startsWith(bytes, [0x00, 0x01, 0x00, 0x00]) ||
    asciiAt(bytes, 0, 4) === "true"
  ) {
    return {
      format: "TrueType Font",
      mime: "font/ttf",
      description: "TrueType font file",
      extensions: ["ttf"],
      signature: "TrueType header",
    };
  }

  if (asciiAt(bytes, 0, 4) === "ttcf") {
    return {
      format: "TrueType Collection",
      mime: "font/collection",
      description: "TrueType font collection",
      extensions: ["ttc"],
      signature: "74 74 63 66",
    };
  }

  // Text-based formats
  const text = new TextDecoder("utf-8", { fatal: false })
    .decode(bytes)
    .replace(/^\uFEFF/, "")
    .trimStart()
    .toLowerCase();

  if (
    text.startsWith("<!doctype html") ||
    text.startsWith("<html") ||
    text.startsWith("<head") ||
    text.startsWith("<body")
  ) {
    return {
      format: "HTML",
      mime: "text/html",
      description: "HyperText Markup Language document",
      extensions: ["html", "htm"],
      signature: "HTML text pattern",
    };
  }

  if (text.startsWith("<?xml") || text.startsWith("<svg")) {
    const isSvg = text.startsWith("<svg");

    return {
      format: isSvg ? "SVG" : "XML",
      mime: isSvg ? "image/svg+xml" : "application/xml",
      description: isSvg
        ? "Scalable Vector Graphics document"
        : "Extensible Markup Language document",
      extensions: isSvg ? ["svg"] : ["xml", "xsl", "xsd"],
      signature: isSvg ? "SVG text pattern" : "<?xml",
    };
  }

  if (text.startsWith("{") || text.startsWith("[")) {
    return {
      format: "Possible JSON",
      mime: "application/json",
      description:
        "Text begins with a JSON-like opening character; content not fully validated",
      extensions: ["json"],
      signature: "JSON-like text pattern",
    };
  }

  return null;
}

function getMatch(
  extension: string,
  detection: Detection | null
): CheckedFile["match"] {
  if (!detection || !extension) return "unknown";
  return detection.extensions.includes(extension) ? "match" : "mismatch";
}

async function inspectFile(file: File, index: number): Promise<CheckedFile> {
  const extension = getExtension(file.name);

  try {
    const buffer = await file.slice(0, 128).arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const detection = detectFileType(bytes);

    return {
      id: `${file.name}-${file.size}-${file.lastModified}-${index}`,
      file,
      extension,
      browserMime: file.type || "Not provided by browser",
      detection,
      signatureHex: toHex(bytes.slice(0, 32)),
      match: getMatch(extension, detection),
    };
  } catch {
    return {
      id: `${file.name}-${file.size}-${file.lastModified}-${index}`,
      file,
      extension,
      browserMime: file.type || "Not provided by browser",
      detection: null,
      signatureHex: "Unable to read",
      match: "unknown",
      error: "Unable to inspect this file.",
    };
  }
}

function getFileIcon(mime: string) {
  if (mime.startsWith("image/")) return FileImage;
  if (mime.startsWith("video/")) return FileVideo;
  if (mime.startsWith("audio/")) return FileAudio;
  if (
    mime.startsWith("text/") ||
    mime.includes("pdf") ||
    mime.includes("json") ||
    mime.includes("xml")
  ) {
    return FileText;
  }
  if (mime.includes("zip") || mime.includes("compressed")) {
    return FileArchive;
  }

  return File;
}

export default function FileTypeCheckerWorkspace() {
  const inputRef = useRef<HTMLInputElement>(null);

  const [results, setResults] = useState<CheckedFile[]>([]);
  const [isChecking, setIsChecking] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<
    "all" | "match" | "mismatch" | "unknown"
  >("all");

  const handleFiles = async (selectedFiles: FileList | File[]) => {
    const incoming = Array.from(selectedFiles);
    if (incoming.length === 0) return;

    setError("");

    const availableSlots = MAX_FILES - results.length;

    if (availableSlots <= 0) {
      setError(`You can inspect up to ${MAX_FILES} files at a time.`);
      return;
    }

    const accepted = incoming.slice(0, availableSlots);

    if (incoming.length > availableSlots) {
      setError(
        `Only ${availableSlots} more file(s) can be added. The limit is ${MAX_FILES}.`
      );
    }

    const oversized = accepted.filter((file) => file.size > MAX_FILE_SIZE);

    if (oversized.length > 0) {
      setError("Each file must be smaller than 500 MB.");
    }

    const validFiles = accepted.filter((file) => file.size <= MAX_FILE_SIZE);
    if (validFiles.length === 0) return;

    setIsChecking(true);

    try {
      const inspected: CheckedFile[] = [];

      for (let index = 0; index < validFiles.length; index++) {
        const result = await inspectFile(
          validFiles[index],
          results.length + index
        );
        inspected.push(result);
      }

      setResults((previous) => [...previous, ...inspected].slice(0, MAX_FILES));
    } finally {
      setIsChecking(false);

      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    if (!isChecking) {
      void handleFiles(event.dataTransfer.files);
    }
  };

  const removeFile = (id: string) => {
    setResults((previous) => previous.filter((item) => item.id !== id));
  };

  const reset = () => {
    setResults([]);
    setError("");
    setFilter("all");
    setCopiedId(null);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const filteredResults = results.filter((item) =>
    filter === "all" ? true : item.match === filter
  );

  const matchCount = results.filter((item) => item.match === "match").length;
  const mismatchCount = results.filter(
    (item) => item.match === "mismatch"
  ).length;
  const unknownCount = results.filter(
    (item) => item.match === "unknown"
  ).length;

  const copyReport = async (item: CheckedFile) => {
    const report = [
      `File: ${item.file.name}`,
      `Size: ${formatFileSize(item.file.size)}`,
      `Extension: ${item.extension || "None"}`,
      `Browser MIME: ${item.browserMime}`,
      `Detected Format: ${item.detection?.format || "Unknown"}`,
      `Detected MIME: ${item.detection?.mime || "Unknown"}`,
      `Result: ${item.match}`,
      `Signature: ${item.signatureHex}`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(report);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setError("Could not access clipboard. Please copy the details manually.");
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
      {/* Mobile-first 2-box grid — zero inner scrolling */}
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT BOX: Dropzone, Filters & Inspection Results */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5 lg:col-span-8">
          {/* Header */}
          <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3 sm:mb-4">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                Inspect File Signatures
              </h2>
              <p className="text-[11px] text-slate-500 sm:text-xs">
                Verify actual formats against extensions (up to 20 files, 500 MB
                each)
              </p>
            </div>

            <button
              type="button"
              onClick={reset}
              disabled={isChecking}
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
                if (!isChecking) setIsDragging(true);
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
                Drop your files here
              </h3>

              <p className="mt-1 text-[11px] text-slate-500">
                Inspect one or multiple files to identify their actual format.
              </p>

              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={isChecking}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-slate-700 active:scale-95 disabled:opacity-50"
              >
                <Upload size={15} />
                Choose Files
              </button>

              <p className="mt-3 text-[10px] text-slate-400">
                Up to 20 files · Maximum 500 MB per file
              </p>

              <input
                ref={inputRef}
                type="file"
                multiple
                className="hidden"
                onChange={(event) =>
                  void handleFiles(event.target.files || [])
                }
              />
            </div>

            {isChecking && (
              <div className="flex items-center gap-2.5 rounded-xl bg-teal-50 px-3.5 py-2.5 text-xs font-semibold text-teal-700">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
                Inspecting file signatures...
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

            {/* Results & Filters */}
            {results.length > 0 && (
              <div className="space-y-3 border-t border-slate-100 pt-4">
                {/* Summary Filter Cards */}
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setFilter("match")}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      filter === "match"
                        ? "border-teal-300 bg-teal-50"
                        : "border-slate-200 bg-slate-50/50 hover:bg-slate-50"
                    }`}
                  >
                    <CheckCircle2 size={15} className="mb-1 text-teal-600" />
                    <p className="text-[10px] text-slate-500">Match</p>
                    <p className="text-base font-extrabold text-slate-800">
                      {matchCount}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFilter("mismatch")}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      filter === "mismatch"
                        ? "border-rose-300 bg-rose-50"
                        : "border-slate-200 bg-slate-50/50 hover:bg-slate-50"
                    }`}
                  >
                    <XCircle size={15} className="mb-1 text-rose-600" />
                    <p className="text-[10px] text-slate-500">Mismatch</p>
                    <p className="text-base font-extrabold text-slate-800">
                      {mismatchCount}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFilter("unknown")}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      filter === "unknown"
                        ? "border-amber-300 bg-amber-50"
                        : "border-slate-200 bg-slate-50/50 hover:bg-slate-50"
                    }`}
                  >
                    <Info size={15} className="mb-1 text-amber-600" />
                    <p className="text-[10px] text-slate-500">Unknown</p>
                    <p className="text-base font-extrabold text-slate-800">
                      {unknownCount}
                    </p>
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-slate-800">
                    Inspection results ({filteredResults.length})
                  </h3>

                  {filter !== "all" && (
                    <button
                      type="button"
                      onClick={() => setFilter("all")}
                      className="text-[11px] font-semibold text-teal-700 hover:underline"
                    >
                      Show all files
                    </button>
                  )}
                </div>

                {filteredResults.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center text-xs text-slate-500">
                    No files in this result category.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredResults.map((item) => {
                      const Icon = getFileIcon(
                        item.detection?.mime || item.browserMime
                      );

                      return (
                        <div
                          key={item.id}
                          className="rounded-xl border border-slate-200 bg-slate-50/40 p-3.5"
                        >
                          <div className="flex items-start gap-2.5">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
                              <Icon size={18} />
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="break-all text-xs font-bold text-slate-800">
                                {item.file.name}
                              </p>
                              <p className="text-[10px] text-slate-500">
                                {formatFileSize(item.file.size)}
                              </p>
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  item.match === "match"
                                    ? "bg-teal-100 text-teal-800"
                                    : item.match === "mismatch"
                                      ? "bg-rose-100 text-rose-800"
                                      : "bg-amber-100 text-amber-800"
                                }`}
                              >
                                {item.match === "match"
                                  ? "Match"
                                  : item.match === "mismatch"
                                    ? "Mismatch"
                                    : "Unknown"}
                              </span>

                              <button
                                type="button"
                                onClick={() => removeFile(item.id)}
                                aria-label={`Remove ${item.file.name}`}
                                className="rounded-lg p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>

                          <div className="mt-3 grid grid-cols-2 gap-2">
                            <div className="rounded-lg border border-slate-200/70 bg-white p-2.5">
                              <p className="text-[10px] text-slate-400">
                                Extension
                              </p>
                              <p className="mt-0.5 break-words text-xs font-bold text-slate-800">
                                {item.extension
                                  ? `.${item.extension}`
                                  : "None"}
                              </p>
                            </div>

                            <div className="rounded-lg border border-slate-200/70 bg-white p-2.5">
                              <p className="text-[10px] text-slate-400">
                                Detected format
                              </p>
                              <p className="mt-0.5 break-words text-xs font-bold text-slate-800">
                                {item.detection?.format || "Unknown"}
                              </p>
                            </div>

                            <div className="rounded-lg border border-slate-200/70 bg-white p-2.5">
                              <p className="text-[10px] text-slate-400">
                                Detected MIME
                              </p>
                              <p className="mt-0.5 break-all text-[11px] font-bold text-slate-800">
                                {item.detection?.mime || "Not identified"}
                              </p>
                            </div>

                            <div className="rounded-lg border border-slate-200/70 bg-white p-2.5">
                              <p className="text-[10px] text-slate-400">
                                Browser MIME
                              </p>
                              <p className="mt-0.5 break-all text-[11px] font-bold text-slate-800">
                                {item.browserMime}
                              </p>
                            </div>
                          </div>

                          <div className="mt-2.5 rounded-lg border border-slate-200/70 bg-white p-2.5">
                            <p className="text-[10px] font-semibold text-slate-500">
                              File signature (first 32 bytes)
                            </p>
                            <p className="mt-1 break-all font-mono text-[10px] leading-4 text-slate-600">
                              {item.signatureHex}
                            </p>
                          </div>

                          <div className="mt-2.5 flex items-center justify-between gap-2">
                            <p className="text-[10px] text-slate-500">
                              {item.detection?.description ||
                                "Signature not recognized in local database."}
                            </p>

                            <button
                              type="button"
                              onClick={() => void copyReport(item)}
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-semibold text-teal-700 transition hover:border-teal-300 hover:bg-teal-50"
                            >
                              {copiedId === item.id ? (
                                <>
                                  <CheckCircle2 size={12} />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy size={12} />
                                  Copy report
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Privacy Footer */}
          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-center text-[11px] text-slate-500 lg:mt-auto">
            <ShieldCheck size={14} className="shrink-0 text-teal-600" />
            <span>
              Headers are inspected locally in your browser. Nothing is uploaded.
            </span>
          </div>
        </section>

        {/* RIGHT BOX: How It Works & Limitations */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:col-span-4">
          <div className="space-y-4">
            {/* Title */}
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <File size={17} className="text-teal-600" />
                File Type Checker
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Magic byte & signature verification
              </p>
            </div>

            {/* How It Works */}
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
              <div className="flex items-center gap-1.5">
                <Info size={15} className="text-teal-600" />
                <h2 className="text-xs font-bold text-slate-800">
                  How it works
                </h2>
              </div>

              <div className="space-y-3">
                {[
                  {
                    number: "01",
                    title: "Read file header",
                    description:
                      "Reads only the first 128 bytes of each selected file.",
                  },
                  {
                    number: "02",
                    title: "Identify signature",
                    description:
                      "Compares magic bytes against known format signatures.",
                  },
                  {
                    number: "03",
                    title: "Compare extension",
                    description:
                      "Checks whether the detected format matches the filename.",
                  },
                ].map((step) => (
                  <div key={step.number} className="flex gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-[10px] font-bold text-teal-700">
                      {step.number}
                    </span>
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        {step.title}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                        {step.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Limitations Notice */}
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5">
              <div className="flex items-center gap-1.5 text-amber-800">
                <AlertCircle size={15} />
                <h3 className="text-xs font-bold">Important limitation</h3>
              </div>

              <p className="mt-1.5 text-[11px] leading-relaxed text-amber-800">
                A file signature identifies a container or format, not whether
                the file is valid or safe. ZIP-based Office files may appear as
                ZIP containers, and unknown formats are not proof of a damaged
                file.
              </p>
            </div>
          </div>

          {/* Footer Note */}
          <p className="mt-4 pt-2 text-center text-[10px] leading-relaxed text-slate-400">
            Best-effort format check — not a malware scan or full file integrity
            validation.
          </p>
        </aside>
      </div>
    </div>
  );
}
