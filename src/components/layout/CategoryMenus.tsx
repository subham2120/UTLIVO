"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ArrowRight,
  X,
  FileText,
  Image as ImageIcon,
  FileSpreadsheet,
  Type,
  Code2,
  Calculator,
  QrCode,
  Palette,
  Music,
  Video,
  Clock,
  FolderOpen,
} from "lucide-react";
import { categories } from "@/data/categories";

function createSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function getCategoryStyle(slug: string) {
  const s = slug.toLowerCase();
  if (s.includes("pdf")) {
    return {
      icon: <FileText size={16} className="text-rose-600" />,
      bg: "bg-rose-50 ring-rose-200/80",
      badge: "bg-rose-100 text-rose-700",
    };
  }
  if (s.includes("image") || s.includes("photo")) {
    return {
      icon: <ImageIcon size={16} className="text-blue-600" />,
      bg: "bg-blue-50 ring-blue-200/80",
      badge: "bg-blue-100 text-blue-700",
    };
  }
  if (s.includes("office") || s.includes("excel") || s.includes("doc")) {
    return {
      icon: <FileSpreadsheet size={16} className="text-emerald-600" />,
      bg: "bg-emerald-50 ring-emerald-200/80",
      badge: "bg-emerald-100 text-emerald-700",
    };
  }
  if (s.includes("text") || s.includes("write")) {
    return {
      icon: <Type size={16} className="text-cyan-600" />,
      bg: "bg-cyan-50 ring-cyan-200/80",
      badge: "bg-cyan-100 text-cyan-700",
    };
  }
  if (s.includes("dev") || s.includes("code") || s.includes("web")) {
    return {
      icon: <Code2 size={16} className="text-violet-600" />,
      bg: "bg-violet-50 ring-violet-200/80",
      badge: "bg-violet-100 text-violet-700",
    };
  }
  if (s.includes("calc") || s.includes("math")) {
    return {
      icon: <Calculator size={16} className="text-amber-600" />,
      bg: "bg-amber-50 ring-amber-200/80",
      badge: "bg-amber-100 text-amber-700",
    };
  }
  if (s.includes("qr") || s.includes("barcode")) {
    return {
      icon: <QrCode size={16} className="text-indigo-600" />,
      bg: "bg-indigo-50 ring-indigo-200/80",
      badge: "bg-indigo-100 text-indigo-700",
    };
  }
  if (s.includes("color") || s.includes("design")) {
    return {
      icon: <Palette size={16} className="text-pink-600" />,
      bg: "bg-pink-50 ring-pink-200/80",
      badge: "bg-pink-100 text-pink-700",
    };
  }
  if (s.includes("audio") || s.includes("music")) {
    return {
      icon: <Music size={16} className="text-orange-600" />,
      bg: "bg-orange-50 ring-orange-200/80",
      badge: "bg-orange-100 text-orange-700",
    };
  }
  if (s.includes("video")) {
    return {
      icon: <Video size={16} className="text-red-600" />,
      bg: "bg-red-50 ring-red-200/80",
      badge: "bg-red-100 text-red-700",
    };
  }
  if (s.includes("everyday") || s.includes("util")) {
    return {
      icon: <Clock size={16} className="text-sky-600" />,
      bg: "bg-sky-50 ring-sky-200/80",
      badge: "bg-sky-100 text-sky-700",
    };
  }
  return {
    icon: <FolderOpen size={16} className="text-teal-600" />,
    bg: "bg-teal-50 ring-teal-200/80",
    badge: "bg-teal-100 text-teal-700",
  };
}


export function DesktopCategoryMenu({ onClose }: { onClose: () => void }) {
  const [hoveredCatSlug, setHoveredCatSlug] = useState<string | null>(null);
  return (
    <>
      <div className="absolute left-1/2 top-full z-50 w-[min(94vw,820px)] -translate-x-1/2 pt-2.5">
                  <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xl shadow-slate-900/5 ring-1 ring-slate-100">
                    <div className="h-0.5 w-full bg-gradient-to-r from-teal-200 via-cyan-200 to-emerald-200" />

                    <div className="p-3">
                      <div className="mb-2 flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                          Categories — hover to view tools
                        </span>
                        <Link
                          href="/tools"
                          onClick={onClose}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-600 hover:underline"
                        >
                          View all tools
                          <ArrowRight size={12} />
                        </Link>
                      </div>

                      <div className="grid max-h-[70vh] grid-cols-2 items-start gap-2 overflow-y-auto lg:grid-cols-3">
                        {categories.map((category) => {
                          const style = getCategoryStyle(category.slug);
                          const isHovered = hoveredCatSlug === category.slug;

                          return (
                            <div
                              key={category.slug}
                              onMouseEnter={() =>
                                setHoveredCatSlug(category.slug)
                              }
                              onMouseLeave={() => setHoveredCatSlug(null)}
                              className={`rounded-xl border transition-all duration-150 ${
                                isHovered
                                  ? "border-teal-200 bg-teal-50/40 shadow-sm"
                                  : "border-slate-100 bg-white hover:border-slate-200"
                              }`}
                            >
                              <Link
                                href={`/${category.slug}`}
                                onClick={onClose}
                                className="flex items-center justify-between gap-2 px-2.5 py-2"
                              >
                                <span className="flex min-w-0 items-center gap-2">
                                  <span
                                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ring-1 ${style.bg}`}
                                  >
                                    {style.icon}
                                  </span>
                                  <span className="truncate text-xs font-bold text-slate-800">
                                    {category.name}
                                  </span>
                                </span>

                                <span className="flex shrink-0 items-center gap-1">
                                  <span
                                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${style.badge}`}
                                  >
                                    {category.tools.length}
                                  </span>
                                  <ChevronDown
                                    size={13}
                                    className={`transition-transform duration-150 ${
                                      isHovered
                                        ? "rotate-180 text-teal-600"
                                        : "text-slate-300"
                                    }`}
                                  />
                                </span>
                              </Link>

                              {isHovered && (
                                <div className="border-t border-slate-100 px-1.5 pb-2 pt-1">
                                  <div className="flex max-h-48 flex-col gap-0.5 overflow-y-auto">
                                    {category.tools.map((tool) => (
                                      <Link
                                        key={tool}
                                        href={`/${category.slug}/${createSlug(
                                          tool
                                        )}`}
                                        onClick={onClose}
                                        className="group flex items-center justify-between rounded-lg px-2 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:bg-white hover:text-teal-700 hover:shadow-sm"
                                      >
                                        <span className="truncate">{tool}</span>
                                        <ArrowRight
                                          size={11}
                                          className="shrink-0 -translate-x-1 text-teal-600 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100"
                                        />
                                      </Link>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
    </>
  );
}

export function MobileCategorySheet({ onClose }: { onClose: () => void }) {
  const [mobileActiveCat, setMobileActiveCat] = useState<string | null>(null);
  return (
    <>
      <div className="fixed inset-0 z-[60] md:hidden">
          {/* Backdrop */}
          <div
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/30 backdrop-blur-[2px] transition-opacity"
          />

          {/* Slide-up Sheet */}
          <div className="absolute bottom-0 left-0 right-0 flex max-h-[78vh] flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl">
            {/* Drag Handle */}
            <div className="flex justify-center pb-1 pt-2.5">
              <div className="h-1.5 w-10 rounded-full bg-slate-200" />
            </div>

            {/* Sheet Header */}
            <div className="flex items-center justify-between border-b border-slate-100 px-4 pb-3 pt-1">
              <div>
                <h2 className="text-base font-extrabold text-slate-800">
                  All Categories
                </h2>
                <p className="text-[11px] text-slate-500">
                  {categories.length} categories · tap any to view tools
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close categories"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition-colors hover:bg-slate-200"
              >
                <X size={18} />
              </button>
            </div>

            {/* Scrollable Categories List */}
            <div className="flex-1 overflow-y-auto px-3 py-3 pb-24">
              <div className="space-y-2">
                {categories.map((category) => {
                  const style = getCategoryStyle(category.slug);
                  const isOpen = mobileActiveCat === category.slug;

                  return (
                    <div
                      key={category.slug}
                      className={`overflow-hidden rounded-2xl border transition-all ${
                        isOpen
                          ? "border-teal-200 bg-teal-50/30 shadow-sm"
                          : "border-slate-100 bg-white"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setMobileActiveCat(isOpen ? null : category.slug)
                        }
                        className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left"
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ${style.bg}`}
                          >
                            {style.icon}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-bold text-slate-800">
                              {category.name}
                            </span>
                            <span className="block truncate text-[11px] text-slate-400">
                              {category.tools.length} tools
                            </span>
                          </span>
                        </span>

                        <span className="flex shrink-0 items-center gap-2">
                          <ChevronDown
                            size={17}
                            className={`transition-transform duration-200 ${
                              isOpen
                                ? "rotate-180 text-teal-600"
                                : "text-slate-400"
                            }`}
                          />
                        </span>
                      </button>

                      {/* Expanded Tools Grid */}
                      {isOpen && (
                        <div className="border-t border-slate-100 px-2.5 pb-3 pt-2">
                          <div className="grid grid-cols-2 gap-1.5">
                            {category.tools.map((tool) => (
                              <Link
                                key={tool}
                                href={`/${category.slug}/${createSlug(tool)}`}
                                onClick={onClose}
                                className="flex items-center justify-between gap-1 rounded-xl bg-white px-2.5 py-2 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200/80 transition-colors active:bg-teal-50 active:text-teal-700"
                              >
                                <span className="truncate">{tool}</span>
                                <ArrowRight
                                  size={11}
                                  className="shrink-0 text-teal-500"
                                />
                              </Link>
                            ))}
                          </div>

                          <Link
                            href={`/${category.slug}`}
                            onClick={onClose}
                            className="mt-2 flex items-center justify-center gap-1 rounded-lg bg-teal-50 py-1.5 text-[11px] font-bold text-teal-700"
                          >
                            Open {category.name} page
                            <ArrowRight size={12} />
                          </Link>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
    </>
  );
}
