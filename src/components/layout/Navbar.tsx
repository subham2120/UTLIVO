"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  X,
  Wrench,
  ChevronDown,
  FileText,
  FileSpreadsheet,
  Image as ImageIcon,
  FolderOpen,
  Code2,
  Calculator,
  Type,
  ArrowRight,
  QrCode,
  Palette,
  Music,
  Video,
  Clock,
  Home,
  LayoutGrid,
  Info,
  FolderKanban,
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

export default function Navbar() {
  const pathname = usePathname();
  const [previousPathname, setPreviousPathname] = useState(pathname);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [hoveredCatSlug, setHoveredCatSlug] = useState<string | null>(null);

  // Mobile bottom sheet state
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [mobileActiveCat, setMobileActiveCat] = useState<string | null>(null);

  if (pathname !== previousPathname) {
    setPreviousPathname(pathname);
    setMobileSheetOpen(false);
    setCategoriesOpen(false);
  }

  // Body scroll lock jab mobile bottom sheet khula ho
  useEffect(() => {
    if (mobileSheetOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileSheetOpen]);

  const closeAllDesktop = () => {
    setCategoriesOpen(false);
    setHoveredCatSlug(null);
  };

  const closeMobileSheet = () => {
    setMobileSheetOpen(false);
    setMobileActiveCat(null);
  };

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname?.startsWith(href);

  return (
    <>
      {/* TOP HEADER — Clean Light Color */}
      <header className="sticky top-0 z-50 w-full border-b border-slate-200/80 bg-white/90 shadow-sm shadow-slate-900/[0.03] backdrop-blur-md">
        <nav className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:h-16 sm:px-6 lg:px-8">
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center gap-2.5"
            onClick={() => {
              closeMobileSheet();
              closeAllDesktop();
            }}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-teal-600 ring-1 ring-teal-200/80 sm:h-9 sm:w-9">
              <Wrench size={18} />
            </span>

            <span className="text-xl font-extrabold tracking-tight text-slate-800 sm:text-2xl">
              UTLIVO<span className="text-teal-600">.</span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden items-center gap-2 md:flex">
            <Link
              href="/"
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                isActive("/")
                  ? "bg-teal-50 text-teal-700"
                  : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
              }`}
            >
              Home
            </Link>

            <Link
              href="/tools"
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                isActive("/tools")
                  ? "bg-teal-50 text-teal-700"
                  : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
              }`}
            >
              All Tools
            </Link>

            {/* Desktop Categories Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setCategoriesOpen(true)}
              onMouseLeave={closeAllDesktop}
            >
              <button
                type="button"
                onClick={() => setCategoriesOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                  categoriesOpen
                    ? "bg-teal-50 text-teal-700"
                    : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                }`}
              >
                Categories
                <ChevronDown
                  size={15}
                  className={`transition-transform duration-200 ${
                    categoriesOpen
                      ? "rotate-180 text-teal-600"
                      : "text-slate-400"
                  }`}
                />
              </button>

              {categoriesOpen && (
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
                          onClick={closeAllDesktop}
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
                                onClick={closeAllDesktop}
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
                                        onClick={closeAllDesktop}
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
              )}
            </div>

            <Link
              href="/about"
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                isActive("/about")
                  ? "bg-teal-50 text-teal-700"
                  : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
              }`}
            >
              About
            </Link>
          </div>

          {/* Desktop CTA */}
          <div className="hidden md:block">
            <Link
              href="/tools"
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-teal-600/15 transition-all hover:bg-teal-700"
            >
              Explore Tools
              <ArrowRight size={15} />
            </Link>
          </div>

          {/* Mobile Right Quick Action */}
          <Link
            href="/tools"
            className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-700 ring-1 ring-teal-200/80 transition-colors hover:bg-teal-100 md:hidden"
          >
            Tools
            <ArrowRight size={13} />
          </Link>
        </nav>
      </header>

      {/* MOBILE CATEGORIES BOTTOM SHEET */}
      {mobileSheetOpen && (
        <div className="fixed inset-0 z-[60] md:hidden">
          {/* Backdrop */}
          <div
            onClick={closeMobileSheet}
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
                onClick={closeMobileSheet}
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
                                onClick={closeMobileSheet}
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
                            onClick={closeMobileSheet}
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
      )}

      {/* MOBILE FIXED BOTTOM NAVIGATION BAR — Light & Clean */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-[55] border-t border-slate-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(15,23,42,0.04)] backdrop-blur-md md:hidden"
      >
        <div className="grid h-16 grid-cols-4 items-center px-2">
          <Link
            href="/"
            onClick={closeMobileSheet}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition-colors ${
              isActive("/") && !mobileSheetOpen
                ? "text-teal-600"
                : "text-slate-500 hover:text-teal-600"
            }`}
          >
            <Home
              size={20}
              className={
                isActive("/") && !mobileSheetOpen ? "stroke-[2.5]" : ""
              }
            />
            <span className="text-[10px] font-bold">Home</span>
          </Link>

          <Link
            href="/tools"
            onClick={closeMobileSheet}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition-colors ${
              isActive("/tools") && !mobileSheetOpen
                ? "text-teal-600"
                : "text-slate-500 hover:text-teal-600"
            }`}
          >
            <LayoutGrid
              size={20}
              className={
                isActive("/tools") && !mobileSheetOpen ? "stroke-[2.5]" : ""
              }
            />
            <span className="text-[10px] font-bold">Tools</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileSheetOpen((prev) => !prev)}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition-colors ${
              mobileSheetOpen
                ? "text-teal-600"
                : "text-slate-500 hover:text-teal-600"
            }`}
          >
            <FolderKanban
              size={20}
              className={mobileSheetOpen ? "stroke-[2.5]" : ""}
            />
            <span className="text-[10px] font-bold">Categories</span>
          </button>

          <Link
            href="/about"
            onClick={closeMobileSheet}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition-colors ${
              isActive("/about") && !mobileSheetOpen
                ? "text-teal-600"
                : "text-slate-500 hover:text-teal-600"
            }`}
          >
            <Info
              size={20}
              className={
                isActive("/about") && !mobileSheetOpen ? "stroke-[2.5]" : ""
              }
            />
            <span className="text-[10px] font-bold">About</span>
          </Link>
        </div>
      </nav>
    </>
  );
}
