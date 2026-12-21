"use client";

import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import {
  QrCode,
  Camera,
  CameraOff,
  Upload,
  Copy,
  RotateCcw,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
  ExternalLink,
} from "lucide-react";

export default function QRCodeScannerWorkspace() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const resultRef = useRef<HTMLElement>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");
  const [source, setSource] = useState<"camera" | "image" | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraActive(false);
  };

  useEffect(() => {
    if (result && typeof window !== "undefined" && window.innerWidth < 1024) {
      resultRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [result]);

  useEffect(() => {
    if (!cameraActive) return;

    let animationId = 0;
    let stopped = false;

    const scanFrame = () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas?.getContext("2d", {
        willReadFrequently: true,
      });

      if (
        !video ||
        !canvas ||
        !context ||
        video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA
      ) {
        if (!stopped) {
          animationId = requestAnimationFrame(scanFrame);
        }
        return;
      }

      const width = video.videoWidth;
      const height = video.videoHeight;

      if (width > 0 && height > 0) {
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
        }

        context.drawImage(video, 0, 0, width, height);

        const imageData = context.getImageData(0, 0, width, height);

        const code = jsQR(
          imageData.data,
          imageData.width,
          imageData.height,
          { inversionAttempts: "attemptBoth" }
        );

        if (code) {
          setResult(code.data);
          setSource("camera");
          setError("");
          setCopied(false);
          setCameraActive(false);
          return;
        }
      }

      if (!stopped) {
        animationId = requestAnimationFrame(scanFrame);
      }
    };

    animationId = requestAnimationFrame(scanFrame);

    return () => {
      stopped = true;
      cancelAnimationFrame(animationId);

      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;

      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    };
  }, [cameraActive]);

  const startCamera = async () => {
    setError("");
    setResult("");
    setSource(null);
    setCopied(false);

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          "Camera access is not supported in this browser or connection."
        );
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
        },
        audio: false,
      });

      streamRef.current = stream;

      const video = videoRef.current;

      if (!video) {
        throw new Error("Camera preview is unavailable.");
      }

      video.srcObject = stream;
      await video.play();

      setCameraActive(true);
    } catch (err) {
      stopCamera();

      const message =
        err instanceof Error ? err.message : "Unable to access camera.";

      setError(message);
    }
  };

  const handleImageUpload = (file?: File) => {
    if (!file) return;

    stopCamera();
    setLoading(true);
    setError("");
    setResult("");
    setSource(null);
    setCopied(false);

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      setLoading(false);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      try {
        const canvas = canvasRef.current;

        if (!canvas) {
          throw new Error("Image processing canvas is unavailable.");
        }

        const context = canvas.getContext("2d", {
          willReadFrequently: true,
        });

        if (!context) {
          throw new Error("Unable to process this image.");
        }

        const maxDimension = 2000;
        const scale = Math.min(
          1,
          maxDimension / Math.max(image.width, image.height)
        );

        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));

        context.drawImage(image, 0, 0, canvas.width, canvas.height);

        const imageData = context.getImageData(
          0,
          0,
          canvas.width,
          canvas.height
        );

        const code = jsQR(
          imageData.data,
          imageData.width,
          imageData.height,
          { inversionAttempts: "attemptBoth" }
        );

        if (code) {
          setResult(code.data);
          setSource("image");
          setError("");
        } else {
          setError(
            "No QR code found. Try a clearer image with the QR code fully visible."
          );
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to scan this image."
        );
      } finally {
        URL.revokeObjectURL(objectUrl);
        setLoading(false);
      }
    };

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setError("Unable to read this image. Please try another file.");
      setLoading(false);
    };

    image.src = objectUrl;
  };

  const handleCopy = async () => {
    if (!result) return;

    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      setError("");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Unable to copy the result. Please select and copy it manually.");
    }
  };

  const handleReset = () => {
    stopCamera();
    setResult("");
    setSource(null);
    setError("");
    setCopied(false);
    setLoading(false);
  };

  const isUrl = /^https?:\/\//i.test(result.trim());

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
      {/* Mobile-first 2-box grid — zero inner scrolling */}
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT BOX: Camera & Upload Scanner */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5 lg:col-span-8 xl:col-span-9">
          {/* Header */}
          <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3 sm:mb-4">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                Scan QR Code
              </h2>
              <p className="text-[11px] text-slate-500 sm:text-xs">
                Use your camera or upload an image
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

          {/* Camera Preview */}
          <div className="relative flex min-h-[210px] items-center justify-center overflow-hidden rounded-xl bg-slate-900 sm:min-h-[260px]">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className={`h-full max-h-[55vh] w-full object-contain sm:max-h-[380px] ${
                cameraActive ? "block" : "hidden"
              }`}
            />

            {!cameraActive && (
              <div className="px-4 py-7 text-center sm:py-10">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-teal-300 sm:h-16 sm:w-16">
                  <QrCode size={30} className="sm:h-9 sm:w-9" />
                </div>
                <p className="mt-3 text-sm font-semibold text-white">
                  Camera preview
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Tap below to scan a QR code live.
                </p>
              </div>
            )}

            {cameraActive && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-44 w-44 rounded-2xl border-2 border-teal-400 shadow-[0_0_0_999px_rgba(0,0,0,0.22)] sm:h-52 sm:w-52" />
              </div>
            )}
          </div>

          {/* Camera Toggle Button */}
          <div className="mt-3">
            {!cameraActive ? (
              <button
                type="button"
                onClick={startCamera}
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-700 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-teal-600 active:scale-[0.99] disabled:opacity-50"
              >
                <Camera size={18} />
                Start Camera Scanner
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm font-bold text-rose-600 transition-colors hover:bg-rose-100 active:scale-[0.99]"
              >
                <CameraOff size={18} />
                Stop Camera
              </button>
            )}
          </div>

          {/* Divider */}
          <div className="my-3 flex items-center gap-3 sm:my-3.5">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-[11px] font-semibold text-slate-400">OR</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          {/* Upload Dropzone */}
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-4 py-5 text-center transition-colors hover:border-teal-400 hover:bg-teal-50/60 active:bg-teal-50 sm:py-6">
            <div className="rounded-xl bg-white p-2.5 text-teal-600 shadow-sm">
              <Upload size={21} />
            </div>

            <span className="mt-2.5 text-xs font-bold text-slate-700 sm:text-sm">
              Upload QR Code Image
            </span>

            <span className="mt-0.5 text-[11px] text-slate-500">
              PNG, JPG, WEBP or any supported image
            </span>

            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={loading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                handleImageUpload(file);
                e.currentTarget.value = "";
              }}
            />
          </label>

          {loading && (
            <div className="mt-3 flex items-center justify-center gap-2 text-xs font-medium text-teal-700">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-teal-200 border-t-teal-600" />
              Scanning image...
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Privacy Footer */}
          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-center text-[11px] text-slate-500 lg:mt-auto">
            <ShieldCheck size={14} className="shrink-0 text-teal-600" />
            <span>
              Decoded locally in your browser. Nothing is uploaded.
            </span>
          </div>
        </section>

        {/* RIGHT BOX: Scan Result & Actions */}
        <aside
          ref={resultRef}
          className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:col-span-4 xl:col-span-3"
        >
          <div className="space-y-3">
            {/* Title */}
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <QrCode size={17} className="text-teal-600" />
                QR Code Scanner
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Decoded content & quick actions
              </p>
            </div>

            {/* Result Area */}
            <div className="flex min-h-[180px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:min-h-[240px] sm:p-4">
              {result ? (
                <div className="w-full space-y-2.5">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-700">
                    <CheckCircle2 size={13} />
                    QR Code Detected
                  </div>

                  <div>
                    <p className="mb-1 text-[11px] font-semibold text-slate-500">
                      Decoded Content
                    </p>
                    <div className="break-all rounded-xl border border-slate-200 bg-white p-3 text-xs leading-6 text-slate-700">
                      {result}
                    </div>
                  </div>

                  {isUrl && (
                    <a
                      href={result.trim()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-bold text-teal-700 transition-colors hover:bg-teal-100 sm:w-auto sm:justify-start"
                    >
                      Open Link
                      <ExternalLink size={13} />
                    </a>
                  )}

                  <p className="text-[10px] text-slate-400">
                    Source: {source === "camera" ? "Camera" : "Uploaded Image"}
                  </p>
                </div>
              ) : (
                <div className="text-center">
                  <QrCode size={40} className="mx-auto text-slate-300 sm:h-11 sm:w-11" />
                  <p className="mt-2.5 text-xs font-semibold text-slate-600">
                    No QR code scanned yet
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Your decoded content will appear here.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Copy Action */}
          <div className="mt-4 space-y-2">
            <button
              type="button"
              onClick={handleCopy}
              disabled={!result}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              <Copy size={15} />
              {copied ? "Copied!" : "Copy Result"}
            </button>

            <p className="text-center text-[10px] text-slate-400">
              Supports URLs, plain text & Wi-Fi QR codes
            </p>
          </div>
        </aside>
      </div>

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
