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
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      {/* Natural height 2-box grid — zero inner scrolling */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT BOX: Camera & Upload Scanner */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-8 xl:col-span-9">
          {/* Header */}
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-800">
                Scan QR Code
              </h2>
              <p className="text-xs text-slate-500">
                Use your camera or upload an image to decode a QR code
              </p>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
            >
              <RotateCcw size={13} />
              Reset
            </button>
          </div>

          {/* Camera Preview */}
          <div className="relative flex min-h-[240px] items-center justify-center overflow-hidden rounded-xl bg-slate-900">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className={`h-full max-h-[360px] w-full object-contain ${
                cameraActive ? "block" : "hidden"
              }`}
            />

            {!cameraActive && (
              <div className="px-5 py-8 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 text-teal-300">
                  <QrCode size={34} />
                </div>
                <p className="mt-3 text-sm font-semibold text-white">
                  Camera preview
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Start your camera to scan a QR code live.
                </p>
              </div>
            )}

            {cameraActive && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-48 w-48 rounded-2xl border-2 border-teal-400 shadow-[0_0_0_999px_rgba(0,0,0,0.18)]" />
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
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-700 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-teal-600 disabled:opacity-50"
              >
                <Camera size={17} />
                Start Camera Scanner
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-50 px-4 py-2.5 text-sm font-bold text-rose-600 transition-colors hover:bg-rose-100"
              >
                <CameraOff size={17} />
                Stop Camera
              </button>
            )}
          </div>

          {/* Divider */}
          <div className="my-3.5 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-[11px] font-semibold text-slate-400">OR</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          {/* Upload Dropzone */}
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-5 py-6 text-center transition-colors hover:border-teal-400 hover:bg-teal-50/60">
            <div className="rounded-xl bg-white p-2.5 text-teal-600 shadow-sm">
              <Upload size={22} />
            </div>

            <span className="mt-2.5 text-xs font-bold text-slate-700">
              Upload QR Code Image
            </span>

            <span className="mt-0.5 text-[11px] text-slate-500">
              PNG, JPG, WEBP or any supported image format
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
          <div className="mt-auto flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <ShieldCheck size={14} className="text-teal-600" />
            <span>
              QR decoding runs locally in your browser. Camera & images are not
              uploaded.
            </span>
          </div>
        </section>

        {/* RIGHT BOX: Scan Result & Actions */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 xl:col-span-3">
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
            <div className="flex min-h-[240px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50/70 p-4">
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
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 transition-colors hover:text-teal-800"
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
                  <QrCode size={44} className="mx-auto text-slate-300" />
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
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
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
