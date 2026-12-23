"use client";

import { useEffect, useRef, useState } from "react";
import type { FFmpeg } from "@ffmpeg/ffmpeg";
import {
  Video,
  Upload,
  Download,
  RotateCcw,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  FileVideo,
  Loader2,
  Minimize2,
  TrendingDown,
  Settings2,
} from "lucide-react";

type Resolution = "original" | "720p" | "480p";
type Quality = "23" | "28" | "32" | "36";
type AudioBitrate = "96k" | "128k" | "160k";

const CORE_BASE_URL =
  "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd";

const MAX_FILE_SIZE = 100 * 1024 * 1024;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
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

function getSafeFileName(name: string): string {
  const baseName = name.replace(/\.[^/.]+$/, "");

  return (
    baseName
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "compressed-video"
  );
}

function getResolutionFilter(resolution: Resolution): string | null {
  switch (resolution) {
    case "720p":
      return "scale=1280:720:force_original_aspect_ratio=decrease:force_divisible_by=2";
    case "480p":
      return "scale=854:480:force_original_aspect_ratio=decrease:force_divisible_by=2";
    default:
      return null;
  }
}

function getCompressionMessage(
  originalSize: number,
  outputSize: number
): { percentage: number; message: string } {
  if (!originalSize || !outputSize) {
    return {
      percentage: 0,
      message: "Size comparison unavailable.",
    };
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

  return {
    percentage: 0,
    message: "Same file size",
  };
}

export default function VideoCompressorWorkspace() {
  const ffmpegRef = useRef<FFmpeg | null>(null);
  const coreBlobUrlsRef = useRef<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [inputUrl, setInputUrl] = useState("");
  const [outputUrl, setOutputUrl] = useState("");
  const [outputName, setOutputName] = useState("");
  const [outputSize, setOutputSize] = useState(0);

  const [duration, setDuration] = useState(0);
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);

  const [resolution, setResolution] = useState<Resolution>("720p");
  const [quality, setQuality] = useState<Quality>("28");
  const [audioBitrate, setAudioBitrate] = useState<AudioBitrate>("128k");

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

      instance.on("log", ({ message }) => {
        if (message.trim()) {
          setStatus(message.slice(-150));
        }
      });

      ffmpegRef.current = instance;
    }

    const ffmpeg = ffmpegRef.current;

    if (!engineReady) {
      setStatus("Loading video compression engine...");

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
      setStatus("Video compression engine ready.");
    }

    return ffmpeg;
  };

  const handleFile = (selectedFile?: File) => {
    if (!selectedFile) return;

    setError("");
    setOutputUrl("");
    setOutputName("");
    setOutputSize(0);
    setDuration(0);
    setWidth(0);
    setHeight(0);
    setProgress(0);
    setStatus("");

    const supportedExtension =
      /\.(mp4|m4v|mov|webm|avi|mkv|flv|wmv|mpeg|mpg|3gp|ogv)$/i.test(
        selectedFile.name
      );

    if (!selectedFile.type.startsWith("video/") && !supportedExtension) {
      setError("Please select a supported video file.");
      return;
    }

    if (selectedFile.size === 0) {
      setError("The selected video file is empty.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("Maximum input video size is 100 MB.");
      return;
    }

    setFile(selectedFile);
    setInputUrl(URL.createObjectURL(selectedFile));
  };

  const handleVideoMetadata = (
    event: React.SyntheticEvent<HTMLVideoElement>
  ) => {
    const video = event.currentTarget;

    if (Number.isFinite(video.duration)) {
      setDuration(video.duration);
    }

    setWidth(video.videoWidth);
    setHeight(video.videoHeight);
  };

  const handleCompress = async () => {
    if (!file) {
      setError("Please upload a video file first.");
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
      convertedName = `${getSafeFileName(file.name)}-compressed.mp4`;

      setStatus("Preparing video file...");
      const inputData = new Uint8Array(await file.arrayBuffer());
      await ffmpeg.writeFile(inputName, inputData);

      const resolutionFilter = getResolutionFilter(resolution);

      const command = [
        "-y",
        "-i",
        inputName,
        "-map",
        "0:v:0",
        "-map",
        "0:a:0?",
        "-sn",
        "-dn",
      ];

      if (resolutionFilter) {
        command.push("-vf", resolutionFilter);
      }

      command.push(
        "-c:v",
        "libx264",
        "-preset",
        "ultrafast",
        "-crf",
        quality,
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        "-b:a",
        audioBitrate,
        "-map_metadata",
        "0",
        "-movflags",
        "+faststart",
        convertedName
      );

      setStatus("Compressing video...");
      const exitCode = await ffmpeg.exec(command);

      if (exitCode !== 0) {
        throw new Error("FFmpeg could not complete video compression.");
      }

      setStatus("Preparing compressed video...");
      const outputData = await ffmpeg.readFile(convertedName);

      if (typeof outputData === "string") {
        throw new Error("Invalid compressed video output.");
      }

      const outputBuffer = new ArrayBuffer(outputData.byteLength);
      new Uint8Array(outputBuffer).set(outputData);

      const blob = new Blob([outputBuffer], { type: "video/mp4" });

      if (blob.size === 0) {
        throw new Error("Compression produced an empty video file.");
      }

      setOutputUrl(URL.createObjectURL(blob));
      setOutputName(convertedName);
      setOutputSize(blob.size);
      setProgress(100);
      setStatus("Video compression completed successfully.");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Video compression failed.";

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
    setWidth(0);
    setHeight(0);
    setResolution("720p");
    setQuality("28");
    setAudioBitrate("128k");
    setProgress(0);
    setStatus("");
    setError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const comparison =
    file && outputSize > 0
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
                Upload Video & Settings
              </h2>
              <p className="text-[11px] text-slate-500 sm:text-xs">
                Compress videos locally in your browser (max 100 MB)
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
                Choose a video file
              </span>

              <span className="mt-0.5 text-[11px] text-slate-500">
                MP4, MOV, WebM, AVI, MKV & other supported formats
              </span>

              <input
                ref={fileInputRef}
                type="file"
                accept="video/*,.mp4,.m4v,.mov,.webm,.avi,.mkv,.flv,.wmv,.mpeg,.mpg,.3gp,.ogv"
                disabled={isCompressing}
                className="hidden"
                onChange={(event) => {
                  handleFile(event.target.files?.[0]);
                  event.currentTarget.value = "";
                }}
              />
            </label>

            {/* Input Video Preview & Details */}
            {file && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
                <div className="flex items-start gap-2.5">
                  <div className="rounded-lg bg-teal-50 p-2 text-teal-700">
                    <FileVideo size={18} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-slate-800">
                      {file.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {formatFileSize(file.size)}
                    </p>
                  </div>

                  <CheckCircle2 size={17} className="shrink-0 text-teal-600" />
                </div>

                {inputUrl && (
                  <div className="mt-3 border-t border-slate-200/70 pt-3">
                    <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Original Video Preview
                    </p>
                    <video
                      controls
                      preload="metadata"
                      src={inputUrl}
                      onLoadedMetadata={handleVideoMetadata}
                      className="max-h-52 w-full rounded-xl bg-black"
                    >
                      Your browser does not support video playback.
                    </video>
                  </div>
                )}

                <div className="mt-3 grid grid-cols-3 gap-2">
                  <div className="rounded-lg border border-slate-200/80 bg-white p-2 text-center">
                    <p className="text-[10px] text-slate-400">Duration</p>
                    <p className="mt-0.5 text-xs font-bold text-slate-800">
                      {duration > 0 ? formatDuration(duration) : "Reading..."}
                    </p>
                  </div>

                  <div className="rounded-lg border border-slate-200/80 bg-white p-2 text-center">
                    <p className="text-[10px] text-slate-400">Resolution</p>
                    <p className="mt-0.5 text-xs font-bold text-slate-800">
                      {width && height ? `${width}×${height}` : "Reading..."}
                    </p>
                  </div>

                  <div className="rounded-lg border border-slate-200/80 bg-white p-2 text-center">
                    <p className="text-[10px] text-slate-400">File Size</p>
                    <p className="mt-0.5 text-xs font-bold text-slate-800">
                      {formatFileSize(file.size)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Compression Settings */}
            <div className="space-y-3 border-t border-slate-100 pt-4">
              <div className="flex items-center gap-1.5">
                <Settings2 size={15} className="text-teal-600" />
                <h3 className="text-xs font-bold text-slate-800">
                  Compression Settings
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="compress-resolution"
                    className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                  >
                    Max Resolution
                  </label>
                  <select
                    id="compress-resolution"
                    value={resolution}
                    disabled={isCompressing}
                    onChange={(event) => {
                      setResolution(event.target.value as Resolution);
                      setOutputUrl("");
                      setOutputName("");
                      setOutputSize(0);
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 outline-none focus:border-teal-500 disabled:bg-slate-50"
                  >
                    <option value="original">Original</option>
                    <option value="720p">720p (1280×720)</option>
                    <option value="480p">480p (854×480)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="compress-quality"
                    className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                  >
                    Quality (CRF)
                  </label>
                  <select
                    id="compress-quality"
                    value={quality}
                    disabled={isCompressing}
                    onChange={(event) => {
                      setQuality(event.target.value as Quality);
                      setOutputUrl("");
                      setOutputName("");
                      setOutputSize(0);
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 outline-none focus:border-teal-500 disabled:bg-slate-50"
                  >
                    <option value="23">High — CRF 23</option>
                    <option value="28">Balanced — CRF 28</option>
                    <option value="32">Smaller — CRF 32</option>
                    <option value="36">Max — CRF 36</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="compress-audio-bitrate"
                    className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                  >
                    Audio Bitrate
                  </label>
                  <select
                    id="compress-audio-bitrate"
                    value={audioBitrate}
                    disabled={isCompressing}
                    onChange={(event) => {
                      setAudioBitrate(event.target.value as AudioBitrate);
                      setOutputUrl("");
                      setOutputName("");
                      setOutputSize(0);
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 outline-none focus:border-teal-500 disabled:bg-slate-50"
                  >
                    <option value="96k">96 kbps</option>
                    <option value="128k">128 kbps</option>
                    <option value="160k">160 kbps</option>
                  </select>
                </div>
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
                  Compressing Video...
                </>
              ) : (
                <>
                  <Minimize2 size={17} />
                  Compress Video
                </>
              )}
            </button>
          </div>

          {/* Privacy Footer */}
          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-center text-[11px] text-slate-500 lg:mt-auto">
            <ShieldCheck size={14} className="shrink-0 text-teal-600" />
            <span>
              Compressed locally in your browser. Your video is not uploaded.
            </span>
          </div>
        </section>

        {/* RIGHT BOX: Compression Result & Download */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:col-span-5">
          <div className="space-y-3">
            {/* Title */}
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <Video size={17} className="text-teal-600" />
                Video Compressor
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Compare original vs compressed video size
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
                  {status || "Preparing compression..."}
                </p>
              </div>
            )}

            {/* Output Preview Card */}
            {outputUrl && file ? (
              <div className="flex flex-col justify-center rounded-xl border border-teal-200 bg-teal-50/60 p-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white text-teal-600 shadow-sm">
                  <CheckCircle2 size={26} />
                </div>

                <p className="mt-2.5 text-center text-sm font-bold text-slate-800">
                  Compression Complete
                </p>

                <p className="mt-0.5 break-all text-center text-[11px] text-slate-500">
                  {outputName}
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
                        Reduced by {formatFileSize(savedBytes)}
                      </p>
                    )}

                    {savedBytes < 0 && (
                      <p className="text-[11px] font-medium text-amber-700">
                        Increased by {formatFileSize(Math.abs(savedBytes))}
                      </p>
                    )}
                  </div>
                </div>

                <video
                  controls
                  preload="metadata"
                  src={outputUrl}
                  className="mt-3.5 max-h-48 w-full rounded-xl bg-black"
                >
                  Your browser does not support video playback.
                </video>
              </div>
            ) : (
              <div className="flex min-h-[210px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-5 text-center sm:min-h-[240px]">
                {isCompressing ? (
                  <>
                    <Loader2 size={36} className="animate-spin text-teal-600" />
                    <p className="mt-3 text-xs font-semibold text-slate-700">
                      Compressing your video
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Keep this tab open until processing completes.
                    </p>
                  </>
                ) : (
                  <>
                    <TrendingDown size={44} className="text-slate-300" />
                    <p className="mt-2.5 text-xs font-semibold text-slate-600">
                      No compressed video yet
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Upload a video and tap Compress Video.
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
                Download Compressed Video
              </button>
            )}

            {engineReady && (
              <div className="flex items-center justify-center gap-1.5 pt-1 text-[11px] font-medium text-teal-700">
                <CheckCircle2 size={13} />
                Compression engine loaded
              </div>
            )}

            <p className="text-center text-[10px] leading-relaxed text-slate-400">
              Results depend on original codec, bitrate, resolution & quality.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
