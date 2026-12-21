"use client";

import { useState } from "react";
import {
  KeyRound,
  Copy,
  Download,
  Trash2,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Clock3,
  FileJson,
  Code2,
} from "lucide-react";

interface DecodedJWT {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signaturePresent: boolean;
  algorithm: string;
}

const MAX_TOKEN_LENGTH = 1000000;

function decodeBase64Url(segment: string): string {
  if (!segment || !/^[A-Za-z0-9_-]+$/.test(segment)) {
    throw new Error("Invalid Base64URL segment.");
  }

  let normalized = segment.replace(/-/g, "+").replace(/_/g, "/");

  if (normalized.length % 4 === 1) {
    throw new Error("Invalid Base64URL length.");
  }

  normalized += "=".repeat((4 - (normalized.length % 4)) % 4);

  let binary: string;

  try {
    binary = atob(normalized);
  } catch {
    throw new Error("Unable to decode the JWT segment.");
  }

  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index++) {
    bytes[index] = binary.charCodeAt(index);
  }

  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error("JWT segment contains invalid UTF-8 data.");
  }
}

function decodeJWTSegment(segment: string): Record<string, unknown> {
  const decoded = decodeBase64Url(segment);
  const parsed: unknown = JSON.parse(decoded);

  if (
    parsed === null ||
    typeof parsed !== "object" ||
    Array.isArray(parsed)
  ) {
    throw new Error("JWT Header and Payload must be JSON objects.");
  }

  return parsed as Record<string, unknown>;
}

function decodeJWT(token: string): DecodedJWT {
  const trimmed = token.trim();

  if (!trimmed) {
    throw new Error("Please enter a JWT token first.");
  }

  if (trimmed.length > MAX_TOKEN_LENGTH) {
    throw new Error("Token is too large. Maximum size is 1 MB.");
  }

  const parts = trimmed.split(".");

  if (parts.length !== 3) {
    throw new Error(
      "Invalid JWT format. A compact JWT must contain three segments separated by dots."
    );
  }

  const [headerSegment, payloadSegment, signatureSegment] = parts;

  const header = decodeJWTSegment(headerSegment);
  const payload = decodeJWTSegment(payloadSegment);

  if (signatureSegment && !/^[A-Za-z0-9_-]+$/.test(signatureSegment)) {
    throw new Error("JWT signature segment has an invalid format.");
  }

  return {
    header,
    payload,
    signaturePresent: signatureSegment.length > 0,
    algorithm:
      typeof header.alg === "string" ? header.alg : "Not specified",
  };
}

function getTimestamp(value: unknown): Date | null {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return null;
  }

  const date = new Date(value * 1000);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatTimestamp(value: unknown): string {
  const date = getTimestamp(value);
  if (!date) return "—";
  return date.toLocaleString();
}

function getTokenTimeStatus(payload: Record<string, unknown>): {
  label: string;
  expired: boolean;
  notActive: boolean;
} {
  const now = Date.now();
  const expiresAt = getTimestamp(payload.exp);
  const activeFrom = getTimestamp(payload.nbf);

  if (expiresAt && expiresAt.getTime() <= now) {
    return { label: "Expired", expired: true, notActive: false };
  }

  if (activeFrom && activeFrom.getTime() > now) {
    return { label: "Not Active Yet", expired: false, notActive: true };
  }

  return { label: "Time Claims OK", expired: false, notActive: false };
}

function displayClaim(value: unknown): string {
  if (value === undefined || value === null) return "—";
  if (Array.isArray(value)) return value.map(String).join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export default function JWTDecoderWorkspace() {
  const [token, setToken] = useState("");
  const [decoded, setDecoded] = useState<DecodedJWT | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const tokenParts = token.trim() ? token.trim().split(".") : [];
  const hasThreeParts = tokenParts.length === 3;

  const timeStatus = decoded ? getTokenTimeStatus(decoded.payload) : null;

  const handleDecode = () => {
    try {
      const result = decodeJWT(token);
      setDecoded(result);
      setError("");
      setSuccess("JWT decoded successfully.");
    } catch (err) {
      setDecoded(null);
      setSuccess("");
      setError(
        err instanceof Error ? err.message : "Unable to decode this JWT."
      );
    }
  };

  const clearWorkspace = () => {
    setToken("");
    setDecoded(null);
    setError("");
    setSuccess("");
  };

  const copyText = async (content: string, label: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setError("");
      setSuccess(`${label} copied.`);
    } catch {
      setError("Clipboard access failed. Please copy manually.");
    }
  };

  const copyDecoded = async () => {
    if (!decoded) return;
    const report = JSON.stringify(
      {
        header: decoded.header,
        payload: decoded.payload,
        signaturePresent: decoded.signaturePresent,
        signatureVerified: false,
      },
      null,
      2
    );
    await copyText(report, "Decoded JWT");
  };

  const downloadDecoded = () => {
    if (!decoded) return;

    try {
      const report = {
        header: decoded.header,
        payload: decoded.payload,
        signaturePresent: decoded.signaturePresent,
        signatureVerified: false,
        note: "Decoded only. Signature and issuer have not been verified.",
      };

      const blob = new Blob(["\uFEFF", JSON.stringify(report, null, 2)], {
        type: "application/json;charset=utf-8",
      });

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "utlivo-jwt-decoded.json";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      setError("");
      setSuccess("JSON report downloaded.");
    } catch {
      setError("Unable to download the report.");
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-11rem)] lg:grid-cols-12">
        {/* LEFT BOX: Clean Token Input + Decoded Cards */}
        <section className="flex min-h-[500px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-8 lg:h-full xl:col-span-9">
          {/* Header */}
          <div className="mb-3 flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-800">
                JWT Token Inspector
              </h2>
              <p className="text-xs text-slate-500">
                Paste a token to inspect its Header and Payload JSON
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {decoded && (
                <>
                  <button
                    type="button"
                    onClick={copyDecoded}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
                  >
                    <Copy size={13} />
                    Copy All
                  </button>
                  <button
                    type="button"
                    onClick={downloadDecoded}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600"
                  >
                    <Download size={13} />
                    Download
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={clearWorkspace}
                disabled={!token && !decoded}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
              >
                <Trash2 size={13} />
                Clear
              </button>
            </div>
          </div>

          {/* Token Input Area */}
          <div className="shrink-0">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold">
                <span className="rounded bg-rose-50 px-1.5 py-0.5 text-rose-600">
                  Header
                </span>
                <span className="text-slate-300">.</span>
                <span className="rounded bg-violet-50 px-1.5 py-0.5 text-violet-600">
                  Payload
                </span>
                <span className="text-slate-300">.</span>
                <span className="rounded bg-sky-50 px-1.5 py-0.5 text-sky-600">
                  Signature
                </span>
              </div>

              <span
                className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                  !token.trim()
                    ? "bg-slate-100 text-slate-500"
                    : hasThreeParts
                      ? "bg-teal-50 text-teal-700"
                      : "bg-rose-50 text-rose-600"
                }`}
              >
                {!token.trim()
                  ? "EMPTY"
                  : hasThreeParts
                    ? "3 SEGMENTS"
                    : "INVALID FORMAT"}
              </span>
            </div>

            <textarea
              value={token}
              onChange={(event) => {
                setToken(event.target.value);
                setDecoded(null);
                setError("");
                setSuccess("");
              }}
              placeholder={
                "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IlVUTElWTyJ9.signature"
              }
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              className="h-[110px] w-full resize-none rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 font-mono text-xs leading-5 text-slate-700 outline-none transition-colors placeholder:text-slate-400 focus:border-teal-400 focus:bg-white focus:ring-2 focus:ring-teal-50"
            />
          </div>

          {/* Decoded JSON Output Cards */}
          <div className="mt-4 grid min-h-[180px] flex-1 grid-cols-1 gap-3 overflow-hidden md:grid-cols-2">
            {/* HEADER CARD */}
            <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50/40">
              <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-3.5 py-2">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-rose-500" />
                  <span className="text-xs font-bold text-slate-700">
                    Header
                  </span>
                </div>
                {decoded && (
                  <button
                    type="button"
                    onClick={() =>
                      copyText(JSON.stringify(decoded.header, null, 2), "Header")
                    }
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-teal-700"
                  >
                    <Copy size={11} />
                    Copy
                  </button>
                )}
              </div>

              {decoded ? (
                <pre className="flex-1 overflow-auto whitespace-pre-wrap break-words p-3.5 font-mono text-xs leading-6 text-slate-700">
                  {JSON.stringify(decoded.header, null, 2)}
                </pre>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center p-4 text-center">
                  <FileJson size={22} className="mb-1.5 text-slate-300" />
                  <p className="text-[11px] font-medium text-slate-400">
                    Algorithm & token type
                  </p>
                </div>
              )}
            </div>

            {/* PAYLOAD CARD */}
            <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50/40">
              <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-3.5 py-2">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-violet-500" />
                  <span className="text-xs font-bold text-slate-700">
                    Payload
                  </span>
                </div>
                {decoded && (
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        JSON.stringify(decoded.payload, null, 2),
                        "Payload"
                      )
                    }
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-teal-700"
                  >
                    <Copy size={11} />
                    Copy
                  </button>
                )}
              </div>

              {decoded ? (
                <pre className="flex-1 overflow-auto whitespace-pre-wrap break-words p-3.5 font-mono text-xs leading-6 text-slate-700">
                  {JSON.stringify(decoded.payload, null, 2)}
                </pre>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center p-4 text-center">
                  <FileJson size={22} className="mb-1.5 text-slate-300" />
                  <p className="text-[11px] font-medium text-slate-400">
                    Claims & user data
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Privacy Footer */}
          <div className="mt-3 flex shrink-0 items-center justify-center gap-1.5 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
            <ShieldCheck size={14} className="text-teal-600" />
            Decoding runs 100% locally in your browser. Nothing is uploaded.
          </div>
        </section>

        {/* RIGHT BOX: Balanced Zero-Scroll Summary Panel */}
        <aside className="flex flex-col justify-between overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
          <div className="space-y-3">
            {/* Title */}
            <div className="border-b border-slate-100 pb-2.5">
              <h1 className="flex items-center gap-1.5 text-base font-bold text-slate-800">
                <KeyRound size={17} className="text-teal-600" />
                JWT Decoder
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Inspect structure & registered claims
              </p>
            </div>

            {/* Token Details (Always visible so panel stays balanced) */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                <Code2 size={13} className="text-teal-600" />
                Token Overview
              </p>

              <div className="grid grid-cols-2 gap-1.5">
                <div className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5">
                  <p className="text-[9px] text-slate-400">Algorithm</p>
                  <p className="truncate text-xs font-bold text-slate-800">
                    {decoded ? decoded.algorithm : "—"}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5">
                  <p className="text-[9px] text-slate-400">Type</p>
                  <p className="truncate text-xs font-bold text-slate-800">
                    {decoded ? displayClaim(decoded.header.typ) : "—"}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5">
                  <p className="text-[9px] text-slate-400">Signature</p>
                  <p className="truncate text-xs font-bold text-slate-800">
                    {decoded
                      ? decoded.signaturePresent
                        ? "Present"
                        : "Missing"
                      : "—"}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5">
                  <p className="text-[9px] text-slate-400">Issuer</p>
                  <p
                    className="truncate text-xs font-bold text-slate-800"
                    title={decoded ? displayClaim(decoded.payload.iss) : ""}
                  >
                    {decoded ? displayClaim(decoded.payload.iss) : "—"}
                  </p>
                </div>
              </div>
            </div>

            {/* Time Claims */}
            <div className="rounded-xl border border-slate-200 p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                  <Clock3 size={13} className="text-teal-600" />
                  Time Claims
                </span>
                {timeStatus && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold ${
                      timeStatus.expired || timeStatus.notActive
                        ? "bg-rose-50 text-rose-600"
                        : "bg-teal-50 text-teal-700"
                    }`}
                  >
                    {timeStatus.label}
                  </span>
                )}
              </div>

              <div className="space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Issued (iat)</span>
                  <span className="truncate font-semibold text-slate-700">
                    {decoded ? formatTimestamp(decoded.payload.iat) : "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Expires (exp)</span>
                  <span className="truncate font-semibold text-slate-700">
                    {decoded ? formatTimestamp(decoded.payload.exp) : "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Not Before (nbf)</span>
                  <span className="truncate font-semibold text-slate-700">
                    {decoded ? formatTimestamp(decoded.payload.nbf) : "—"}
                  </span>
                </div>
              </div>
            </div>

            {/* Warning Notice */}
            <div className="flex items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-2">
              <AlertTriangle
                size={14}
                className="mt-0.5 shrink-0 text-amber-600"
              />
              <p className="text-[10px] leading-relaxed text-amber-800">
                Signature is not verified. Decoding only makes the token
                readable.
              </p>
            </div>

            {/* Alerts */}
            {error && (
              <p
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] text-rose-600"
              >
                {error}
              </p>
            )}

            {success && (
              <p
                role="status"
                className="flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-[11px] text-teal-700"
              >
                <CheckCircle2 size={13} className="shrink-0" />
                {success}
              </p>
            )}
          </div>

          {/* Primary Action Button */}
          <div className="mt-3 space-y-1.5">
            <button
              type="button"
              onClick={handleDecode}
              disabled={!token.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              <KeyRound size={16} />
              Decode JWT
            </button>

            <p className="text-center text-[10px] text-slate-400">
              {token.length.toLocaleString()} characters · Max 1 MB
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
