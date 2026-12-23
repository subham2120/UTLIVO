"use client";

import { useEffect, useRef, useState } from "react";
import {
  AudioLines,
  Upload,
  Music2,
  FileAudio,
  Radio,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Copy,
  Download,
  RotateCcw,
  Image as ImageIcon,
  Loader2,
  Tags,
} from "lucide-react";

const MAX_FILE_SIZE = 100 * 1024 * 1024;

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDuration(seconds?: number): string {
  if (!Number.isFinite(seconds) || seconds === undefined) {
    return "Not available";
  }

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remaining = Math.floor(seconds % 60);

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;
  }

  return `${minutes}:${String(remaining).padStart(2, "0")}`;
}

function formatBitrate(value?: number): string {
  if (!Number.isFinite(value) || value === undefined) {
    return "Not available";
  }

  return `${(value / 1000).toFixed(0)} kbps`;
}

function displayValue(value: unknown): string {
  if (value === undefined || value === null || value === "") {
    return "Not available";
  }

  if (Array.isArray(value)) {
    return value.length ? value.join(", ") : "Not available";
  }

  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  return String(value);
}

export default function AudioMetadataViewerWorkspace() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const requestIdRef = useRef(0);

  const [file, setFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState("");
  const [coverUrl, setCoverUrl] = useState("");

  const [metadata, setMetadata] = useState<
    Awaited<ReturnType<typeof import("music-metadata").parseBlob>> | null
  >(null);

  const [browserDuration, setBrowserDuration] = useState<number | undefined>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  useEffect(() => {
    return () => {
      if (coverUrl) URL.revokeObjectURL(coverUrl);
    };
  }, [coverUrl]);

  const handleFile = async (selectedFile?: File) => {
    if (!selectedFile) return;

    const requestId = ++requestIdRef.current;

    setError("");
    setMetadata(null);
    setFile(null);
    setBrowserDuration(undefined);
    setCopied(false);
    setCoverUrl("");
    setAudioUrl("");

    if (
      !selectedFile.type.startsWith("audio/") &&
      !/\.(mp3|wav|ogg|oga|flac|m4a|aac|opus|wma|aiff|aif|amr|3gp|webm)$/i.test(
        selectedFile.name
      )
    ) {
      setError("Please select a supported audio file.");
      return;
    }

    if (selectedFile.size === 0) {
      setError("The selected file is empty.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("Maximum file size is 100 MB.");
      return;
    }

    setFile(selectedFile);
    setAudioUrl(URL.createObjectURL(selectedFile));
    setLoading(true);

    try {
      const { parseBlob } = await import("music-metadata");
      const result = await parseBlob(selectedFile, {
        duration: true,
      });

      if (requestId !== requestIdRef.current) return;

      setMetadata(result);

      const picture = result.common.picture?.[0];

      if (picture) {
        const imageBuffer = new Uint8Array(picture.data.byteLength);
        imageBuffer.set(picture.data);

        const imageBlob = new Blob([imageBuffer.buffer], {
          type: picture.format,
        });

        setCoverUrl(URL.createObjectURL(imageBlob));
      }
    } catch (err) {
      if (requestId !== requestIdRef.current) return;

      setError(
        err instanceof Error
          ? `Unable to read metadata: ${err.message}`
          : "Unable to read this audio file's metadata."
      );
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  };

  const handleReset = () => {
    requestIdRef.current += 1;

    setFile(null);
    setAudioUrl("");
    setCoverUrl("");
    setMetadata(null);
    setBrowserDuration(undefined);
    setLoading(false);
    setError("");
    setCopied(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const common = metadata?.common;
  const format = metadata?.format;
  const duration = format?.duration ?? browserDuration;

  const commonRecord = common as Record<string, unknown> | undefined;
  const trackInfo = commonRecord?.track as
    | { no?: number | null; of?: number | null }
    | undefined;
  const diskInfo = commonRecord?.disk as
    | { no?: number | null; of?: number | null }
    | undefined;

  const tagFields = [
    { label: "Title", value: common?.title },
    { label: "Artist", value: common?.artist },
    { label: "Album Artist", value: common?.albumArtist },
    { label: "Album", value: common?.album },
    { label: "Year", value: common?.year },
    { label: "Release Date", value: common?.date },
    { label: "Genre", value: common?.genres },
    {
      label: "Track",
      value: trackInfo?.no
        ? `${trackInfo.no}${trackInfo.of ? ` of ${trackInfo.of}` : ""}`
        : undefined,
    },
    {
      label: "Disc",
      value: diskInfo?.no
        ? `${diskInfo.no}${diskInfo.of ? ` of ${diskInfo.of}` : ""}`
        : undefined,
    },
    { label: "Composer", value: common?.composers },
    { label: "Publisher", value: common?.labels },
    { label: "BPM", value: common?.bpm },
    {
      label: "Comment",
      value: common?.comments?.map((item) => item.text).filter(Boolean),
    },
  ];

  const technicalFields = [
    { label: "Container", value: format?.container },
    { label: "Codec", value: format?.codec },
    { label: "Codec Profile", value: format?.codecProfile },
    { label: "Duration", value: formatDuration(duration) },
    { label: "Bitrate", value: formatBitrate(format?.bitrate) },
    {
      label: "Sample Rate",
      value: format?.sampleRate
        ? `${format.sampleRate.toLocaleString("en-IN")} Hz`
        : undefined,
    },
    {
      label: "Channels",
      value: format?.numberOfChannels
        ? format.numberOfChannels === 1
          ? "Mono (1)"
          : format.numberOfChannels === 2
            ? "Stereo (2)"
            : String(format.numberOfChannels)
        : undefined,
    },
    {
      label: "Bit Depth",
      value: format?.bitsPerSample ? `${format.bitsPerSample}-bit` : undefined,
    },
    {
      label: "Compression",
      value:
        format?.lossless === true
          ? "Lossless"
          : format?.lossless === false
            ? "Lossy"
            : undefined,
    },
    { label: "Tag Types", value: format?.tagTypes },
  ];

  const metadataSummary = file
    ? {
        file: {
          name: file.name,
          size: file.size,
          type: file.type || "Unknown",
          lastModified: new Date(file.lastModified).toISOString(),
        },
        common: {
          title: common?.title,
          artist: common?.artist,
          albumArtist: common?.albumArtist,
          album: common?.album,
          year: common?.year,
          date: common?.date,
          genres: common?.genres,
          track: trackInfo,
          disk: diskInfo,
          composers: common?.composers,
          labels: common?.labels,
          bpm: common?.bpm,
          comments: common?.comments?.map((item) => item.text),
          hasEmbeddedArtwork: Boolean(common?.picture?.length),
        },
        format: {
          container: format?.container,
          codec: format?.codec,
          codecProfile: format?.codecProfile,
          duration,
          bitrate: format?.bitrate,
          sampleRate: format?.sampleRate,
          numberOfChannels: format?.numberOfChannels,
          bitsPerSample: format?.bitsPerSample,
          lossless: format?.lossless,
          tagTypes: format?.tagTypes,
        },
      }
    : null;

  const handleCopy = async () => {
    if (!metadataSummary) return;

    try {
      await navigator.clipboard.writeText(
        JSON.stringify(metadataSummary, null, 2)
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Unable to copy metadata. Please try again.");
    }
  };

  const handleDownloadJSON = () => {
    if (!metadataSummary) return;

    const blob = new Blob([JSON.stringify(metadataSummary, null, 2)], {
      type: "application/json;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "utlivo-audio-metadata.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
      {/* Mobile-first 2-box grid — zero inner scrolling */}
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT BOX: Upload, Technical Info & Metadata Tags */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5 lg:col-span-8">
          {/* Header */}
          <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3 sm:mb-4">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                Inspect Audio Metadata
              </h2>
              <p className="text-[11px] text-slate-500 sm:text-xs">
                Read tags, technical details & embedded cover art (max 100 MB)
              </p>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 active:scale-95"
            >
              <RotateCcw size={13} />
              Reset
            </button>
          </div>

          <div className="space-y-4">
            {/* Upload Dropzone */}
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center transition hover:border-teal-400 hover:bg-teal-50/60">
              <div className="rounded-xl bg-white p-2.5 text-teal-600 shadow-sm">
                <Upload size={22} />
              </div>

              <span className="mt-2.5 text-xs font-bold text-slate-700 sm:text-sm">
                Choose Audio File
              </span>

              <span className="mt-0.5 text-[11px] text-slate-500">
                MP3, WAV, FLAC, OGG, M4A & other supported formats
              </span>

              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*,.mp3,.wav,.ogg,.oga,.flac,.m4a,.aac,.opus,.wma,.aiff,.aif,.amr,.3gp,.webm"
                className="hidden"
                onChange={(event) => {
                  handleFile(event.target.files?.[0]);
                  event.currentTarget.value = "";
                }}
              />
            </label>

            {/* File Info & Preview */}
            {file && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
                <div className="flex items-start gap-2.5">
                  <div className="rounded-lg bg-teal-50 p-2 text-teal-700">
                    <Music2 size={18} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-slate-800">
                      {file.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {formatSize(file.size)} · {file.type || "Unknown MIME"}
                    </p>
                  </div>

                  <CheckCircle2 size={17} className="shrink-0 text-teal-600" />
                </div>

                {audioUrl && (
                  <div className="mt-3 border-t border-slate-200/70 pt-3">
                    <audio
                      controls
                      src={audioUrl}
                      onLoadedMetadata={(event) => {
                        const value = event.currentTarget.duration;
                        if (Number.isFinite(value)) setBrowserDuration(value);
                      }}
                      className="h-9 w-full"
                    >
                      Your browser does not support audio playback.
                    </audio>
                  </div>
                )}
              </div>
            )}

            {loading && (
              <div className="flex items-center justify-center gap-2 rounded-xl bg-teal-50 p-3.5 text-xs font-semibold text-teal-700">
                <Loader2 size={16} className="animate-spin" />
                Reading audio metadata...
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

            {/* Technical Info & Tags */}
            {metadata && file && (
              <>
                <div className="border-t border-slate-100 pt-4">
                  <div className="mb-2.5 flex items-center gap-1.5">
                    <Radio size={15} className="text-teal-600" />
                    <h3 className="text-xs font-bold text-slate-800">
                      Technical Information
                    </h3>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                    {technicalFields.map((field) => (
                      <div
                        key={field.label}
                        className="rounded-xl border border-slate-200 bg-slate-50/50 p-2.5"
                      >
                        <p className="text-[10px] font-medium text-slate-400">
                          {field.label}
                        </p>
                        <p className="mt-1 break-all text-xs font-bold text-slate-800">
                          {displayValue(field.value)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-4">
                  <div className="mb-2.5 flex items-center gap-1.5">
                    <Tags size={15} className="text-teal-600" />
                    <h3 className="text-xs font-bold text-slate-800">
                      Embedded Metadata Tags
                    </h3>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {tagFields.map((field) => (
                      <div
                        key={field.label}
                        className="rounded-xl border border-slate-200 bg-slate-50/50 p-2.5"
                      >
                        <p className="text-[10px] font-medium text-slate-400">
                          {field.label}
                        </p>
                        <p className="mt-1 break-words text-xs font-bold text-slate-800">
                          {displayValue(field.value)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {!file && !loading && (
              <div className="flex min-h-[160px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-5 text-center">
                <FileAudio size={38} className="text-slate-300" />
                <p className="mt-2.5 text-xs font-semibold text-slate-600">
                  No audio file selected
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Upload an audio file above to view its metadata.
                </p>
              </div>
            )}
          </div>

          {/* Privacy Footer */}
          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-center text-[11px] text-slate-500 lg:mt-auto">
            <ShieldCheck size={14} className="shrink-0 text-teal-600" />
            <span>
              Metadata is parsed locally in your browser. Nothing is uploaded.
            </span>
          </div>
        </section>

        {/* RIGHT BOX: Artwork, Quick Stats & Export */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:col-span-4">
          <div className="space-y-3">
            {/* Title */}
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <Tags size={17} className="text-teal-600" />
                Audio Metadata Viewer
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Cover artwork, summary & JSON export
              </p>
            </div>

            {metadata && file ? (
              <>
                {/* Cover Artwork Card */}
                <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-center">
                  {coverUrl ? (
                    <img
                      src={coverUrl}
                      alt="Embedded album artwork"
                      className="h-36 w-36 rounded-xl border border-slate-200 object-cover shadow-sm"
                    />
                  ) : (
                    <div className="flex h-36 w-36 items-center justify-center rounded-xl bg-slate-800 text-teal-300">
                      <ImageIcon size={44} />
                    </div>
                  )}

                  <p className="mt-3 line-clamp-1 text-xs font-bold text-slate-800">
                    {displayValue(common?.title) === "Not available"
                      ? file.name
                      : common?.title}
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                    {displayValue(common?.artist)}
                  </p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    {coverUrl
                      ? "Embedded cover artwork"
                      : "No embedded artwork"}
                  </p>
                </div>

                {/* Quick Stats Grid */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-2.5">
                    <p className="text-[10px] text-slate-400">Duration</p>
                    <p className="mt-0.5 text-xs font-bold text-slate-800">
                      {formatDuration(duration)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-2.5">
                    <p className="text-[10px] text-slate-400">File Size</p>
                    <p className="mt-0.5 text-xs font-bold text-slate-800">
                      {formatSize(file.size)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-2.5">
                    <p className="text-[10px] text-slate-400">Bitrate</p>
                    <p className="mt-0.5 text-xs font-bold text-slate-800">
                      {formatBitrate(format?.bitrate)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-2.5">
                    <p className="text-[10px] text-slate-400">Codec</p>
                    <p className="mt-0.5 truncate text-xs font-bold text-slate-800">
                      {displayValue(format?.codec)}
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex min-h-[210px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-5 text-center sm:min-h-[240px]">
                <AudioLines size={42} className="text-slate-300" />
                <p className="mt-2.5 text-xs font-semibold text-slate-600">
                  Metadata summary appears here
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Upload a file to inspect & export JSON.
                </p>
              </div>
            )}
          </div>

          {/* Export Actions */}
          <div className="mt-4 space-y-2">
            <button
              type="button"
              onClick={handleCopy}
              disabled={!metadataSummary}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {copied ? <CheckCircle2 size={16} /> : <Copy size={15} />}
              {copied ? "Metadata Copied!" : "Copy Metadata JSON"}
            </button>

            <button
              type="button"
              onClick={handleDownloadJSON}
              disabled={!metadataSummary}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download size={14} />
              Download JSON
            </button>

            <p className="pt-0.5 text-center text-[10px] leading-relaxed text-slate-400">
              Missing tags display as &ldquo;Not available&rdquo;.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
