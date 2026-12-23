"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Wrench,
  ChevronDown,
  ArrowRight,
  Home,
  LayoutGrid,
  Info,
  FolderKanban,
} from "lucide-react";

type CategoryMenuModule = typeof import("./CategoryMenus");
let categoryMenusPromise: Promise<CategoryMenuModule> | null = null;

function loadCategoryMenus() {
  categoryMenusPromise ??= import("./CategoryMenus");
  return categoryMenusPromise;
}


export default function Navbar() {
  const pathname = usePathname();
  const [previousPathname, setPreviousPathname] = useState(pathname);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [categoryMenus, setCategoryMenus] = useState<CategoryMenuModule | null>(null);

  // Mobile bottom sheet state
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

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

  const openDesktopCategories = () => {
    setCategoriesOpen(true);
    void loadCategoryMenus().then(setCategoryMenus);
  };

  const toggleDesktopCategories = () => {
    if (!categoriesOpen) {
      void loadCategoryMenus().then(setCategoryMenus);
    }
    setCategoriesOpen((previous) => !previous);
  };

  const closeAllDesktop = () => {
    setCategoriesOpen(false);
  };

  const toggleMobileCategories = () => {
    const nextOpen = !mobileSheetOpen;
    if (nextOpen) {
      void loadCategoryMenus().then(setCategoryMenus);
    }
    setMobileSheetOpen(nextOpen);
  };

  const DesktopCategoryMenu = categoryMenus?.DesktopCategoryMenu;
  const MobileCategorySheet = categoryMenus?.MobileCategorySheet;

  const closeMobileSheet = () => {
    setMobileSheetOpen(false);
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
              onMouseEnter={openDesktopCategories}
              onMouseLeave={closeAllDesktop}
            >
              <button
                type="button"
                onClick={toggleDesktopCategories}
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

              {categoriesOpen && DesktopCategoryMenu && (
                <DesktopCategoryMenu onClose={closeAllDesktop} />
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
      {mobileSheetOpen && MobileCategorySheet && (
        <MobileCategorySheet onClose={closeMobileSheet} />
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
            onClick={toggleMobileCategories}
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
