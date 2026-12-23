"use client";

import { useEffect, useRef, useState } from "react";
import type { FFmpeg } from "@ffmpeg/ffmpeg";
import {
  Upload,
  Download,
  RotateCcw,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Music2,
  Loader2,
  Minimize2,
  TrendingDown,
} from "lucide-react";

type AudioFormat = "mp3" | "m4a" | "ogg";
type AudioBitrate = "64k" | "96k" | "128k" | "160k" | "192k";
type AudioChannels = "1" | "2";

const CORE_BASE_URL =
  "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd";

const MAX_FILE_SIZE = 100 * 1024 * 1024;

const formats: { value: AudioFormat; label: string; mime: string }[] = [
  { value: "mp3", label: "MP3", mime: "audio/mpeg" },
  { value: "m4a", label: "M4A (AAC)", mime: "audio/mp4" },
  { value: "ogg", label: "OGG (Vorbis)", mime: "audio/ogg" },
];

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
      .slice(0, 60) || "compressed-audio"
  );
}

function getCompressionMessage(
  originalSize: number,
  outputSize: number
): { percentage: number; message: string } {
  if (!originalSize || !outputSize) {
    return { percentage: 0, message: "Size comparison unavailable." };
  }

  const percentage = ((originalSize - outputSize) / originalSize) * 100;

  if (percentage > 0) {
    return {
      percentage,
      message: `${percentage.toFixed(1)}% smaller`,
    };
  }

  if (percentage < 0) {
    return {
      percentage,
      message: `${Math.abs(percentage).toFixed(1)}% larger`,
    };
  }

  return { percentage: 0, message: "Same file size" };
}

export default function AudioCompressorWorkspace() {
  const ffmpegRef = useRef<FFmpeg | null>(null);
  const coreBlobUrlsRef = useRef<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [inputUrl, setInputUrl] = useState("");
  const [outputUrl, setOutputUrl] = useState("");
  const [outputName, setOutputName] = useState("");
  const [outputSize, setOutputSize] = useState(0);

  const [duration, setDuration] = useState(0);

  const [format, setFormat] = useState<AudioFormat>("mp3");
  const [bitrate, setBitrate] = useState<AudioBitrate>("96k");
  const [sampleRate, setSampleRate] = useState("22050");
  const [channels, setChannels] = useState<AudioChannels>("2");

  const [engineReady, setEngineReady] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const [progress, setProgress] = useState(0);

  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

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

      instance.on("progress", ({ progress: value }) => {
        if (Number.isFinite(value)) {
          setProgress(Math.min(99, Math.max(0, Math.round(value * 100))));
        }
      });

      ffmpegRef.current = instance;
    }

    const ffmpeg = ffmpegRef.current;

    if (!engineReady) {
      setStatus("Loading audio compression engine...");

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
      setStatus("Compression engine ready.");
    }

    return ffmpeg;
  };

  const handleFile = (selectedFile?: File) => {
    if (!selectedFile) return;

    setError("");
    setOutputUrl("");
    setOutputName("");
    setOutputSize(0);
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
      setError("The selected audio file is empty.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("Maximum input file size is 100 MB.");
      return;
    }

    setFile(selectedFile);
    setInputUrl(URL.createObjectURL(selectedFile));
  };

  const selectedFormat = formats.find((item) => item.value === format)!;

  const handleCompress = async () => {
    if (!file) {
      setError("Please upload an audio file first.");
      return;
    }

    setIsCompressing(true);
    setError("");
    setOutputUrl("");
    setOutputName("");
    setOutputSize(0);
    setProgress(0);

    let inputName = "";
    let convertedName = "";

    try {
      const ffmpeg = await getFFmpeg();

      const originalExtension =
        file.name.split(".").pop()?.toLowerCase() || "bin";

      const safeExtension = /^[a-z0-9]{1,8}$/.test(originalExtension)
        ? originalExtension
        : "bin";

      inputName = `compress-input.${safeExtension}`;
      convertedName = `${getSafeFileName(file.name)}-compressed.${format}`;

      setStatus("Preparing audio file...");
      const inputData = new Uint8Array(await file.arrayBuffer());
      await ffmpeg.writeFile(inputName, inputData);

      const codecArguments =
        format === "mp3"
          ? ["-c:a", "libmp3lame", "-b:a", bitrate]
          : format === "m4a"
            ? ["-c:a", "aac", "-b:a", bitrate]
            : ["-c:a", "libvorbis", "-b:a", bitrate];

      setStatus("Compressing audio...");
      const exitCode = await ffmpeg.exec([
        "-y",
        "-i",
        inputName,
        "-map",
        "0:a:0",
        "-vn",
        ...codecArguments,
        "-ar",
        sampleRate,
        "-ac",
        channels,
        "-map_metadata",
        "0",
        convertedName,
      ]);

      if (exitCode !== 0) {
        throw new Error("FFmpeg could not complete audio compression.");
      }

      setStatus("Preparing compressed audio...");
      const outputData = await ffmpeg.readFile(convertedName);

      if (typeof outputData === "string") {
        throw new Error("Invalid audio output generated.");
      }

      const outputBuffer = new ArrayBuffer(outputData.byteLength);
      new Uint8Array(outputBuffer).set(outputData);

      const blob = new Blob([outputBuffer], {
        type: selectedFormat.mime,
      });

      if (blob.size === 0) {
        throw new Error("Compression produced an empty audio file.");
      }

      setOutputUrl(URL.createObjectURL(blob));
      setOutputName(convertedName);
      setOutputSize(blob.size);
      setProgress(100);
      setStatus("Audio compression completed successfully.");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Audio compression failed.";

      setError(
        message.includes("Aborted")
          ? "Compression was interrupted. Please try again."
          : `Compression failed: ${message}`
      );
      setStatus("Compression failed.");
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

      setIsCompressing(false);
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

  const handleReset = () => {
    setFile(null);
    setInputUrl("");
    setOutputUrl("");
    setOutputName("");
    setOutputSize(0);
    setDuration(0);
    setFormat("mp3");
    setBitrate("96k");
    setSampleRate("22050");
    setChannels("2");
    setProgress(0);
    setStatus("");
    setError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const comparison = file
    ? getCompressionMessage(file.size, outputSize)
    : null;

  const savedBytes = file && outputSize > 0 ? file.size - outputSize : 0;

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
      {/* Mobile-first 2-box grid — zero inner scrolling */}
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT BOX: Upload & Compression Settings */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5 lg:col-span-7">
          {/* Header */}
          <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3 sm:mb-4">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                Upload Audio & Settings
              </h2>
              <p className="text-[11px] text-slate-500 sm:text-xs">
                Reduce audio file size locally in your browser (max 100 MB)
              </p>
            </div>

            <button
              type="button"
              onClick={handleReset}
              disabled={isCompressing}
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
                isCompressing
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
                MP3, WAV, OGG, FLAC, M4A & other supported formats
              </span>

              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*,.mp3,.wav,.ogg,.oga,.flac,.m4a,.aac,.opus,.wma,.aiff,.aif,.amr,.3gp"
                disabled={isCompressing}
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

            {/* 2x2 Compression Settings Grid */}
            <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="compress-format"
                  className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                >
                  Output Format
                </label>
                <select
                  id="compress-format"
                  value={format}
                  disabled={isCompressing}
                  onChange={(event) => {
                    setFormat(event.target.value as AudioFormat);
                    setOutputUrl("");
                    setOutputName("");
                    setOutputSize(0);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-teal-500 disabled:bg-slate-50"
                >
                  {formats.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="compress-bitrate"
                  className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                >
                  Target Bitrate
                </label>
                <select
                  id="compress-bitrate"
                  value={bitrate}
                  disabled={isCompressing}
                  onChange={(event) =>
                    setBitrate(event.target.value as AudioBitrate)
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-teal-500 disabled:bg-slate-50"
                >
                  <option value="64k">64 kbps — Smallest</option>
                  <option value="96k">96 kbps — High compression</option>
                  <option value="128k">128 kbps — Balanced</option>
                  <option value="160k">160 kbps — Higher quality</option>
                  <option value="192k">192 kbps — Better quality</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="compress-sample-rate"
                  className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                >
                  Sample Rate
                </label>
                <select
                  id="compress-sample-rate"
                  value={sampleRate}
                  disabled={isCompressing}
                  onChange={(event) => setSampleRate(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-teal-500 disabled:bg-slate-50"
                >
                  <option value="22050">22.05 kHz — Smaller</option>
                  <option value="32000">32 kHz — Balanced</option>
                  <option value="44100">44.1 kHz — Standard</option>
                  <option value="48000">48 kHz — High quality</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="compress-channels"
                  className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                >
                  Audio Channels
                </label>
                <select
                  id="compress-channels"
                  value={channels}
                  disabled={isCompressing}
                  onChange={(event) =>
                    setChannels(event.target.value as AudioChannels)
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-teal-500 disabled:bg-slate-50"
                >
                  <option value="1">Mono — 1 Channel</option>
                  <option value="2">Stereo — 2 Channels</option>
                </select>
              </div>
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

            {/* Compress Button */}
            <button
              type="button"
              onClick={handleCompress}
              disabled={!file || isCompressing}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {isCompressing ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Compressing Audio...
                </>
              ) : (
                <>
                  <Minimize2 size={17} />
                  Compress Audio
                </>
              )}
            </button>
          </div>

          {/* Privacy Footer */}
          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-center text-[11px] text-slate-500 lg:mt-auto">
            <ShieldCheck size={14} className="shrink-0 text-teal-600" />
            <span>
              Compressed locally in your browser. Your audio is not uploaded.
            </span>
          </div>
        </section>

        {/* RIGHT BOX: Compression Result & Download */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:col-span-5">
          <div className="space-y-3">
            {/* Title */}
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <Minimize2 size={17} className="text-teal-600" />
                Audio Compressor
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Compare original vs compressed file size
              </p>
            </div>

            {/* Progress Bar */}
            {(isCompressing || outputUrl) && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold text-slate-700">
                    {isCompressing ? "Processing" : "Completed"}
                  </p>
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

            {/* Output Result Card */}
            {outputUrl && file ? (
              <div className="flex flex-col rounded-xl border border-teal-200 bg-teal-50/60 p-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white text-teal-600 shadow-sm">
                  <CheckCircle2 size={26} />
                </div>

                <p className="mt-2.5 text-center text-sm font-bold text-slate-800">
                  Compression Complete
                </p>

                <div className="mt-3 space-y-2 rounded-xl bg-white p-3 shadow-sm">
                  <div className="flex justify-between gap-2 text-xs">
                    <span className="text-slate-500">Original Size</span>
                    <span className="font-bold text-slate-800">
                      {formatFileSize(file.size)}
                    </span>
                  </div>

                  <div className="flex justify-between gap-2 text-xs">
                    <span className="text-slate-500">Compressed Size</span>
                    <span className="font-bold text-slate-800">
                      {formatFileSize(outputSize)}
                    </span>
                  </div>

                  <div className="border-t border-slate-100 pt-2">
                    <p
                      className={`text-lg font-extrabold ${
                        (comparison?.percentage ?? 0) >= 0
                          ? "text-teal-700"
                          : "text-amber-700"
                      }`}
                    >
                      {comparison?.message}
                    </p>

                    {savedBytes > 0 && (
                      <p className="text-[11px] font-medium text-teal-700">
                        Saved {formatFileSize(savedBytes)}
                      </p>
                    )}

                    {savedBytes < 0 && (
                      <p className="text-[11px] font-medium text-amber-700">
                        Larger by {formatFileSize(Math.abs(savedBytes))}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-3">
                  <p className="mb-1.5 truncate text-[11px] font-semibold text-slate-600">
                    {outputName}
                  </p>
                  <audio controls src={outputUrl} className="h-9 w-full">
                    Your browser does not support audio playback.
                  </audio>
                </div>
              </div>
            ) : (
              <div className="flex min-h-[210px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-5 text-center sm:min-h-[240px]">
                {isCompressing ? (
                  <>
                    <Loader2 size={36} className="animate-spin text-teal-600" />
                    <p className="mt-3 text-xs font-semibold text-slate-700">
                      Compressing your audio
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Keep this tab open until processing finishes.
                    </p>
                  </>
                ) : (
                  <>
                    <TrendingDown size={42} className="text-slate-300" />
                    <p className="mt-2.5 text-xs font-semibold text-slate-600">
                      No compressed audio yet
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Upload a file and tap Compress Audio.
                    </p>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Download Action */}
          <div className="mt-4 space-y-2">
            {outputUrl && (
              <button
                type="button"
                onClick={handleDownload}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 active:scale-[0.99]"
              >
                <Download size={16} />
                Download Compressed Audio
              </button>
            )}

            {engineReady && (
              <div className="flex items-center justify-center gap-1.5 pt-1 text-[11px] font-medium text-teal-700">
                <CheckCircle2 size={13} />
                Compression engine loaded
              </div>
            )}

            <p className="text-center text-[10px] leading-relaxed text-slate-400">
              Re-encoding an already compressed file can sometimes increase size.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
