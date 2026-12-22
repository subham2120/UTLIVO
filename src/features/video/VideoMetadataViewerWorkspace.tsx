"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clipboard,
  Download,
  FileVideo,
  Film,
  HardDrive,
  Info,
  Layers3,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Upload,
  Video,
} from "lucide-react";

const MAX_FILE_SIZE = 1024 * 1024 * 1024;

type MediaTrack = Record<string, unknown> & {
  "@type"?: string;
};

type MediaResult = {
  media?: {
    track?: MediaTrack[];
    [key: string]: unknown;
  };
  [key: string]: unknown;
};

function formatFileSize(bytes: number) {
  if (!Number.isFinite(bytes) || bytes < 0) return "Unknown";

  const units = ["Bytes", "KB", "MB", "GB", "TB"];
  if (bytes === 0) return "0 Bytes";

  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );

  return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
}

function formatLabel(value: string) {
  return value
    .replace(/_/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === "") {
    return "Not available";
  }

  if (Array.isArray(value)) {
    return value.map((item) => String(item)).join(", ");
  }

  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  return String(value);
}

function getExtension(fileName: string) {
  return fileName.split(".").pop()?.toUpperCase() || "UNKNOWN";
}

function MetadataTrackCard({
  track,
  index,
}: {
  track: MediaTrack;
  index: number;
}) {
  const type =
    typeof track["@type"] === "string" ? track["@type"] : "Other";

  const entries = Object.entries(track).filter(
    ([key, value]) =>
      key !== "@type" &&
      value !== null &&
      value !== undefined &&
      value !== ""
  );

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50/40">
      <div className="flex items-center gap-2.5 border-b border-slate-200/70 bg-slate-50 px-3.5 py-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
          {type === "Video" ? (
            <Video size={16} />
          ) : type === "Audio" ? (
            <Film size={16} />
          ) : type === "General" ? (
            <Info size={16} />
          ) : (
            <Layers3 size={16} />
          )}
        </div>

        <div className="min-w-0">
          <h3 className="truncate text-xs font-bold text-slate-800">
            {type} Track {type === "General" ? "" : index + 1}
          </h3>
          <p className="text-[10px] text-slate-500">
            {entries.length} metadata properties
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-x-4 divide-y divide-slate-100 px-3.5 sm:grid-cols-2">
        {entries.slice(0, 28).map(([key, value]) => (
          <div
            key={key}
            className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-2"
          >
            <span className="break-words text-[10px] font-medium text-slate-400">
              {formatLabel(key)}
            </span>
            <span className="break-all text-[11px] font-bold text-slate-800 sm:text-right">
              {formatValue(value)}
            </span>
          </div>
        ))}
      </div>

      {entries.length > 28 && (
        <p className="border-t border-slate-100 px-3.5 py-2 text-[10px] text-slate-400">
          Showing the first 28 properties. Export JSON to view all properties.
        </p>
      )}
    </div>
  );
}

export default function VideoMetadataViewerWorkspace() {
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [tracks, setTracks] = useState<MediaTrack[]>([]);
  const [rawMetadata, setRawMetadata] = useState<MediaResult | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return () => {
      // No file contents or metadata are persisted by this workspace.
    };
  }, []);

  const handleFileChange = (selectedFile?: File) => {
    if (!selectedFile) return;

    setError("");
    setStatus("");
    setTracks([]);
    setRawMetadata(null);
    setCopied(false);

    const allowedExtension =
      /\.(mp4|mov|avi|mkv|webm|m4v|mpeg|mpg|wmv|flv|3gp|ts|mts|m2ts)$/i.test(
        selectedFile.name
      );

    if (!selectedFile.type.startsWith("video/") && !allowedExtension) {
      setError("Please select a supported video file.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("Please select a video smaller than 1 GB.");
      return;
    }

    if (selectedFile.size === 0) {
      setError("The selected file is empty.");
      return;
    }

    setFile(selectedFile);
  };

  const analyzeVideo = async () => {
    if (!file) {
      setError("Please upload a video first.");
      return;
    }

    setIsAnalyzing(true);
    setError("");
    setStatus("Loading MediaInfo engine...");
    setTracks([]);
    setRawMetadata(null);
    setCopied(false);

    let mediaInfo:
      | {
          analyzeData: (
            size: number,
            readChunk: (
              chunkSize: number,
              offset: number
            ) => Promise<Uint8Array>
          ) => Promise<unknown>;
          close: () => void;
        }
      | null = null;

    try {
      const mediaInfoFactory = (await import("mediainfo.js")).default;

      mediaInfo = await mediaInfoFactory({
        format: "object",
        locateFile: () =>
          `${window.location.origin}/mediainfo/MediaInfoModule.wasm`,
      });

      setStatus("Reading video metadata in chunks...");

      const result = (await mediaInfo.analyzeData(
        file.size,
        async (chunkSize: number, offset: number) => {
          const buffer = await file
            .slice(offset, offset + chunkSize)
            .arrayBuffer();

          return new Uint8Array(buffer);
        }
      )) as MediaResult;

      const extractedTracks = result.media?.track;

      if (!Array.isArray(extractedTracks) || extractedTracks.length === 0) {
        throw new Error(
          "No metadata tracks were found. This file may be unsupported or damaged."
        );
      }

      setRawMetadata(result);
      setTracks(extractedTracks);
      setStatus("Video metadata extracted successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not analyze this video. Please try another file."
      );
      setStatus("");
    } finally {
      try {
        mediaInfo?.close();
      } catch {
        // Release errors should not hide the analysis result.
      }

      setIsAnalyzing(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setTracks([]);
    setRawMetadata(null);
    setError("");
    setStatus("");
    setCopied(false);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const downloadJson = () => {
    if (!rawMetadata || !file) return;

    const json = JSON.stringify(rawMetadata, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `${file.name.replace(/\.[^.]+$/, "")}-metadata.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  const copyJson = async () => {
    if (!rawMetadata) return;

    try {
      await navigator.clipboard.writeText(
        JSON.stringify(rawMetadata, null, 2)
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Clipboard access is unavailable. Use Download JSON instead.");
    }
  };

  const generalTrack = tracks.find((track) => track["@type"] === "General");
  const videoTracks = tracks.filter((track) => track["@type"] === "Video");
  const audioTracks = tracks.filter((track) => track["@type"] === "Audio");
  const otherTracks = tracks.filter(
    (track) => !["General", "Video", "Audio"].includes(String(track["@type"] || ""))
  );

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
      {/* Mobile-first 2-box grid — zero inner scrolling */}
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT BOX: Upload, Analyze & Track Cards */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5 lg:col-span-8">
          {/* Header */}
          <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3 sm:mb-4">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                Inspect Video Metadata
              </h2>
              <p className="text-[11px] text-slate-500 sm:text-xs">
                Analyze codecs, resolution, bitrate & track details (max 1 GB)
              </p>
            </div>

            <button
              type="button"
              onClick={handleReset}
              disabled={isAnalyzing}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 active:scale-95 disabled:opacity-40"
            >
              <RotateCcw size={13} />
              Reset
            </button>
          </div>

          <div className="space-y-4">
            {/* Upload / File Card */}
            {!file ? (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="flex min-h-[200px] w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-5 py-7 text-center transition hover:border-teal-400 hover:bg-teal-50/60"
              >
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-white text-teal-600 shadow-sm">
                  <Upload size={24} />
                </div>

                <h3 className="text-sm font-bold text-slate-800">
                  Upload a video file
                </h3>

                <p className="mt-1 max-w-sm text-[11px] text-slate-500">
                  MP4, MOV, AVI, MKV, WebM or other supported video formats.
                </p>

                <span className="mt-4 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm">
                  Choose Video
                </span>

                <p className="mt-3 text-[10px] text-slate-400">
                  Maximum file size: 1 GB
                </p>
              </button>
            ) : (
              <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                    <FileVideo size={21} />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-800 sm:text-sm">
                      {file.name}
                    </p>
                    <div className="mt-0.5 flex flex-wrap gap-x-2.5 gap-y-0.5 text-[11px] text-slate-500">
                      <span>{formatFileSize(file.size)}</span>
                      <span>{getExtension(file.name)}</span>
                      <span>{file.type || "Unknown MIME"}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  disabled={isAnalyzing}
                  className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Change Video
                </button>
              </div>
            )}

            <input
              ref={inputRef}
              type="file"
              accept="video/*,.mkv,.avi,.mov,.webm,.wmv,.flv,.3gp,.ts,.mts,.m2ts"
              className="hidden"
              onChange={(event) => handleFileChange(event.target.files?.[0])}
            />

            {/* Extract Button */}
            <button
              type="button"
              onClick={analyzeVideo}
              disabled={!file || isAnalyzing}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Analyzing Video...
                </>
              ) : (
                <>
                  <Info size={17} />
                  Extract Metadata
                </>
              )}
            </button>

            {isAnalyzing && (
              <div className="flex items-center gap-2 rounded-xl bg-teal-50 px-3 py-2.5 text-xs font-semibold text-teal-700">
                <Loader2 size={15} className="animate-spin" />
                {status}
              </div>
            )}

            {!isAnalyzing && status && (
              <div className="flex items-center gap-2 rounded-xl bg-teal-50 px-3 py-2.5 text-xs font-semibold text-teal-700">
                <CheckCircle2 size={15} />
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

            {/* Track Cards */}
            {tracks.length > 0 && (
              <div className="space-y-3 border-t border-slate-100 pt-4">
                <h3 className="text-xs font-bold text-slate-800">
                  Extracted Tracks ({tracks.length})
                </h3>

                <div className="space-y-3">
                  {generalTrack && (
                    <MetadataTrackCard track={generalTrack} index={0} />
                  )}

                  {videoTracks.map((track, index) => (
                    <MetadataTrackCard
                      key={`video-${index}`}
                      track={track}
                      index={index}
                    />
                  ))}

                  {audioTracks.map((track, index) => (
                    <MetadataTrackCard
                      key={`audio-${index}`}
                      track={track}
                      index={index}
                    />
                  ))}

                  {otherTracks.map((track, index) => (
                    <MetadataTrackCard
                      key={`other-${index}`}
                      track={track}
                      index={index}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Privacy Footer */}
          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-center text-[11px] text-slate-500 lg:mt-auto">
            <ShieldCheck size={14} className="shrink-0 text-teal-600" />
            <span>
              MediaInfo reads chunks locally in your browser. Nothing is uploaded.
            </span>
          </div>
        </section>

        {/* RIGHT BOX: Summary Stats, JSON Preview & Export */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:col-span-4">
          <div className="space-y-3">
            {/* Title */}
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <Film size={17} className="text-teal-600" />
                Video Metadata Viewer
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Track summary & JSON export
              </p>
            </div>

            {tracks.length > 0 ? (
              <>
                {/* 2x2 Summary Stats */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                    <HardDrive size={15} className="mb-1.5 text-teal-600" />
                    <p className="text-[10px] text-slate-400">File Size</p>
                    <p className="mt-0.5 break-words text-xs font-extrabold text-slate-800">
                      {formatFileSize(file?.size || 0)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                    <Video size={15} className="mb-1.5 text-teal-600" />
                    <p className="text-[10px] text-slate-400">Video Tracks</p>
                    <p className="mt-0.5 text-xs font-extrabold text-slate-800">
                      {videoTracks.length}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                    <Film size={15} className="mb-1.5 text-teal-600" />
                    <p className="text-[10px] text-slate-400">Audio Tracks</p>
                    <p className="mt-0.5 text-xs font-extrabold text-slate-800">
                      {audioTracks.length}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                    <Layers3 size={15} className="mb-1.5 text-teal-600" />
                    <p className="text-[10px] text-slate-400">Total Tracks</p>
                    <p className="mt-0.5 text-xs font-extrabold text-slate-800">
                      {tracks.length}
                    </p>
                  </div>
                </div>

                {/* Collapsible Complete JSON */}
                {rawMetadata && (
                  <details className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50/40">
                    <summary className="cursor-pointer px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100">
                      View complete metadata JSON
                    </summary>
                    <pre className="max-h-64 overflow-auto border-t border-slate-200 bg-slate-950 p-3 text-[11px] leading-5 text-teal-200">
                      {JSON.stringify(rawMetadata, null, 2)}
                    </pre>
                  </details>
                )}
              </>
            ) : (
              <div className="flex min-h-[210px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-5 text-center sm:min-h-[240px]">
                <FileVideo size={42} className="text-slate-300" />
                <p className="mt-2.5 text-xs font-semibold text-slate-600">
                  Metadata summary appears here
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Upload a video and tap Extract Metadata.
                </p>
              </div>
            )}
          </div>

          {/* Export Actions */}
          <div className="mt-4 space-y-2">
            <button
              type="button"
              onClick={copyJson}
              disabled={!rawMetadata}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {copied ? <CheckCircle2 size={16} /> : <Clipboard size={15} />}
              {copied ? "JSON Copied!" : "Copy JSON"}
            </button>

            <button
              type="button"
              onClick={downloadJson}
              disabled={!rawMetadata}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download size={14} />
              Download JSON
            </button>

            <p className="pt-0.5 text-center text-[10px] leading-relaxed text-slate-400">
              Powered by MediaInfo WebAssembly. Processing time depends on file
              size and device.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
