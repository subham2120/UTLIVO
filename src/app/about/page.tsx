import type { Metadata } from "next";
import Link from "next/link";
import {
  Wrench,
  ShieldCheck,
  Zap,
  Laptop,
  Heart,
  FileText,
  Image,
  Files,
  ArrowRight,
  CheckCircle2,
  LockKeyhole,
  Sparkles,
  Globe,
} from "lucide-react";

export const metadata: Metadata = {
  title: "About UTLIVO | All Your Tools. One Simple Place.",
  description:
    "Discover UTLIVO — a fast, browser-first online utility platform built to simplify everyday PDF, image, office, and developer tasks.",
};

const highlights = [
  { label: "Tool Categories", value: "12+" },
  { label: "Processing", value: "Browser-First" },
  { label: "Account Needed", value: "None" },
];

const features = [
  {
    icon: Zap,
    title: "Fast & Clutter-Free",
    description:
      "No pop-ups, no confusing menus, and no extra steps. Open a tool, drop your file, adjust settings, and download in seconds.",
    iconBg: "bg-teal-50 text-teal-600 ring-teal-200/70",
  },
  {
    icon: ShieldCheck,
    title: "Privacy by Design",
    description:
      "Most tools run directly inside your browser using local processing, so your documents and images stay on your device.",
    iconBg: "bg-cyan-50 text-cyan-600 ring-cyan-200/70",
  },
  {
    icon: Laptop,
    title: "Works Everywhere",
    description:
      "Whether you are on a laptop, tablet, or phone, UTLIVO runs right in your browser with zero software installation.",
    iconBg: "bg-emerald-50 text-emerald-600 ring-emerald-200/70",
  },
];

const categories = [
  {
    icon: FileText,
    name: "PDF Tools",
    description: "Merge, split, compress, rotate, protect and convert PDFs.",
    href: "/pdf",
    cardBg: "bg-rose-50/50 border-rose-100 hover:border-rose-300",
    iconColor: "text-rose-600",
  },
  {
    icon: Image,
    name: "Image Tools",
    description: "Compress, resize, crop and convert JPG, PNG & WebP.",
    href: "/image",
    cardBg: "bg-violet-50/50 border-violet-100 hover:border-violet-300",
    iconColor: "text-violet-600",
  },
  {
    icon: Files,
    name: "Office Tools",
    description: "Convert cleanly between Word, Excel, CSV and TXT.",
    href: "/office",
    cardBg: "bg-blue-50/50 border-blue-100 hover:border-blue-300",
    iconColor: "text-blue-600",
  },
];

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
            {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">
        <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-teal-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 top-8 h-72 w-72 rounded-full bg-cyan-200/40 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-1/2 h-40 w-96 -translate-x-1/2 rounded-full bg-emerald-100/40 blur-3xl" />

        <div className="relative mx-auto max-w-5xl px-4 py-10 text-center sm:px-6 sm:py-12 lg:px-8">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-teal-200 bg-gradient-to-r from-teal-50 to-cyan-50 px-3.5 py-1 text-xs font-bold tracking-wider text-teal-700">
            <Sparkles size={13} />
            ABOUT UTLIVO
          </div>

          <h1 className="mx-auto max-w-3xl text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Everyday tools, made{" "}
            <span className="bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
              simple.
            </span>
          </h1>

          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base sm:leading-7">
            <strong>All Your Tools. One Simple Place.</strong> UTLIVO brings
            fast, reliable, and privacy-focused utilities together so you can
            get digital work done without jumping between ten different tabs.
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/tools"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-teal-600/20 transition hover:from-teal-700 hover:to-cyan-700"
            >
              Explore All Tools
              <ArrowRight size={17} />
            </Link>

            <Link
              href="/"
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-teal-300 hover:text-teal-700"
            >
              Back to Home
            </Link>
          </div>

          {/* Quick Stats Strip */}
          <div className="mx-auto mt-8 grid max-w-2xl grid-cols-3 divide-x divide-slate-200 rounded-2xl border border-slate-200/80 bg-white/80 py-3.5 shadow-sm backdrop-blur-sm">
            {highlights.map((item) => (
              <div key={item.label} className="px-3">
                <p className="text-lg font-extrabold text-slate-800 sm:text-xl">
                  {item.value}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-slate-500 sm:text-xs">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Our Story */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="mb-2.5 text-xs font-bold uppercase tracking-[0.2em] text-teal-600">
              OUR STORY
            </p>

            <h2 className="text-3xl font-bold leading-tight text-slate-900 sm:text-4xl">
              Built to remove friction from daily digital tasks.
            </h2>

            <p className="mt-5 text-sm leading-7 text-slate-600 sm:text-base">
              Merging two PDFs, compressing a large photo, or converting a
              spreadsheet shouldn&apos;t require creating an account, watching
              five ads, or installing heavy software.
            </p>

            <p className="mt-4 text-sm leading-7 text-slate-600 sm:text-base">
              That&apos;s why we started <strong>UTLIVO</strong> — a single,
              clean workspace where students, creators, developers, and everyday
              users can find dependable tools that just work, right inside the
              browser.
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              {[
                "No sign-ups",
                "Clean workspace",
                "Local processing",
                "Mobile friendly",
              ].map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-teal-200/80 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-cyan-600 text-white shadow-sm">
                <Wrench size={24} />
              </div>

              <h3 className="mt-5 text-xl font-bold text-slate-900">
                One workspace.
                <span className="block text-teal-600">
                  Built for speed and clarity.
                </span>
              </h3>

              <p className="mt-3 text-sm leading-6 text-slate-500">
                Every tool follows the same simple two-panel layout: upload on
                the left, settings and download on the right.
              </p>

              <div className="mt-6 space-y-2.5 border-t border-slate-100 pt-5">
                {[
                  "PDF merging, splitting & conversions",
                  "Image compression, resizing & cropping",
                  "Office, text & developer utilities",
                  "Zero unnecessary file storage",
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2.5">
                    <CheckCircle2
                      size={16}
                      className="shrink-0 text-teal-600"
                    />
                    <span className="text-sm text-slate-600">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* What We Focus On */}
      <section className="border-y border-slate-200 bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-teal-600">
              WHY UTLIVO
            </p>
            <h2 className="text-3xl font-bold text-slate-900">
              Designed around what actually matters.
            </h2>
            <p className="mt-2.5 text-sm leading-6 text-slate-500">
              Simple tools you can open, use, and trust without second-guessing.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <div
                  key={feature.title}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 transition hover:-translate-y-0.5 hover:border-teal-300 hover:bg-white hover:shadow-md"
                >
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ring-1 ${feature.iconBg}`}
                  >
                    <Icon size={21} />
                  </div>

                  <h3 className="mt-5 text-base font-bold text-slate-900">
                    {feature.title}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Tool Categories */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-teal-600">
              POPULAR CATEGORIES
            </p>
            <h2 className="text-3xl font-bold text-slate-900">
              Tools for every workflow.
            </h2>
          </div>

          <Link
            href="/tools"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-600 hover:text-teal-700"
          >
            View all 12+ categories
            <ArrowRight size={16} />
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {categories.map((category) => {
            const Icon = category.icon;

            return (
              <Link
                href={category.href}
                key={category.name}
                className={`group flex items-center gap-4 rounded-2xl border p-5 transition hover:shadow-md ${category.cardBg}`}
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm transition group-hover:bg-slate-800 group-hover:text-white ${category.iconColor}`}
                >
                  <Icon size={20} />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-slate-800">
                    {category.name}
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {category.description}
                  </p>
                </div>

                <ArrowRight
                  size={16}
                  className="shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-slate-700"
                />
              </Link>
            );
          })}
        </div>
      </section>

      {/* Privacy Commitment */}
      <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-teal-950 px-6 py-10 text-white sm:px-10 sm:py-12">
          <div className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full bg-teal-500/20 blur-3xl" />

          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-teal-300 ring-1 ring-white/10">
                <LockKeyhole size={13} />
                PRIVACY FIRST
              </div>

              <h2 className="text-2xl font-bold sm:text-3xl">
                Your files belong to you — not our servers.
              </h2>

              <p className="mt-3 text-sm leading-7 text-slate-300 sm:text-base">
                UTLIVO follows a browser-first architecture wherever possible.
                Your PDFs, images, and documents are processed right on your
                device, helping keep your work private and secure.
              </p>
            </div>

            <Link
              href="/tools"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-500 px-6 py-3 text-sm font-bold text-slate-950 transition hover:bg-teal-400"
            >
              <Globe size={16} />
              Start Using UTLIVO
            </Link>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="border-t border-slate-200 bg-white px-4 py-12 text-center sm:py-14">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-600 ring-1 ring-teal-200/70">
          <Heart size={20} className="fill-teal-500/20" />
        </div>

        <h2 className="mt-4 text-2xl font-bold text-slate-900 sm:text-3xl">
          Thanks for being here.
        </h2>

        <p className="mx-auto mt-2.5 max-w-lg text-sm leading-6 text-slate-500">
          We&apos;re continuously adding more useful utilities and improving
          existing ones — one simple tool at a time.
        </p>

        <Link
          href="/tools"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-800 px-6 py-3 text-sm font-semibold text-white transition hover:bg-teal-600"
        >
          Explore All Tools
          <ArrowRight size={16} />
        </Link>
      </section>
    </main>
  );
}
