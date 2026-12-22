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
  ArrowRightLeft,
} from "lucide-react";

type VideoFormat = "mp4" | "webm" | "mov" | "avi";

const CORE_BASE_URL =
  "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd";

const MAX_FILE_SIZE = 100 * 1024 * 1024;

const formats: {
  value: VideoFormat;
  label: string;
  description: string;
  extension: string;
  mime: string;
}[] = [
  {
    value: "mp4",
    label: "MP4",
    description: "H.264 video with AAC audio",
    extension: "mp4",
    mime: "video/mp4",
  },
  {
    value: "webm",
    label: "WebM",
    description: "VP8 video with Vorbis audio",
    extension: "webm",
    mime: "video/webm",
  },
  {
    value: "mov",
    label: "MOV",
    description: "H.264 video with AAC audio",
    extension: "mov",
    mime: "video/quicktime",
  },
  {
    value: "avi",
    label: "AVI",
    description: "MPEG-4 video with MP3 audio",
    extension: "avi",
    mime: "video/x-msvideo",
  },
];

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
      .slice(0, 60) || "converted-video"
  );
}

function getCodecArguments(format: VideoFormat): string[] {
  switch (format) {
    case "mp4":
      return [
        "-c:v",
        "libx264",
        "-preset",
        "ultrafast",
        "-crf",
        "28",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        "-b:a",
        "128k",
        "-movflags",
        "+faststart",
      ];

    case "webm":
      return [
        "-c:v",
        "libvpx",
        "-deadline",
        "realtime",
        "-cpu-used",
        "4",
        "-crf",
        "30",
        "-b:v",
        "0",
        "-c:a",
        "libvorbis",
        "-q:a",
        "4",
      ];

    case "mov":
      return [
        "-c:v",
        "libx264",
        "-preset",
        "ultrafast",
        "-crf",
        "28",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        "-b:a",
        "128k",
      ];

    case "avi":
      return [
        "-c:v",
        "mpeg4",
        "-q:v",
        "5",
        "-c:a",
        "libmp3lame",
        "-b:a",
        "128k",
      ];
  }
}

export default function VideoConverterWorkspace() {
  const ffmpegRef = useRef<FFmpeg | null>(null);
  const coreBlobUrlsRef = useRef<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputVideoRef = useRef<HTMLVideoElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [inputUrl, setInputUrl] = useState("");
  const [outputUrl, setOutputUrl] = useState("");
  const [outputName, setOutputName] = useState("");

  const [outputSize, setOutputSize] = useState(0);
  const [duration, setDuration] = useState(0);
  const [videoWidth, setVideoWidth] = useState(0);
  const [videoHeight, setVideoHeight] = useState(0);

  const [format, setFormat] = useState<VideoFormat>("mp4");
  const [engineReady, setEngineReady] = useState(false);
  const [isConverting, setIsConverting] = useState(false);

  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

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
          setStatus(message.slice(-160));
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
      setStatus("Loading video conversion engine...");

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
      setStatus("Video conversion engine ready.");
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
    setVideoWidth(0);
    setVideoHeight(0);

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
      setError("Maximum input video file size is 100 MB.");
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

    setVideoWidth(video.videoWidth);
    setVideoHeight(video.videoHeight);
  };

  const handleConvert = async () => {
    if (!file) {
      setError("Please upload a video file first.");
      return;
    }

    setIsConverting(true);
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

      inputName = `video-input.${safeExtension}`;
      convertedName = `${getSafeFileName(file.name)}-converted.${selectedFormat.extension}`;

      setStatus("Preparing video file...");
      const inputData = new Uint8Array(await file.arrayBuffer());
      await ffmpeg.writeFile(inputName, inputData);

      const codecArguments = getCodecArguments(format);

      setStatus("Converting video...");
      const exitCode = await ffmpeg.exec([
        "-y",
        "-i",
        inputName,
        "-map",
        "0:v:0",
        "-map",
        "0:a:0?",
        "-sn",
        "-dn",
        ...codecArguments,
        "-map_metadata",
        "0",
        convertedName,
      ]);

      if (exitCode !== 0) {
        throw new Error("FFmpeg could not complete the video conversion.");
      }

      setStatus("Preparing converted video...");
      const outputData = await ffmpeg.readFile(convertedName);

      if (typeof outputData === "string") {
        throw new Error("Invalid video output generated.");
      }

      const outputBuffer = new ArrayBuffer(outputData.byteLength);
      new Uint8Array(outputBuffer).set(outputData);

      const blob = new Blob([outputBuffer], {
        type: selectedFormat.mime,
      });

      if (blob.size === 0) {
        throw new Error("Conversion produced an empty video file.");
      }

      setOutputUrl(URL.createObjectURL(blob));
      setOutputName(convertedName);
      setOutputSize(blob.size);
      setProgress(100);
      setStatus("Video conversion completed successfully.");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Video conversion failed.";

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

  const handleReset = () => {
    setFile(null);
    setInputUrl("");
    setOutputUrl("");
    setOutputName("");
    setOutputSize(0);
    setDuration(0);
    setVideoWidth(0);
    setVideoHeight(0);
    setFormat("mp4");
    setProgress(0);
    setStatus("");
    setError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const sizeChange =
    file && outputSize > 0
      ? ((file.size - outputSize) / file.size) * 100
      : null;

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
                Upload Video & Settings
              </h2>
              <p className="text-[11px] text-slate-500 sm:text-xs">
                Convert videos locally in your browser (max 100 MB)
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
                Choose a video file
              </span>

              <span className="mt-0.5 text-[11px] text-slate-500">
                MP4, MOV, WebM, AVI, MKV, FLV & other supported formats
              </span>

              <input
                ref={fileInputRef}
                type="file"
                accept="video/*,.mp4,.m4v,.mov,.webm,.avi,.mkv,.flv,.wmv,.mpeg,.mpg,.3gp,.ogv"
                disabled={isConverting}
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
                      ref={inputVideoRef}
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
                      {videoWidth && videoHeight
                        ? `${videoWidth}×${videoHeight}`
                        : "Reading..."}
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

            {/* Output Format Settings */}
            <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="video-output-format"
                  className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                >
                  Output Format
                </label>

                <select
                  id="video-output-format"
                  value={format}
                  disabled={isConverting}
                  onChange={(event) => {
                    setFormat(event.target.value as VideoFormat);
                    setOutputUrl("");
                    setOutputName("");
                    setOutputSize(0);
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

              <div className="flex flex-col justify-center rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Selected Output
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-600">
                  {selectedFormat.description} (original resolution retained)
                </p>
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
                  Converting Video...
                </>
              ) : (
                <>
                  <ArrowRightLeft size={17} />
                  Convert Video
                </>
              )}
            </button>

            <p className="text-center text-[10px] text-slate-400">
              First conversion downloads the FFmpeg engine; keep this tab open
              while converting.
            </p>
          </div>

          {/* Privacy Footer */}
          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-center text-[11px] text-slate-500 lg:mt-auto">
            <ShieldCheck size={14} className="shrink-0 text-teal-600" />
            <span>
              Processed locally in your browser. Your video is not uploaded.
            </span>
          </div>
        </section>

        {/* RIGHT BOX: Conversion Result & Download */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:col-span-5">
          <div className="space-y-3">
            {/* Title */}
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <Video size={17} className="text-teal-600" />
                Video Converter
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                MP4, WebM, MOV & AVI conversion
              </p>
            </div>

            {/* Progress Bar */}
            {(isConverting || outputUrl) && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold text-slate-700">
                    {isConverting ? "Processing" : "Completed"}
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
                  {status || "Preparing conversion..."}
                </p>
              </div>
            )}

            {/* Output Preview Card */}
            {outputUrl && outputSize > 0 ? (
              <div className="flex flex-col justify-center rounded-xl border border-teal-200 bg-teal-50/60 p-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white text-teal-600 shadow-sm">
                  <CheckCircle2 size={26} />
                </div>

                <p className="mt-2.5 text-center text-sm font-bold text-slate-800">
                  Conversion Successful
                </p>

                <p className="mt-0.5 break-all text-center text-[11px] text-slate-500">
                  {outputName}
                </p>

                <div className="mt-3 space-y-2 rounded-xl bg-white p-3 shadow-sm">
                  <div className="flex justify-between gap-2 text-xs">
                    <span className="text-slate-500">Original Size</span>
                    <span className="font-bold text-slate-800">
                      {file ? formatFileSize(file.size) : "—"}
                    </span>
                  </div>

                  <div className="flex justify-between gap-2 text-xs">
                    <span className="text-slate-500">Output Size</span>
                    <span className="font-bold text-slate-800">
                      {formatFileSize(outputSize)}
                    </span>
                  </div>

                  {sizeChange !== null && (
                    <div className="border-t border-slate-100 pt-2">
                      <p
                        className={`text-base font-extrabold ${
                          sizeChange >= 0
                            ? "text-teal-700"
                            : "text-amber-700"
                        }`}
                      >
                        {sizeChange >= 0
                          ? `${sizeChange.toFixed(1)}% smaller`
                          : `${Math.abs(sizeChange).toFixed(1)}% larger`}
                      </p>
                    </div>
                  )}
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
                {isConverting ? (
                  <>
                    <Loader2 size={36} className="animate-spin text-teal-600" />
                    <p className="mt-3 text-xs font-semibold text-slate-700">
                      Converting your video
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Large video files may take time to process.
                    </p>
                  </>
                ) : (
                  <>
                    <FileVideo size={44} className="text-slate-300" />
                    <p className="mt-2.5 text-xs font-semibold text-slate-600">
                      No converted video yet
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Upload a video and tap Convert Video.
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
                Download Converted Video
              </button>
            )}

            {engineReady && (
              <div className="flex items-center justify-center gap-1.5 pt-1 text-[11px] font-medium text-teal-700">
                <CheckCircle2 size={13} />
                Video processing engine loaded
              </div>
            )}

            <p className="text-center text-[10px] leading-relaxed text-slate-400">
              Start with a small file; progress reporting is approximate.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
