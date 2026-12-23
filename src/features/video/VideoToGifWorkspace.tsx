"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Download,
  Film,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Upload,
  Video,
} from "lucide-react";
import type { FFmpeg } from "@ffmpeg/ffmpeg";

const MAX_FILE_SIZE = 100 * 1024 * 1024;

const CORE_URL =
  "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd";

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00";

  const minutes = Math.floor(seconds / 60);
  const remaining = Math.floor(seconds % 60);

  return `${String(minutes).padStart(2, "0")}:${String(
    remaining
  ).padStart(2, "0")}`;
}

function formatFileSize(bytes: number) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function VideoToGifWorkspace() {
  const inputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const ffmpegRef = useRef<FFmpeg | null>(null);
  const ffmpegLoadedRef = useRef(false);

  const [file, setFile] = useState<File | null>(null);
  const [previewURL, setPreviewURL] = useState("");
  const [outputURL, setOutputURL] = useState("");

  const [duration, setDuration] = useState(0);
  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(0);

  const [fps, setFps] = useState("10");
  const [width, setWidth] = useState("480");

  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  const [outputSize, setOutputSize] = useState(0);
  const [gifDuration, setGifDuration] = useState(0);

  useEffect(() => {
    return () => {
      if (ffmpegRef.current) {
        ffmpegRef.current.terminate();
        ffmpegRef.current = null;
        ffmpegLoadedRef.current = false;
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewURL) URL.revokeObjectURL(previewURL);
    };
  }, [previewURL]);

  useEffect(() => {
    return () => {
      if (outputURL) URL.revokeObjectURL(outputURL);
    };
  }, [outputURL]);

  const handleFileChange = (selectedFile?: File) => {
    if (!selectedFile) return;

    setError("");
    setOutputURL("");
    setOutputSize(0);
    setGifDuration(0);
    setProgress(0);

    if (
      !selectedFile.type.startsWith("video/") &&
      !/\.(mp4|mov|avi|mkv|webm|m4v|mpeg|mpg)$/i.test(selectedFile.name)
    ) {
      setError("Please select a valid video file.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("Video size must be less than 100 MB.");
      return;
    }

    setFile(selectedFile);
    setPreviewURL(URL.createObjectURL(selectedFile));
    setDuration(0);
    setStartTime(0);
    setEndTime(0);
  };

  const handleMetadataLoaded = () => {
    const video = videoRef.current;
    if (!video) return;

    if (!Number.isFinite(video.duration) || video.duration <= 0) {
      setError("Could not read video duration.");
      return;
    }

    setDuration(video.duration);
    setEndTime(video.duration);
  };

  const loadFFmpeg = async () => {
    const [{ FFmpeg }, { toBlobURL }] = await Promise.all([
      import("@ffmpeg/ffmpeg"),
      import("@ffmpeg/util"),
    ]);

    let ffmpeg = ffmpegRef.current;

    if (!ffmpeg) {
      ffmpeg = new FFmpeg();

      ffmpeg.on("progress", ({ progress }) => {
        setProgress(Math.min(99, Math.max(0, Math.round(progress * 100))));
      });

      ffmpegRef.current = ffmpeg;
    }

    if (!ffmpegLoadedRef.current) {
      setStatus("Loading GIF processing engine...");

      await ffmpeg.load({
        coreURL: await toBlobURL(
          `${CORE_URL}/ffmpeg-core.js`,
          "text/javascript"
        ),
        wasmURL: await toBlobURL(
          `${CORE_URL}/ffmpeg-core.wasm`,
          "application/wasm"
        ),
      });

      ffmpegLoadedRef.current = true;
    }

    return ffmpeg;
  };

  const handleConvert = async () => {
    if (!file) {
      setError("Please upload a video first.");
      return;
    }

    if (!duration) {
      setError("Video details are still loading.");
      return;
    }

    if (
      !Number.isFinite(startTime) ||
      !Number.isFinite(endTime) ||
      startTime < 0 ||
      endTime > duration ||
      endTime <= startTime
    ) {
      setError("Please select a valid start and end time.");
      return;
    }

    const selectedDuration = endTime - startTime;

    if (selectedDuration < 0.5) {
      setError("Please select at least 0.5 seconds of video.");
      return;
    }

    if (selectedDuration > 30) {
      setError(
        "Please select a clip of 30 seconds or less for GIF conversion."
      );
      return;
    }

    setIsProcessing(true);
    setError("");
    setOutputURL("");
    setOutputSize(0);
    setProgress(0);

    const timestamp = Date.now();
    const extension =
      file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") ||
      "mp4";

    const inputName = `video-${timestamp}.${extension}`;
    const outputName = `animated-${timestamp}.gif`;

    try {
      const ffmpeg = await loadFFmpeg();

      setStatus("Preparing your video...");
      await ffmpeg.writeFile(
        inputName,
        new Uint8Array(await file.arrayBuffer())
      );

      setStatus("Converting video into animated GIF...");

      const filter = [
        `[0:v]fps=${fps},scale=${width}:-1:flags=lanczos,split[s0][s1]`,
        `[s0]palettegen=stats_mode=diff[p]`,
        `[s1][p]paletteuse=dither=bayer:bayer_scale=5`,
      ].join(";");

      const exitCode = await ffmpeg.exec([
        "-ss",
        startTime.toFixed(3),
        "-i",
        inputName,
        "-t",
        selectedDuration.toFixed(3),
        "-filter_complex",
        filter,
        "-loop",
        "0",
        "-an",
        outputName,
      ]);

      if (exitCode !== 0) {
        throw new Error(
          "GIF conversion failed. Try another video or lower the output settings."
        );
      }

      setStatus("Preparing your GIF...");

      const output = await ffmpeg.readFile(outputName);

      if (typeof output === "string") {
        throw new Error("Could not read the generated GIF.");
      }

      const outputBuffer = output.buffer.slice(
        output.byteOffset,
        output.byteOffset + output.byteLength
      ) as ArrayBuffer;

      const blob = new Blob([outputBuffer], { type: "image/gif" });
      const url = URL.createObjectURL(blob);

      setOutputURL(url);
      setOutputSize(blob.size);
      setGifDuration(selectedDuration);
      setProgress(100);
      setStatus("GIF created successfully!");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong during GIF conversion."
      );
      setStatus("");
    } finally {
      const ffmpeg = ffmpegRef.current;

      if (ffmpeg) {
        try {
          await ffmpeg.deleteFile(inputName);
        } catch {
          // Temporary input may already be removed.
        }

        try {
          await ffmpeg.deleteFile(outputName);
        } catch {
          // Temporary output may not exist.
        }
      }

      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setPreviewURL("");
    setOutputURL("");
    setDuration(0);
    setStartTime(0);
    setEndTime(0);
    setOutputSize(0);
    setGifDuration(0);
    setProgress(0);
    setStatus("");
    setError("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const downloadGif = () => {
    if (!outputURL) return;

    const link = document.createElement("a");
    link.href = outputURL;
    link.download = `${file?.name.replace(/\.[^.]+$/, "") || "video"}.gif`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const selectedDuration = Math.max(0, endTime - startTime);

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
      {/* Mobile-first 2-box grid — zero inner scrolling */}
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT BOX: Upload, Clip Selection & GIF Settings */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5 lg:col-span-7">
          {/* Header */}
          <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3 sm:mb-4">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                Upload Video & Settings
              </h2>
              <p className="text-[11px] text-slate-500 sm:text-xs">
                Convert a clip (≤ 30s) into a looping GIF locally (max 100 MB)
              </p>
            </div>

            <button
              type="button"
              onClick={handleReset}
              disabled={isProcessing}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 active:scale-95 disabled:opacity-40"
            >
              <RotateCcw size={13} />
              Reset
            </button>
          </div>

          <div className="space-y-4">
            {!previewURL ? (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="flex min-h-[220px] w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-5 py-8 text-center transition hover:border-teal-400 hover:bg-teal-50/60"
              >
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-white text-teal-600 shadow-sm">
                  <Upload size={24} />
                </div>

                <h3 className="text-sm font-bold text-slate-800">
                  Upload your video
                </h3>

                <p className="mt-1 max-w-xs text-[11px] text-slate-500">
                  Select an MP4, MOV, AVI, MKV or WebM video from your device.
                </p>

                <span className="mt-4 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm">
                  Choose Video
                </span>

                <p className="mt-3 text-[10px] text-slate-400">
                  Maximum file size: 100 MB
                </p>
              </button>
            ) : (
              <>
                {/* Video Preview Card */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
                  <video
                    ref={videoRef}
                    src={previewURL}
                    controls
                    onLoadedMetadata={handleMetadataLoaded}
                    className="max-h-56 w-full rounded-xl bg-black"
                  />

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
                        <Video size={17} />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-800">
                          {file?.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {file ? formatFileSize(file.size) : ""}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => inputRef.current?.click()}
                      disabled={isProcessing}
                      className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                      Change
                    </button>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="rounded-lg border border-slate-200/80 bg-white p-2 text-center">
                      <Film size={14} className="mx-auto mb-1 text-teal-600" />
                      <p className="text-[10px] text-slate-400">
                        Video duration
                      </p>
                      <p className="text-xs font-bold text-slate-800">
                        {formatTime(duration)}
                      </p>
                    </div>

                    <div className="rounded-lg border border-slate-200/80 bg-white p-2 text-center">
                      <Clock3
                        size={14}
                        className="mx-auto mb-1 text-teal-600"
                      />
                      <p className="text-[10px] text-slate-400">
                        Selected clip
                      </p>
                      <p className="text-xs font-bold text-slate-800">
                        {formatTime(selectedDuration)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Clip Selection */}
                <div className="space-y-3 border-t border-slate-100 pt-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-slate-800">
                      Select video section
                    </h3>
                    <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-700">
                      {formatTime(selectedDuration)} / 00:30 max
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="block">
                      <span className="mb-1 block text-[11px] font-semibold text-slate-700">
                        Start time (sec)
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={duration}
                        step={0.1}
                        value={startTime}
                        disabled={isProcessing}
                        onChange={(e) => setStartTime(Number(e.target.value))}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm font-semibold text-slate-800 outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-50 disabled:bg-slate-50"
                      />
                      <span className="mt-1 block text-[10px] text-slate-400">
                        {formatTime(startTime)}
                      </span>
                    </label>

                    <label className="block">
                      <span className="mb-1 block text-[11px] font-semibold text-slate-700">
                        End time (sec)
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={duration}
                        step={0.1}
                        value={endTime}
                        disabled={isProcessing}
                        onChange={(e) => setEndTime(Number(e.target.value))}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm font-semibold text-slate-800 outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-50 disabled:bg-slate-50"
                      />
                      <span className="mt-1 block text-[10px] text-slate-400">
                        {formatTime(endTime)}
                      </span>
                    </label>
                  </div>
                </div>
              </>
            )}

            {/* GIF Quality Settings Side-by-Side */}
            <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold text-slate-700">
                  Frame rate (FPS)
                </label>
                <select
                  value={fps}
                  onChange={(e) => setFps(e.target.value)}
                  disabled={isProcessing}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-teal-500 disabled:bg-slate-50"
                >
                  <option value="8">8 FPS — Smaller file</option>
                  <option value="10">10 FPS — Recommended</option>
                  <option value="15">15 FPS — Smoother</option>
                  <option value="20">20 FPS — High frame rate</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-semibold text-slate-700">
                  GIF width
                </label>
                <select
                  value={width}
                  onChange={(e) => setWidth(e.target.value)}
                  disabled={isProcessing}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-teal-500 disabled:bg-slate-50"
                >
                  <option value="320">320 px — Small</option>
                  <option value="480">480 px — Recommended</option>
                  <option value="640">640 px — Large</option>
                  <option value="800">800 px — Extra large</option>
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

            <button
              type="button"
              onClick={handleConvert}
              disabled={
                !file || !duration || isProcessing || endTime <= startTime
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {isProcessing ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Creating GIF...
                </>
              ) : (
                <>
                  <ImageIcon size={17} />
                  Convert to GIF
                </>
              )}
            </button>
          </div>

          {/* Privacy Footer */}
          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-center text-[11px] text-slate-500 lg:mt-auto">
            <ShieldCheck size={14} className="shrink-0 text-teal-600" />
            <span>
              Converted locally in your browser. Your video is not uploaded.
            </span>
          </div>
        </section>

        {/* RIGHT BOX: Progress & Generated GIF */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:col-span-5">
          <div className="space-y-3">
            {/* Title */}
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <Film size={17} className="text-teal-600" />
                Video to GIF
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Preview & download your looping animated GIF
              </p>
            </div>

            {/* Progress Bar */}
            {isProcessing && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-700">
                    Processing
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

                <p className="mt-1.5 text-[10px] text-slate-500">{status}</p>
              </div>
            )}

            {/* Output GIF Preview */}
            {outputURL ? (
              <div className="flex flex-col rounded-xl border border-teal-200 bg-teal-50/60 p-3.5">
                <div className="mb-2.5 flex items-center gap-1.5">
                  <CheckCircle2 size={17} className="text-teal-600" />
                  <h2 className="text-xs font-bold text-slate-800">
                    Your GIF is ready!
                  </h2>
                </div>

                <div className="mb-3 overflow-hidden rounded-xl border border-slate-200/80 bg-white p-2">
                  <img
                    src={outputURL}
                    alt="Generated animated GIF"
                    className="mx-auto max-h-52 max-w-full object-contain"
                  />
                </div>

                <div className="space-y-1.5 rounded-xl bg-white p-3 text-xs shadow-sm">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Output size</span>
                    <span className="font-bold text-slate-800">
                      {formatFileSize(outputSize)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Duration</span>
                    <span className="font-bold text-slate-800">
                      {formatTime(gifDuration)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Frame rate</span>
                    <span className="font-bold text-slate-800">
                      {fps} FPS
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex min-h-[210px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-5 text-center sm:min-h-[240px]">
                {isProcessing ? (
                  <>
                    <Loader2 size={36} className="animate-spin text-teal-600" />
                    <p className="mt-3 text-xs font-semibold text-slate-700">
                      Creating your GIF...
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Keep this tab open until conversion completes.
                    </p>
                  </>
                ) : (
                  <>
                    <ImageIcon size={42} className="text-slate-300" />
                    <p className="mt-2.5 text-xs font-semibold text-slate-600">
                      No GIF generated yet
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Upload a video, adjust settings, and tap Convert to GIF.
                    </p>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Download Action */}
          <div className="mt-4 space-y-2">
            {outputURL && (
              <button
                type="button"
                onClick={downloadGif}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 active:scale-[0.99]"
              >
                <Download size={16} />
                Download GIF
              </button>
            )}

            <p className="text-center text-[10px] leading-relaxed text-slate-400">
              Speed and GIF size depend on your device, FPS, and width.
            </p>
          </div>
        </aside>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="video/*,.mkv,.avi,.mov,.webm"
        className="hidden"
        onChange={(e) => handleFileChange(e.target.files?.[0])}
      />
    </div>
  );
}
