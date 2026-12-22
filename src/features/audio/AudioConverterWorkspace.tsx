"use client";

import { useEffect, useRef, useState } from "react";
import type { FFmpeg } from "@ffmpeg/ffmpeg";
import {
  AudioLines,
  Upload,
  Download,
  Copy,
  RotateCcw,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Music2,
  Loader2,
} from "lucide-react";

type AudioFormat = "mp3" | "wav" | "ogg" | "flac" | "m4a";

const formats: {
  value: AudioFormat;
  label: string;
  description: string;
  extension: string;
  mime: string;
}[] = [
  {
    value: "mp3",
    label: "MP3",
    description: "Compressed audio, widely supported.",
    extension: "mp3",
    mime: "audio/mpeg",
  },
  {
    value: "wav",
    label: "WAV",
    description: "Uncompressed PCM audio.",
    extension: "wav",
    mime: "audio/wav",
  },
  {
    value: "ogg",
    label: "OGG",
    description: "Compressed audio using Vorbis.",
    extension: "ogg",
    mime: "audio/ogg",
  },
  {
    value: "flac",
    label: "FLAC",
    description: "Lossless audio compression.",
    extension: "flac",
    mime: "audio/flac",
  },
  {
    value: "m4a",
    label: "M4A",
    description: "AAC audio in an M4A container.",
    extension: "m4a",
    mime: "audio/mp4",
  },
];

const CORE_BASE_URL =
  "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd";

const MAX_FILE_SIZE = 100 * 1024 * 1024;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "Unknown";

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);

  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

function getSafeFileName(name: string): string {
  const baseName = name.replace(/\.[^/.]+$/, "");

  return (
    baseName
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "converted-audio"
  );
}

function getCodecArguments(format: AudioFormat, bitrate: string): string[] {
  switch (format) {
    case "mp3":
      return ["-c:a", "libmp3lame", "-b:a", bitrate];
    case "wav":
      return ["-c:a", "pcm_s16le"];
    case "ogg":
      return ["-c:a", "libvorbis", "-q:a", "5"];
    case "flac":
      return ["-c:a", "flac"];
    case "m4a":
      return ["-c:a", "aac", "-b:a", bitrate];
    default:
      return [];
  }
}

export default function AudioConverterWorkspace() {
  const ffmpegRef = useRef<FFmpeg | null>(null);
  const coreBlobUrlsRef = useRef<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [inputUrl, setInputUrl] = useState("");
  const [outputUrl, setOutputUrl] = useState("");
  const [outputName, setOutputName] = useState("");

  const [format, setFormat] = useState<AudioFormat>("mp3");
  const [bitrate, setBitrate] = useState("192k");

  const [duration, setDuration] = useState(0);
  const [engineReady, setEngineReady] = useState(false);
  const [isConverting, setIsConverting] = useState(false);

  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const selectedFormat = formats.find((item) => item.value === format)!;

  useEffect(() => {
    return () => {
      if (inputUrl) URL.revokeObjectURL(inputUrl);
    };
  }, [inputUrl]);

  useEffect(() => {
    return () => {
      if (outputUrl) URL.revokeObjectURL(outputUrl);
    };
  }, [outputUrl]);

  useEffect(() => {
    return () => {
      ffmpegRef.current?.terminate();
      coreBlobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const getFFmpeg = async (): Promise<FFmpeg> => {
    const [{ FFmpeg }, { toBlobURL }] = await Promise.all([
      import("@ffmpeg/ffmpeg"),
      import("@ffmpeg/util"),
    ]);

    if (!ffmpegRef.current) {
      const instance = new FFmpeg();

      instance.on("log", ({ message }) => {
        if (message.trim()) {
          setStatus(message.slice(0, 140));
        }
      });

      instance.on("progress", ({ progress: value }) => {
        if (Number.isFinite(value)) {
          setProgress(Math.min(99, Math.max(0, Math.round(value * 100))));
        }
      });

      ffmpegRef.current = instance;
    }

    const ffmpeg = ffmpegRef.current;

    if (!engineReady) {
      setStatus("Loading audio conversion engine...");

      const coreURL = await toBlobURL(
        `${CORE_BASE_URL}/ffmpeg-core.js`,
        "text/javascript"
      );

      const wasmURL = await toBlobURL(
        `${CORE_BASE_URL}/ffmpeg-core.wasm`,
        "application/wasm"
      );

      coreBlobUrlsRef.current = [coreURL, wasmURL];

      await ffmpeg.load({ coreURL, wasmURL });

      setEngineReady(true);
      setStatus("Audio conversion engine ready.");
    }

    return ffmpeg;
  };

  const handleFile = (selectedFile?: File) => {
    if (!selectedFile) return;

    setError("");
    setOutputUrl("");
    setOutputName("");
    setProgress(0);
    setStatus("");
    setDuration(0);

    if (
      !selectedFile.type.startsWith("audio/") &&
      !/\.(mp3|wav|ogg|oga|flac|m4a|aac|opus|wma|aiff|aif|amr|3gp)$/i.test(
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
      setError("Maximum input file size is 100 MB.");
      return;
    }

    setFile(selectedFile);
    setInputUrl(URL.createObjectURL(selectedFile));
  };

  const handleConvert = async () => {
    if (!file) {
      setError("Please upload an audio file first.");
      return;
    }

    setIsConverting(true);
    setError("");
    setOutputUrl("");
    setOutputName("");
    setProgress(0);
    setCopied(false);

    let inputName = "";
    let convertedName = "";

    try {
      const ffmpeg = await getFFmpeg();

      const originalExtension =
        file.name.split(".").pop()?.toLowerCase() || "bin";

      const safeExtension = /^[a-z0-9]{1,8}$/.test(originalExtension)
        ? originalExtension
        : "bin";

      const baseName = getSafeFileName(file.name);

      inputName = `input.${safeExtension}`;
      convertedName = `${baseName}-converted.${selectedFormat.extension}`;

      setStatus("Preparing audio file...");
      const inputData = new Uint8Array(await file.arrayBuffer());
      await ffmpeg.writeFile(inputName, inputData);

      const codecArguments = getCodecArguments(format, bitrate);

      setStatus("Converting audio...");
      await ffmpeg.exec([
        "-y",
        "-i",
        inputName,
        "-map",
        "0:a:0",
        "-vn",
        ...codecArguments,
        "-map_metadata",
        "0",
        convertedName,
      ]);

      setStatus("Preparing converted file...");
      const outputData = await ffmpeg.readFile(convertedName);

      if (typeof outputData === "string") {
        throw new Error("The converted audio output is invalid.");
      }

      const outputBuffer = new ArrayBuffer(outputData.byteLength);
      new Uint8Array(outputBuffer).set(outputData);

      const blob = new Blob([outputBuffer], {
        type: selectedFormat.mime,
      });

      if (blob.size === 0) {
        throw new Error("Conversion produced an empty audio file.");
      }

      const resultUrl = URL.createObjectURL(blob);

      setOutputUrl(resultUrl);
      setOutputName(convertedName);
      setProgress(100);
      setStatus("Conversion completed successfully.");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Audio conversion failed.";

      setError(
        message.includes("Aborted")
          ? "Conversion was interrupted. Please try again."
          : `Conversion failed: ${message}`
      );
      setStatus("Conversion failed.");
    } finally {
      const ffmpeg = ffmpegRef.current;

      if (ffmpeg) {
        if (inputName) {
          try {
            await ffmpeg.deleteFile(inputName);
          } catch {}
        }

        if (convertedName) {
          try {
            await ffmpeg.deleteFile(convertedName);
          } catch {}
        }
      }

      setIsConverting(false);
    }
  };

  const handleDownload = () => {
    if (!outputUrl || !outputName) return;

    const link = document.createElement("a");
    link.href = outputUrl;
    link.download = outputName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleCopyName = async () => {
    if (!outputName) return;

    try {
      await navigator.clipboard.writeText(outputName);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Unable to copy file name.");
    }
  };

  const handleReset = () => {
    setFile(null);
    setInputUrl("");
    setOutputUrl("");
    setOutputName("");
    setFormat("mp3");
    setBitrate("192k");
    setDuration(0);
    setProgress(0);
    setStatus("");
    setError("");
    setCopied(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
      {/* Mobile-first 2-box grid — zero inner scrolling */}
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT BOX: Upload & Conversion Settings */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5 lg:col-span-7">
          {/* Header */}
          <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3 sm:mb-4">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                Upload Audio & Settings
              </h2>
              <p className="text-[11px] text-slate-500 sm:text-xs">
                Convert audio locally in your browser (max 100 MB)
              </p>
            </div>

            <button
              type="button"
              onClick={handleReset}
              disabled={isConverting}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 active:scale-95 disabled:opacity-40"
            >
              <RotateCcw size={13} />
              Reset
            </button>
          </div>

          <div className="space-y-4">
            {/* Upload Dropzone */}
            <label
              className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition ${
                isConverting
                  ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-50"
                  : "border-slate-200 bg-slate-50/70 hover:border-teal-400 hover:bg-teal-50/60"
              }`}
            >
              <div className="rounded-xl bg-white p-2.5 text-teal-600 shadow-sm">
                <Upload size={22} />
              </div>

              <span className="mt-2.5 text-xs font-bold text-slate-700 sm:text-sm">
                Choose an audio file
              </span>

              <span className="mt-0.5 text-[11px] text-slate-500">
                MP3, WAV, OGG, FLAC, M4A, AAC & other formats
              </span>

              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*,.mp3,.wav,.ogg,.oga,.flac,.m4a,.aac,.opus,.wma,.aiff,.aif,.amr,.3gp"
                disabled={isConverting}
                className="hidden"
                onChange={(event) => {
                  handleFile(event.target.files?.[0]);
                  event.currentTarget.value = "";
                }}
              />
            </label>

            {/* Input File Preview */}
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
                      {formatFileSize(file.size)}
                      {duration > 0 && ` · ${formatDuration(duration)}`}
                    </p>
                  </div>

                  <CheckCircle2 size={17} className="shrink-0 text-teal-600" />
                </div>

                {inputUrl && (
                  <div className="mt-3 border-t border-slate-200/70 pt-3">
                    <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Original Audio Preview
                    </p>
                    <audio
                      controls
                      src={inputUrl}
                      onLoadedMetadata={(event) =>
                        setDuration(event.currentTarget.duration)
                      }
                      className="h-9 w-full"
                    >
                      Your browser does not support audio playback.
                    </audio>
                  </div>
                )}
              </div>
            )}

            {/* Output Format & Bitrate Side-by-Side */}
            <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="audio-format"
                  className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                >
                  Output Format
                </label>

                <select
                  id="audio-format"
                  value={format}
                  disabled={isConverting}
                  onChange={(event) => {
                    setFormat(event.target.value as AudioFormat);
                    setOutputUrl("");
                    setOutputName("");
                    setProgress(0);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 outline-none transition focus:border-teal-500 disabled:bg-slate-50"
                >
                  {formats.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label} — {item.description}
                    </option>
                  ))}
                </select>
              </div>

              {format === "mp3" || format === "m4a" ? (
                <div>
                  <label
                    htmlFor="audio-bitrate"
                    className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                  >
                    Audio Bitrate
                  </label>

                  <select
                    id="audio-bitrate"
                    value={bitrate}
                    disabled={isConverting}
                    onChange={(event) => setBitrate(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-teal-500 disabled:bg-slate-50"
                  >
                    <option value="128k">128 kbps — Smaller file</option>
                    <option value="192k">192 kbps — Balanced</option>
                    <option value="256k">256 kbps — Higher quality</option>
                    <option value="320k">320 kbps — Max bitrate</option>
                  </select>
                </div>
              ) : (
                <div className="flex flex-col justify-center rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Selected Output
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-slate-600">
                    {selectedFormat.description}
                  </p>
                </div>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700"
              >
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span className="break-words">{error}</span>
              </div>
            )}

            {/* Convert Button */}
            <button
              type="button"
              onClick={handleConvert}
              disabled={!file || isConverting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {isConverting ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Converting Audio...
                </>
              ) : (
                <>
                  <AudioLines size={17} />
                  Convert Audio
                </>
              )}
            </button>

            <p className="text-center text-[10px] text-slate-400">
              First conversion downloads the FFmpeg engine; later conversions
              reuse it while this page stays open.
            </p>
          </div>

          {/* Privacy Footer */}
          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-center text-[11px] text-slate-500 lg:mt-auto">
            <ShieldCheck size={14} className="shrink-0 text-teal-600" />
            <span>
              Processed locally in your browser. Your audio is not uploaded.
            </span>
          </div>
        </section>

        {/* RIGHT BOX: Conversion Result & Actions */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:col-span-5">
          <div className="space-y-3">
            {/* Title */}
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <AudioLines size={17} className="text-teal-600" />
                Audio Converter
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                MP3, WAV, OGG, FLAC & M4A conversion
              </p>
            </div>

            {/* Progress Bar */}
            {(isConverting || progress === 100) && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold text-slate-700">
                    {isConverting ? "Processing" : "Completed"}
                  </p>
                  <span className="text-xs font-bold tabular-nums text-teal-700">
                    {progress}%
                  </span>
                </div>

                <div
                  className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200/70"
                  role="progressbar"
                  aria-valuenow={progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="h-full rounded-full bg-teal-600 transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <p className="mt-1.5 break-words text-[10px] text-slate-500">
                  {status || "Preparing conversion..."}
                </p>
              </div>
            )}

            {/* Output Preview */}
            {outputUrl ? (
              <div className="flex flex-col justify-center rounded-xl border border-teal-200 bg-teal-50/60 p-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white text-teal-600 shadow-sm">
                  <CheckCircle2 size={26} />
                </div>

                <p className="mt-3 text-center text-sm font-bold text-slate-800">
                  Conversion Successful
                </p>

                <p className="mt-0.5 break-all text-center text-[11px] text-slate-500">
                  {outputName}
                </p>

                <audio controls src={outputUrl} className="mt-4 h-9 w-full">
                  Your browser does not support audio playback.
                </audio>
              </div>
            ) : (
              <div className="flex min-h-[210px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-5 text-center sm:min-h-[240px]">
                {isConverting ? (
                  <>
                    <Loader2 size={36} className="animate-spin text-teal-600" />
                    <p className="mt-3 text-xs font-semibold text-slate-700">
                      Processing your audio
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Keep this tab open until conversion completes.
                    </p>
                  </>
                ) : (
                  <>
                    <AudioLines size={44} className="text-slate-300" />
                    <p className="mt-2.5 text-xs font-semibold text-slate-600">
                      No converted audio yet
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Upload a file and tap Convert Audio.
                    </p>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="mt-4 space-y-2">
            {outputUrl && (
              <>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 active:scale-[0.99]"
                >
                  <Download size={16} />
                  Download Converted Audio
                </button>

                <button
                  type="button"
                  onClick={handleCopyName}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 active:scale-[0.99]"
                >
                  <Copy size={14} />
                  {copied ? "File Name Copied!" : "Copy File Name"}
                </button>
              </>
            )}

            {engineReady && (
              <div className="flex items-center justify-center gap-1.5 pt-1 text-[11px] font-medium text-teal-700">
                <CheckCircle2 size={13} />
                Processing engine loaded
              </div>
            )}

            <p className="text-center text-[10px] leading-relaxed text-slate-400">
              Large audio files may take extra browser memory and time.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
