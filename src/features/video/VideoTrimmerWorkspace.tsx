"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Download,
  Film,
  Loader2,
  RotateCcw,
  Scissors,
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
  const remainingSeconds = Math.floor(seconds % 60);

  return `${String(minutes).padStart(2, "0")}:${String(
    remainingSeconds
  ).padStart(2, "0")}`;
}

function formatFileSize(bytes: number) {
  if (!bytes) return "0 MB";
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function VideoTrimmerWorkspace() {
  const inputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const ffmpegRef = useRef<FFmpeg | null>(null);
  const ffmpegLoadedRef = useRef(false);

  const [file, setFile] = useState<File | null>(null);
  const [previewURL, setPreviewURL] = useState("");
  const [outputURL, setOutputURL] = useState("");

  const [duration, setDuration] = useState(0);
  const [videoWidth, setVideoWidth] = useState(0);
  const [videoHeight, setVideoHeight] = useState(0);

  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(0);

  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [outputSize, setOutputSize] = useState(0);
  const [trimmedDuration, setTrimmedDuration] = useState(0);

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

    const url = URL.createObjectURL(selectedFile);

    setFile(selectedFile);
    setPreviewURL(url);
    setDuration(0);
    setStartTime(0);
    setEndTime(0);
    setVideoWidth(0);
    setVideoHeight(0);
    setTrimmedDuration(0);
  };

  const handleMetadataLoaded = () => {
    const video = videoRef.current;
    if (!video) return;

    const videoDuration = video.duration;

    if (!Number.isFinite(videoDuration) || videoDuration <= 0) {
      setError("Could not read video duration.");
      return;
    }

    setDuration(videoDuration);
    setEndTime(videoDuration);
    setVideoWidth(video.videoWidth);
    setVideoHeight(video.videoHeight);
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
      setStatus("Loading video processing engine...");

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

  const handleTrim = async () => {
    if (!file) {
      setError("Please upload a video first.");
      return;
    }

    if (!duration) {
      setError("Video details are still loading. Please try again.");
      return;
    }

    if (startTime < 0 || endTime > duration || endTime <= startTime) {
      setError("Please select a valid start and end time.");
      return;
    }

    const cutDuration = endTime - startTime;

    if (cutDuration < 0.1) {
      setError("Selected video duration must be at least 0.1 seconds.");
      return;
    }

    setIsProcessing(true);
    setError("");
    setProgress(0);
    setOutputURL("");
    setOutputSize(0);

    const timestamp = Date.now();
    const extension =
      file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") ||
      "mp4";

    const inputName = `input-${timestamp}.${extension}`;
    const outputName = `trimmed-${timestamp}.mp4`;

    try {
      const ffmpeg = await loadFFmpeg();

      setStatus("Preparing your video...");
      setProgress(0);

      await ffmpeg.writeFile(
        inputName,
        new Uint8Array(await file.arrayBuffer())
      );

      setStatus("Trimming video...");

      const exitCode = await ffmpeg.exec([
        "-ss",
        startTime.toFixed(3),
        "-i",
        inputName,
        "-t",
        cutDuration.toFixed(3),
        "-map",
        "0:v:0",
        "-map",
        "0:a:0?",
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
        outputName,
      ]);

      if (exitCode !== 0) {
        throw new Error(
          "FFmpeg could not trim this video. Try another video file."
        );
      }

      setStatus("Preparing your trimmed video...");

      const output = await ffmpeg.readFile(outputName);

      if (typeof output === "string") {
        throw new Error("Could not read the processed video.");
      }

      const outputBuffer = output.buffer.slice(
        output.byteOffset,
        output.byteOffset + output.byteLength
      ) as ArrayBuffer;

      const blob = new Blob([outputBuffer], { type: "video/mp4" });
      const url = URL.createObjectURL(blob);

      setOutputURL(url);
      setOutputSize(blob.size);
      setTrimmedDuration(cutDuration);
      setProgress(100);
      setStatus("Video trimmed successfully!");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while trimming the video."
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
    setVideoWidth(0);
    setVideoHeight(0);
    setOutputSize(0);
    setTrimmedDuration(0);
    setProgress(0);
    setStatus("");
    setError("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const downloadVideo = () => {
    if (!outputURL) return;

    const link = document.createElement("a");
    link.href = outputURL;
    link.download = `${file?.name.replace(/\.[^.]+$/, "") || "video"}-trimmed.mp4`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const selectedDuration = Math.max(0, endTime - startTime);

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
      {/* Mobile-first 2-box grid — zero inner scrolling */}
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT BOX: Upload, Video Preview & Trim Timeline */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5 lg:col-span-7">
          {/* Header */}
          <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3 sm:mb-4">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                Upload & Trim Video
              </h2>
              <p className="text-[11px] text-slate-500 sm:text-xs">
                Cut unwanted parts locally in your browser (max 100 MB)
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
                className="flex min-h-[240px] w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-5 py-8 text-center transition hover:border-teal-400 hover:bg-teal-50/60"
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
                    className="max-h-60 w-full rounded-xl bg-black"
                  />

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
                        <Film size={17} />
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

                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <div className="rounded-lg border border-slate-200/80 bg-white p-2 text-center">
                      <Clock3
                        size={14}
                        className="mx-auto mb-1 text-teal-600"
                      />
                      <p className="text-[10px] text-slate-400">Duration</p>
                      <p className="text-xs font-bold text-slate-800">
                        {formatTime(duration)}
                      </p>
                    </div>

                    <div className="rounded-lg border border-slate-200/80 bg-white p-2 text-center">
                      <Video
                        size={14}
                        className="mx-auto mb-1 text-teal-600"
                      />
                      <p className="text-[10px] text-slate-400">Resolution</p>
                      <p className="text-xs font-bold text-slate-800">
                        {videoWidth && videoHeight
                          ? `${videoWidth}×${videoHeight}`
                          : "Loading"}
                      </p>
                    </div>

                    <div className="rounded-lg border border-slate-200/80 bg-white p-2 text-center">
                      <Film size={14} className="mx-auto mb-1 text-teal-600" />
                      <p className="text-[10px] text-slate-400">Format</p>
                      <p className="text-xs font-bold uppercase text-slate-800">
                        {file?.name.split(".").pop() || "Video"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Trim Timeline */}
                <div className="space-y-3 border-t border-slate-100 pt-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-slate-800">
                      Trim Timeline
                    </h3>
                    <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-700">
                      {formatTime(selectedDuration)} selected
                    </span>
                  </div>

                  <div className="relative h-2.5 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="absolute h-full rounded-full bg-teal-500 transition-all"
                      style={{
                        left: `${duration ? (startTime / duration) * 100 : 0}%`,
                        width: `${
                          duration ? (selectedDuration / duration) * 100 : 0
                        }%`,
                      }}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="block">
                      <span className="mb-1 block text-[11px] font-semibold text-slate-700">
                        Start Time (sec)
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
                        End Time (sec)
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
              disabled={
                !file || !duration || isProcessing || endTime <= startTime
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {isProcessing ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Trimming Video...
                </>
              ) : (
                <>
                  <Scissors size={17} />
                  Trim Video
                </>
              )}
            </button>
          </div>

          {/* Privacy Footer */}
          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-center text-[11px] text-slate-500 lg:mt-auto">
            <ShieldCheck size={14} className="shrink-0 text-teal-600" />
            <span>
              Trimmed locally in your browser. Your video is not uploaded.
            </span>
          </div>
        </section>

        {/* RIGHT BOX: Output Settings, Progress & Trimmed Video */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:col-span-5">
          <div className="space-y-3">
            {/* Title */}
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <Scissors size={17} className="text-teal-600" />
                Video Trimmer
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Preview & download your trimmed MP4 video
              </p>
            </div>

            {/* Output Format Info */}
            <div className="rounded-xl border border-teal-200 bg-teal-50/70 px-3.5 py-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">
                  Output: MP4
                </span>
                <CheckCircle2 size={16} className="text-teal-600" />
              </div>
              <p className="mt-0.5 text-[10px] text-slate-500">
                H.264 video with AAC audio
              </p>
            </div>

            {/* Progress Bar */}
            {isProcessing && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-700">
                    Processing video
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

            {/* Output Video Preview */}
            {outputURL ? (
              <div className="flex flex-col rounded-xl border border-teal-200 bg-teal-50/60 p-3.5">
                <div className="mb-2.5 flex items-center gap-1.5">
                  <CheckCircle2 size={17} className="text-teal-600" />
                  <h2 className="text-xs font-bold text-slate-800">
                    Your video is ready!
                  </h2>
                </div>

                <video
                  src={outputURL}
                  controls
                  className="mb-3 max-h-48 w-full rounded-xl bg-black"
                />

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
                      {formatTime(trimmedDuration)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Format</span>
                    <span className="font-bold text-slate-800">MP4</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex min-h-[200px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-5 text-center sm:min-h-[220px]">
                {isProcessing ? (
                  <>
                    <Loader2 size={36} className="animate-spin text-teal-600" />
                    <p className="mt-3 text-xs font-semibold text-slate-700">
                      Trimming your video...
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Keep this tab open until processing completes.
                    </p>
                  </>
                ) : (
                  <>
                    <Scissors size={42} className="text-slate-300" />
                    <p className="mt-2.5 text-xs font-semibold text-slate-600">
                      No trimmed video yet
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Upload a video, set the timeline, and tap Trim Video.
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
                onClick={downloadVideo}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 active:scale-[0.99]"
              >
                <Download size={16} />
                Download Trimmed Video
              </button>
            )}

            <p className="text-center text-[10px] leading-relaxed text-slate-400">
              Processing speed depends on your device and video size.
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
