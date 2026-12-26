"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  Wifi,
  ShieldCheck,
  Download,
  Copy,
  RotateCcw,
  Eye,
  EyeOff,
  LockKeyhole,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

type SecurityType = "WPA" | "WEP" | "nopass";

function escapeWifiValue(value: string): string {
  return value.replace(/([\\;,:"])/g, "\\$1");
}

function createWifiPayload(
  ssid: string,
  password: string,
  security: SecurityType,
  hidden: boolean
): string {
  const parts = [`T:${security}`, `S:${escapeWifiValue(ssid)}`];

  if (security !== "nopass") {
    parts.push(`P:${escapeWifiValue(password)}`);
  }

  if (hidden) {
    parts.push("H:true");
  }

  return `WIFI:${parts.join(";")};;`;
}

export default function WiFiQRGeneratorWorkspace() {
  const [ssid, setSsid] = useState("");
  const [password, setPassword] = useState("");
  const [security, setSecurity] = useState<SecurityType>("WPA");
  const [hidden, setHidden] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [qrImage, setQrImage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const generateQR = async () => {
      if (!ssid.trim()) {
        setQrImage("");
        setError("");
        setLoading(false);
        return;
      }

      if (security !== "nopass" && !password) {
        setQrImage("");
        setError("");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const payload = createWifiPayload(ssid, password, security, hidden);

        const dataUrl = await QRCode.toDataURL(payload, {
          type: "image/png",
          width: 400,
          margin: 4,
          errorCorrectionLevel: "M",
          color: {
            dark: "#1E293B",
            light: "#FFFFFF",
          },
        });

        if (!cancelled) {
          setQrImage(dataUrl);
        }
      } catch {
        if (!cancelled) {
          setQrImage("");
          setError("Unable to generate Wi-Fi QR code. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    generateQR();

    return () => {
      cancelled = true;
    };
  }, [ssid, password, security, hidden]);

  const isValid =
    ssid.trim().length > 0 && (security === "nopass" || password.length > 0);

  const handleReset = () => {
    setSsid("");
    setPassword("");
    setSecurity("WPA");
    setHidden(false);
    setShowPassword(false);
    setCopied(false);
    setError("");
  };

  const handleDownload = () => {
    if (!qrImage) return;

    const link = document.createElement("a");
    link.href = qrImage;
    link.download = "ezlivo-wifi-qr.png";
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleCopy = async () => {
    if (!isValid) return;

    try {
      const payload = createWifiPayload(ssid, password, security, hidden);
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      setError("");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Unable to copy Wi-Fi QR data. Please try again.");
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
      {/* Mobile-first 2-box grid — zero inner scrolling */}
      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT BOX: Wi-Fi Network Details */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5 lg:col-span-8 xl:col-span-9">
          {/* Header */}
          <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3 sm:mb-4">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                Wi-Fi Network Details
              </h2>
              <p className="text-[11px] text-slate-500 sm:text-xs">
                Enter the same network name and password used by your router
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
            {/* SSID & Security Type */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="wifi-ssid"
                  className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                >
                  Wi-Fi Network Name (SSID)
                </label>

                <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3 focus-within:border-teal-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-teal-50">
                  <Wifi size={16} className="shrink-0 text-slate-400" />
                  <input
                    id="wifi-ssid"
                    type="text"
                    value={ssid}
                    maxLength={100}
                    onChange={(e) => {
                      setSsid(e.target.value);
                      setCopied(false);
                    }}
                    placeholder="Example: MyHomeWiFi"
                    className="w-full bg-transparent py-2.5 text-sm text-slate-800 outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="wifi-security"
                  className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                >
                  Security Type
                </label>

                <select
                  id="wifi-security"
                  value={security}
                  onChange={(e) => {
                    setSecurity(e.target.value as SecurityType);
                    setPassword("");
                    setCopied(false);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500"
                >
                  <option value="WPA">WPA / WPA2 / WPA3</option>
                  <option value="WEP">WEP</option>
                  <option value="nopass">No Password (Open Network)</option>
                </select>
              </div>
            </div>

            {/* Password */}
            {security !== "nopass" && (
              <div>
                <label
                  htmlFor="wifi-password"
                  className="mb-1.5 block text-[11px] font-semibold text-slate-700"
                >
                  Wi-Fi Password
                </label>

                <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3 focus-within:border-teal-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-teal-50">
                  <LockKeyhole size={16} className="shrink-0 text-slate-400" />

                  <input
                    id="wifi-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    maxLength={200}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setCopied(false);
                    }}
                    placeholder="Enter Wi-Fi password"
                    className="w-full bg-transparent py-2.5 text-sm text-slate-800 outline-none"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    className="shrink-0 p-1 text-slate-400 hover:text-slate-700"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>
            )}

            {/* Hidden Network */}
            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/50 p-3 transition hover:bg-slate-50">
              <input
                type="checkbox"
                checked={hidden}
                onChange={(e) => {
                  setHidden(e.target.checked);
                  setCopied(false);
                }}
                className="mt-0.5 h-4 w-4 accent-teal-600"
              />

              <span>
                <span className="block text-xs font-semibold text-slate-700">
                  Hidden Wi-Fi Network
                </span>
                <span className="mt-0.5 block text-[11px] text-slate-500">
                  Enable this when your router does not broadcast its network
                  name.
                </span>
              </span>
            </label>

            {/* Compact 3-Column Network Summary */}
            <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 text-center">
              <div className="px-2">
                <p className="text-[10px] text-slate-400">Network</p>
                <p className="truncate text-xs font-bold text-slate-800">
                  {ssid.trim() || "—"}
                </p>
              </div>
              <div className="px-2">
                <p className="text-[10px] text-slate-400">Security</p>
                <p className="text-xs font-bold text-slate-800">
                  {security === "nopass" ? "Open" : security}
                </p>
              </div>
              <div className="px-2">
                <p className="text-[10px] text-slate-400">Visibility</p>
                <p className="text-xs font-bold text-slate-800">
                  {hidden ? "Hidden" : "Visible"}
                </p>
              </div>
            </div>

            {!ssid.trim() && (
              <p className="text-xs text-amber-700">
                Enter your Wi-Fi network name to generate a QR code.
              </p>
            )}

            {ssid.trim() && security !== "nopass" && !password && (
              <p className="text-xs text-amber-700">
                Enter your Wi-Fi password to generate a secured network QR code.
              </p>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700"
              >
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Privacy Footer */}
          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-center text-[11px] text-slate-500 lg:mt-auto">
            <ShieldCheck size={14} className="shrink-0 text-teal-600" />
            <span>
              QR generation happens locally. Your password is not uploaded.
            </span>
          </div>
        </section>

        {/* RIGHT BOX: Wi-Fi QR Preview & Actions */}
        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:col-span-4 xl:col-span-3">
          <div className="space-y-3">
            {/* Title */}
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <Wifi size={17} className="text-teal-600" />
                Wi-Fi QR Generator
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Scan with a phone camera to connect
              </p>
            </div>

            {/* Preview Box */}
            <div className="flex min-h-[220px] items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 sm:min-h-[240px]">
              {loading ? (
                <div className="text-center">
                  <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-teal-600" />
                  <p className="mt-2.5 text-xs text-slate-500">
                    Generating QR code...
                  </p>
                </div>
              ) : qrImage ? (
                <div className="text-center">
                  <img
                    src={qrImage}
                    alt="Wi-Fi connection QR code"
                    className="mx-auto h-auto w-full max-w-[210px] rounded-lg bg-white p-2 shadow-sm"
                  />

                  <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-700">
                    <CheckCircle2 size={13} />
                    QR Code Ready
                  </div>
                </div>
              ) : (
                <div className="text-center">
                  <Wifi size={48} className="mx-auto text-slate-300" />
                  <p className="mt-2.5 text-xs font-semibold text-slate-500">
                    Your QR code will appear here
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Fill in your network details first.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="mt-4 space-y-2">
            <button
              type="button"
              onClick={handleDownload}
              disabled={!qrImage || loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              <Download size={16} />
              Download QR PNG
            </button>

            <button
              type="button"
              onClick={handleCopy}
              disabled={!isValid}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Copy size={14} />
              {copied ? "Copied!" : "Copy Wi-Fi QR Data"}
            </button>

            <p className="pt-0.5 text-center text-[10px] leading-relaxed text-slate-400">
              Share carefully — anyone who scans it can join your network.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
