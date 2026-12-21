"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Menu,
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

function getCategoryIcon(slug: string) {
  const s = slug.toLowerCase();
  if (s.includes("pdf")) return <FileText size={16} className="text-rose-500" />;
  if (s.includes("office") || s.includes("excel") || s.includes("doc")) {
    return <FileSpreadsheet size={16} className="text-emerald-600" />;
  }
  if (s.includes("image") || s.includes("photo")) {
    return <ImageIcon size={16} className="text-blue-500" />;
  }
  if (s.includes("dev") || s.includes("code") || s.includes("web")) {
    return <Code2 size={16} className="text-violet-500" />;
  }
  if (s.includes("calc") || s.includes("math")) {
    return <Calculator size={16} className="text-amber-500" />;
  }
  if (s.includes("text") || s.includes("write")) {
    return <Type size={16} className="text-cyan-600" />;
  }
  return <FolderOpen size={16} className="text-teal-600" />;
}

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [mobileCatOpen, setMobileCatOpen] = useState(false);

  return (
   <header className="sticky top-0 z-50 w-full border-b border-teal-200/80 bg-gradient-to-r from-teal-100/80 via-white/95 to-cyan-100/80 shadow-sm backdrop-blur-md">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link
          href="/"
          className="flex items-center gap-2.5"
          onClick={() => {
            setMenuOpen(false);
            setCategoriesOpen(false);
          }}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-700 text-teal-300 shadow-sm">
            <Wrench size={19} />
          </span>

          <span className="text-2xl font-extrabold tracking-tight text-slate-800">
            UTLIVO<span className="text-teal-600">.</span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-7 md:flex">
          <Link
            href="/"
            className="text-sm font-medium text-slate-600 transition-colors hover:text-teal-600"
          >
            Home
          </Link>

          <Link
            href="/tools"
            className="text-sm font-medium text-slate-600 transition-colors hover:text-teal-600"
          >
            All Tools
          </Link>

          {/* Categories Hover Mega-Menu */}
          <div
            className="relative"
            onMouseEnter={() => setCategoriesOpen(true)}
            onMouseLeave={() => setCategoriesOpen(false)}
          >
            <button
              type="button"
              onClick={() => setCategoriesOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1 py-2 text-sm font-medium transition-colors ${
                categoriesOpen
                  ? "text-teal-600"
                  : "text-slate-600 hover:text-teal-600"
              }`}
            >
              Categories
              <ChevronDown
                size={15}
                className={`transition-transform duration-200 ${
                  categoriesOpen ? "rotate-180 text-teal-600" : "text-slate-400"
                }`}
              />
            </button>

            {categoriesOpen && (
              <div className="absolute left-1/2 top-full z-50 w-[min(92vw,760px)] -translate-x-1/2 pt-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-200/70">
                  <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Browse All Categories & Tools
                    </span>
                    <Link
                      href="/tools"
                      onClick={() => setCategoriesOpen(false)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:text-slate-700"
                    >
                      View all tools
                      <ArrowRight size={13} />
                    </Link>
                  </div>

                  <div className="grid max-h-[65vh] grid-cols-1 gap-5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                    {categories.map((category) => (
                      <div key={category.slug} className="space-y-2">
                        <Link
                          href={`/${category.slug}`}
                          onClick={() => setCategoriesOpen(false)}
                          className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-bold text-slate-800 transition-colors hover:bg-teal-50 hover:text-teal-700"
                        >
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-50 ring-1 ring-slate-200/80">
                            {getCategoryIcon(category.slug)}
                          </span>
                          <span className="truncate">{category.name}</span>
                        </Link>

                        <div className="flex flex-col gap-0.5 pl-2">
                          {category.tools.map((tool) => (
                            <Link
                              key={tool}
                              href={`/${category.slug}/${createSlug(tool)}`}
                              onClick={() => setCategoriesOpen(false)}
                              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-teal-50 hover:text-teal-700"
                            >
                              {tool}
                            </Link>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <Link
            href="/about"
            className="text-sm font-medium text-slate-600 transition-colors hover:text-teal-600"
          >
            About
          </Link>
        </div>

        {/* Desktop CTA */}
        <div className="hidden md:block">
          <Link
            href="/tools"
            className="rounded-xl bg-slate-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-600"
          >
            Explore Tools
          </Link>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          className="rounded-lg p-2 text-slate-700 transition-colors hover:bg-teal-100/50 md:hidden"
        >
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </nav>

      {/* Mobile Navigation */}
      {menuOpen && (
        <div className="border-t border-teal-100 bg-gradient-to-b from-teal-50/60 to-white px-4 py-4 shadow-lg md:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-1.5">
            <Link
              href="/"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-teal-100/60 hover:text-teal-700"
            >
              Home
            </Link>

            <Link
              href="/tools"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-teal-100/60 hover:text-teal-700"
            >
              All Tools
            </Link>

            {/* Mobile Categories Accordion */}
            <div className="rounded-lg">
              <button
                type="button"
                onClick={() => setMobileCatOpen((prev) => !prev)}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-teal-100/60 hover:text-teal-700"
              >
                <span>Categories</span>
                <ChevronDown
                  size={16}
                  className={`transition-transform duration-200 ${
                    mobileCatOpen ? "rotate-180 text-teal-600" : "text-slate-400"
                  }`}
                />
              </button>

              {mobileCatOpen && (
                <div className="mt-1 space-y-3 rounded-xl border border-slate-200 bg-white p-3">
                  {categories.map((category) => (
                    <div key={category.slug} className="space-y-1">
                      <Link
                        href={`/${category.slug}`}
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 px-2 py-1 text-xs font-bold text-slate-800 hover:text-teal-600"
                      >
                        {getCategoryIcon(category.slug)}
                        <span>{category.name}</span>
                      </Link>
                      <div className="grid grid-cols-2 gap-1 pl-6">
                        {category.tools.map((tool) => (
                          <Link
                            key={tool}
                            href={`/${category.slug}/${createSlug(tool)}`}
                            onClick={() => setMenuOpen(false)}
                            className="truncate rounded-md px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-teal-50 hover:text-teal-700"
                          >
                            {tool}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Link
              href="/about"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-teal-100/60 hover:text-teal-700"
            >
              About
            </Link>

            <Link
              href="/tools"
              onClick={() => setMenuOpen(false)}
              className="mt-2 rounded-xl bg-slate-700 px-4 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-teal-600"
            >
              Explore Tools
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
