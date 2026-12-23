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
  Scissors,
  Loader2,
  Music2,
} from "lucide-react";

type AudioFormat = "mp3" | "wav" | "ogg" | "flac" | "m4a";

const CORE_BASE_URL =
  "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd";

const MAX_FILE_SIZE = 100 * 1024 * 1024;

const formats: { value: AudioFormat; label: string }[] = [
  { value: "mp3", label: "MP3" },
  { value: "wav", label: "WAV" },
  { value: "ogg", label: "OGG" },
  { value: "flac", label: "FLAC" },
  { value: "m4a", label: "M4A" },
];

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";

  const minutes = Math.floor(seconds / 60);
  const remaining = Math.floor(seconds % 60);
  const tenths = Math.floor((seconds % 1) * 10);

  return `${minutes}:${String(remaining).padStart(2, "0")}.${tenths}`;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getSafeFileName(name: string): string {
  const baseName = name.replace(/\.[^/.]+$/, "");

  return (
    baseName
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "trimmed-audio"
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
  }
}

export default function AudioTrimmerWorkspace() {
  const ffmpegRef = useRef<FFmpeg | null>(null);
  const coreBlobUrlsRef = useRef<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [inputUrl, setInputUrl] = useState("");
  const [outputUrl, setOutputUrl] = useState("");
  const [outputName, setOutputName] = useState("");

  const [duration, setDuration] = useState(0);
  const [startTime, setStartTime] = useState("0");
  const [endTime, setEndTime] = useState("");

  const [format, setFormat] = useState<AudioFormat>("mp3");
  const [bitrate, setBitrate] = useState("192k");

  const [engineReady, setEngineReady] = useState(false);
  const [isTrimming, setIsTrimming] = useState(false);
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
      setStatus("Loading audio processing engine...");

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
      setStatus("Audio engine ready.");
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
    setStartTime("0");
    setEndTime("");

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
      setError("Maximum input audio file size is 100 MB.");
      return;
    }

    setFile(selectedFile);
    setInputUrl(URL.createObjectURL(selectedFile));
  };

  const handleMetadata = (audioDuration: number) => {
    if (!Number.isFinite(audioDuration) || audioDuration <= 0) {
      setError("Unable to read the audio duration. Try another audio file.");
      return;
    }

    setDuration(audioDuration);
    setStartTime("0");
    setEndTime(audioDuration.toFixed(2));
    setError("");
  };

  const numericStart = Number(startTime);
  const numericEnd = Number(endTime);

  const validRange =
    file !== null &&
    duration > 0 &&
    startTime.trim() !== "" &&
    endTime.trim() !== "" &&
    Number.isFinite(numericStart) &&
    Number.isFinite(numericEnd) &&
    numericStart >= 0 &&
    numericEnd <= duration &&
    numericStart < numericEnd;

  const trimmedDuration = validRange ? numericEnd - numericStart : 0;

  const handleTrim = async () => {
    if (!file || !validRange) {
      setError("Please select a valid start and end time.");
      return;
    }

    setIsTrimming(true);
    setError("");
    setOutputUrl("");
    setOutputName("");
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

      inputName = `trim-input.${safeExtension}`;
      convertedName = `${getSafeFileName(file.name)}-trimmed.${format}`;

      setStatus("Preparing audio file...");
      const inputData = new Uint8Array(await file.arrayBuffer());
      await ffmpeg.writeFile(inputName, inputData);

      const codecArguments = getCodecArguments(format, bitrate);

      setStatus("Trimming audio...");
      const exitCode = await ffmpeg.exec([
        "-y",
        "-i",
        inputName,
        "-ss",
        numericStart.toFixed(3),
        "-t",
        trimmedDuration.toFixed(3),
        "-map",
        "0:a:0",
        "-vn",
        ...codecArguments,
        "-map_metadata",
        "0",
        convertedName,
      ]);

      if (exitCode !== 0) {
        throw new Error("FFmpeg could not complete the trim operation.");
      }

      setStatus("Preparing your trimmed audio...");
      const outputData = await ffmpeg.readFile(convertedName);

      if (typeof outputData === "string") {
        throw new Error("Invalid audio output generated.");
      }

      const outputBuffer = new ArrayBuffer(outputData.byteLength);
      new Uint8Array(outputBuffer).set(outputData);

      const mimeTypes: Record<AudioFormat, string> = {
        mp3: "audio/mpeg",
        wav: "audio/wav",
        ogg: "audio/ogg",
        flac: "audio/flac",
        m4a: "audio/mp4",
      };

      const blob = new Blob([outputBuffer], { type: mimeTypes[format] });

      if (blob.size === 0) {
        throw new Error("The trimmed audio file is empty.");
      }

      setOutputUrl(URL.createObjectURL(blob));
      setOutputName(convertedName);
      setProgress(100);
      setStatus("Audio trimming completed successfully.");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to trim audio.";

      setError(
        message.includes("Aborted")
          ? "Trimming was interrupted. Please try again."
          : `Trimming failed: ${message}`
      );
      setStatus("Trimming failed.");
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

      setIsTrimming(false);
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
    setDuration(0);
    setStartTime("0");
    setEndTime("");
    setFormat("mp3");
    setBitrate("192k");
    setProgress(0);
    setStatus("");
    setError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
      {/* Mobile-first 2-box grid — zero inner scrolling */}
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT BOX: Upload, Timeline & Trim Controls */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5 lg:col-span-7">
          {/* Header */}
          <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3 sm:mb-4">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                Upload & Trim Audio
              </h2>
              <p className="text-[11px] text-slate-500 sm:text-xs">
                Cut unwanted sections locally in your browser (max 100 MB)
              </p>
            </div>

            <button
              type="button"
              onClick={handleReset}
              disabled={isTrimming}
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
                isTrimming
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
                MP3, WAV, OGG, FLAC, M4A & other formats
              </span>

              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*,.mp3,.wav,.ogg,.oga,.flac,.m4a,.aac,.opus,.wma,.aiff,.aif,.amr,.3gp"
                disabled={isTrimming}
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
                      {duration > 0 && ` · ${formatTime(duration)}`}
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
                        handleMetadata(event.currentTarget.duration)
                      }
                      onError={() =>
                        setError(
                          "Browser preview failed. Try a different audio file."
                        )
                      }
                      className="h-9 w-full"
                    >
                      Your browser does not support audio playback.
                    </audio>
                  </div>
                )}
              </div>
            )}

            {/* Trim Timeline & Inputs */}
            {file && (
              <div className="space-y-3 border-t border-slate-100 pt-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-slate-800">
                    Select Audio Section
                  </h3>
                  <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-700">
                    Selected: {validRange ? formatTime(trimmedDuration) : "--:--"}
                  </span>
                </div>

                {duration > 0 && (
                  <div className="rounded-xl bg-slate-50 p-3">
                    <div className="mb-2 flex items-center justify-between text-[10px] font-medium text-slate-500">
                      <span>Start: {formatTime(numericStart || 0)}</span>
                      <span>End: {formatTime(numericEnd || 0)}</span>
                    </div>

                    <div className="relative h-2.5 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="absolute h-full rounded-full bg-teal-500 transition-all"
                        style={{
                          left: `${(Math.max(0, Math.min(duration, Number(startTime) || 0)) / duration) * 100}%`,
                          width: `${Math.max(
                            0,
                            ((Math.min(duration, Number(endTime) || 0) -
                              Math.max(0, Number(startTime) || 0)) /
                              duration) *
                              100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="trim-start"
                      className="mb-1 block text-[11px] font-semibold text-slate-700"
                    >
                      Start Time (sec)
                    </label>
                    <input
                      id="trim-start"
                      type="number"
                      min="0"
                      max={duration || undefined}
                      step="0.1"
                      value={startTime}
                      disabled={duration <= 0 || isTrimming}
                      onChange={(event) => {
                        setStartTime(event.target.value);
                        setOutputUrl("");
                        setError("");
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm font-semibold text-slate-800 outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-50 disabled:bg-slate-50"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="trim-end"
                      className="mb-1 block text-[11px] font-semibold text-slate-700"
                    >
                      End Time (sec)
                    </label>
                    <input
                      id="trim-end"
                      type="number"
                      min="0"
                      max={duration || undefined}
                      step="0.1"
                      value={endTime}
                      disabled={duration <= 0 || isTrimming}
                      onChange={(event) => {
                        setEndTime(event.target.value);
                        setOutputUrl("");
                        setError("");
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm font-semibold text-slate-800 outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-50 disabled:bg-slate-50"
                    />
                  </div>
                </div>

                {!validRange && duration > 0 && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
                  >
                    <AlertCircle size={15} className="mt-0.5 shrink-0" />
                    <span>
                      Start must be ≥ 0, end ≤ {duration.toFixed(1)}s, and start
                      less than end.
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Output Format & Bitrate Side-by-Side */}
            <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="trim-format"
                  className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                >
                  Output Format
                </label>

                <select
                  id="trim-format"
                  value={format}
                  disabled={isTrimming}
                  onChange={(event) => {
                    setFormat(event.target.value as AudioFormat);
                    setOutputUrl("");
                    setOutputName("");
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

              {(format === "mp3" || format === "m4a") && (
                <div>
                  <label
                    htmlFor="trim-bitrate"
                    className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                  >
                    Audio Bitrate
                  </label>

                  <select
                    id="trim-bitrate"
                    value={bitrate}
                    disabled={isTrimming}
                    onChange={(event) => setBitrate(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-teal-500 disabled:bg-slate-50"
                  >
                    <option value="128k">128 kbps</option>
                    <option value="192k">192 kbps</option>
                    <option value="256k">256 kbps</option>
                    <option value="320k">320 kbps</option>
                  </select>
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

            <button
              type="button"
              onClick={handleTrim}
              disabled={!file || !validRange || isTrimming}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {isTrimming ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Trimming Audio...
                </>
              ) : (
                <>
                  <Scissors size={17} />
                  Trim Audio
                </>
              )}
            </button>
          </div>

          {/* Privacy Footer */}
          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-center text-[11px] text-slate-500 lg:mt-auto">
            <ShieldCheck size={14} className="shrink-0 text-teal-600" />
            <span>
              Trimmed locally in your browser. Your audio is not uploaded.
            </span>
          </div>
        </section>

        {/* RIGHT BOX: Trim Result & Download */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:col-span-5">
          <div className="space-y-3">
            {/* Title */}
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <Scissors size={17} className="text-teal-600" />
                Audio Trimmer
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Preview & download your trimmed section
              </p>
            </div>

            {/* Progress Bar */}
            {(isTrimming || progress === 100) && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-700">
                    {isTrimming ? "Processing" : "Completed"}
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

            {/* Output Preview */}
            {outputUrl ? (
              <div className="flex flex-col justify-center rounded-xl border border-teal-200 bg-teal-50/60 p-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white text-teal-600 shadow-sm">
                  <CheckCircle2 size={26} />
                </div>

                <p className="mt-3 text-center text-sm font-bold text-slate-800">
                  Audio Trimmed Successfully
                </p>

                <p className="mt-0.5 break-all text-center text-[11px] text-slate-500">
                  {outputName}
                </p>

                <div className="mt-3 rounded-xl bg-white px-3 py-2 text-center shadow-sm">
                  <p className="text-[10px] text-slate-400">
                    Selected Duration
                  </p>
                  <p className="text-base font-extrabold text-teal-700">
                    {formatTime(trimmedDuration)}
                  </p>
                </div>

                <audio controls src={outputUrl} className="mt-4 h-9 w-full">
                  Your browser does not support audio playback.
                </audio>
              </div>
            ) : (
              <div className="flex min-h-[210px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-5 text-center sm:min-h-[240px]">
                {isTrimming ? (
                  <>
                    <Loader2 size={36} className="animate-spin text-teal-600" />
                    <p className="mt-3 text-xs font-semibold text-slate-700">
                      Trimming your audio...
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Keep this tab open until processing completes.
                    </p>
                  </>
                ) : (
                  <>
                    <Scissors size={42} className="text-slate-300" />
                    <p className="mt-2.5 text-xs font-semibold text-slate-600">
                      No trimmed audio yet
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Choose a section and tap Trim Audio.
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
                Download Trimmed Audio
              </button>
            )}

            {engineReady && (
              <div className="flex items-center justify-center gap-1.5 pt-1 text-[11px] font-medium text-teal-700">
                <CheckCircle2 size={13} />
                Audio processing engine loaded
              </div>
            )}

            <p className="text-center text-[10px] leading-relaxed text-slate-400">
              Output is re-encoded; large files may take extra memory and time.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
