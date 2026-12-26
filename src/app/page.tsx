import Link from "next/link";
import {
  Search,
  FileText,
  Image,
  Files,
  Type,
  Code2,
  Calculator,
  QrCode,
  Palette,
  AudioLines,
  Video,
  Folder,
  CalendarDays,
  ArrowRight,
  ShieldCheck,
  Zap,
  LockKeyhole,
  Sparkles,
} from "lucide-react";
import Footer from "@/components/layout/Footer";

const categories = [
  {
    name: "PDF Tools",
    description: "Merge, split, compress and convert PDFs.",
    icon: FileText,
    href: "/pdf",
    cardBg: "bg-rose-50/60 border-rose-100 hover:border-rose-300",
    iconColor: "text-rose-600",
  },
  {
    name: "Image Tools",
    description: "Resize, crop and optimize images.",
    icon: Image,
    href: "/image",
    cardBg: "bg-violet-50/60 border-violet-100 hover:border-violet-300",
    iconColor: "text-violet-600",
  },
  {
    name: "Office Tools",
    description: "Work with Word, Excel and documents.",
    icon: Files,
    href: "/office",
    cardBg: "bg-blue-50/60 border-blue-100 hover:border-blue-300",
    iconColor: "text-blue-600",
  },
  {
    name: "Text Tools",
    description: "Count, format and transform text.",
    icon: Type,
    href: "/text",
    cardBg: "bg-amber-50/60 border-amber-100 hover:border-amber-300",
    iconColor: "text-amber-600",
  },
  {
    name: "Developer Tools",
    description: "Useful tools for everyday coding.",
    icon: Code2,
    href: "/developer",
    cardBg: "bg-emerald-50/60 border-emerald-100 hover:border-emerald-300",
    iconColor: "text-emerald-600",
  },
  {
    name: "Calculators",
    description: "Quick and easy everyday calculations.",
    icon: Calculator,
    href: "/calculator",
    cardBg: "bg-cyan-50/60 border-cyan-100 hover:border-cyan-300",
    iconColor: "text-cyan-600",
  },
  {
    name: "QR & Barcode",
    description: "Create and scan QR codes.",
    icon: QrCode,
    href: "/qr-barcode",
    cardBg: "bg-indigo-50/60 border-indigo-100 hover:border-indigo-300",
    iconColor: "text-indigo-600",
  },
  {
    name: "Color & Design",
    description: "Pick colors and create gradients.",
    icon: Palette,
    href: "/color-design",
    cardBg: "bg-fuchsia-50/60 border-fuchsia-100 hover:border-fuchsia-300",
    iconColor: "text-fuchsia-600",
  },
  {
    name: "Audio Tools",
    description: "Convert and edit audio files.",
    icon: AudioLines,
    href: "/audio",
    cardBg: "bg-orange-50/60 border-orange-100 hover:border-orange-300",
    iconColor: "text-orange-600",
  },
  {
    name: "Video Tools",
    description: "Trim and optimize video files.",
    icon: Video,
    href: "/video",
    cardBg: "bg-pink-50/60 border-pink-100 hover:border-pink-300",
    iconColor: "text-pink-600",
  },
  {
    name: "File Tools",
    description: "Manage, inspect and archive files.",
    icon: Folder,
    href: "/file",
    cardBg: "bg-teal-50/60 border-teal-100 hover:border-teal-300",
    iconColor: "text-teal-600",
  },
  {
    name: "Everyday Tools",
    description: "Date, time and unit utilities.",
    icon: CalendarDays,
    href: "/everyday",
    cardBg: "bg-lime-50/60 border-lime-100 hover:border-lime-300",
    iconColor: "text-lime-600",
  },
];

const popularTools = [
  {
    name: "Merge PDF",
    category: "PDF TOOL",
    href: "/pdf/merge-pdf",
    cardBg: "bg-rose-50/70 border-rose-100 hover:border-rose-300",
    badge: "bg-white text-rose-600 ring-1 ring-rose-100",
    arrow: "group-hover:text-rose-600",
  },
  {
    name: "Image Compressor",
    category: "IMAGE TOOL",
    href: "/image/image-compressor",
    cardBg: "bg-violet-50/70 border-violet-100 hover:border-violet-300",
    badge: "bg-white text-violet-600 ring-1 ring-violet-100",
    arrow: "group-hover:text-violet-600",
  },
  {
    name: "Word Counter",
    category: "TEXT TOOL",
    href: "/text/word-counter",
    cardBg: "bg-amber-50/70 border-amber-100 hover:border-amber-300",
    badge: "bg-white text-[#ad4f00] ring-1 ring-amber-100",
    arrow: "group-hover:text-amber-600",
  },
  {
    name: "JSON Formatter",
    category: "DEVELOPER TOOL",
    href: "/developer/json-formatter",
    cardBg: "bg-emerald-50/70 border-emerald-100 hover:border-emerald-300",
    badge: "bg-white text-[#007a52] ring-1 ring-emerald-100",
    arrow: "group-hover:text-emerald-600",
  },
];


export default function Home() {
  return (
    <>
      <main className="min-h-screen bg-slate-50 text-slate-800">

        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-200/80 bg-white">
          {/* Subtle Dot Grid Pattern */}
          <div
            className="pointer-events-none absolute inset-0 opacity-60"
            style={{
              backgroundImage: "radial-gradient(#cbd5e1 1px, transparent 1px)",
              backgroundSize: "24px 24px",
            }}
          />

          {/* Smooth White Fade */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/10 via-white/40 to-white" />

          {/* Soft Animated Teal & Slate Glow */}
          <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 animate-pulse rounded-full bg-teal-200/40 blur-3xl [animation-duration:6s]" />
          <div className="pointer-events-none absolute -right-24 top-4 h-72 w-72 animate-pulse rounded-full bg-slate-200/60 blur-3xl [animation-duration:8s]" />

          <div className="relative mx-auto max-w-7xl px-4 pb-8 pt-8 text-center sm:px-6 sm:pb-10 sm:pt-10 lg:px-8">

            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-teal-200/80 bg-teal-50/90 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-teal-700 backdrop-blur-sm">
              <Sparkles size={14} />
              YOUR EVERYDAY DIGITAL TOOLKIT
            </div>

            <h1 className="mx-auto max-w-4xl text-4xl font-extrabold leading-[1.1] tracking-tight text-slate-800 sm:text-5xl lg:text-6xl">
              Every tool you need.
              <span className="block text-teal-600">All in one place.</span>
            </h1>

            <p className="mx-auto mt-3.5 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
              Simplify your everyday work with fast online tools.
              Convert, edit, calculate and create — all from one place.
            </p>

            {/* Search Bar */}

            {/* Search Bar */}
            <form
              action="/tools"
              method="GET"
              className="mx-auto mt-7 flex max-w-2xl items-center gap-2 rounded-2xl border border-slate-200 bg-white/95 p-1.5 shadow-md shadow-slate-200/60 backdrop-blur-sm focus-within:border-teal-400 focus-within:ring-2 focus-within:ring-teal-100"
            >
              <Search className="ml-3 shrink-0 text-slate-400" size={20} />

              <input
                type="search"
                name="search"
                placeholder="Search 100+ useful tools..."
                aria-label="Search tools"
                className="h-11 min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
              />

              <button
                type="submit"
                className="rounded-xl bg-slate-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-600"
              >
                Search
              </button>
            </form>


            <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500">
              <span>Popular:</span>
              <Link href="/pdf" className="rounded-full bg-slate-100/90 px-3 py-1 transition-colors hover:bg-teal-50 hover:text-teal-700">
                PDF Converter
              </Link>
              <Link href="/image/image-compressor" className="rounded-full bg-slate-100/90 px-3 py-1 transition-colors hover:bg-teal-50 hover:text-teal-700">
                Image Compressor
              </Link>
              <Link href="/qr-barcode" className="rounded-full bg-slate-100/90 px-3 py-1 transition-colors hover:bg-teal-50 hover:text-teal-700">
                QR Generator
              </Link>
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500 sm:text-sm">
              <span className="flex items-center gap-1.5">
                <ShieldCheck size={16} className="text-teal-600" /> Privacy focused
              </span>
              <span className="flex items-center gap-1.5">
                <Zap size={16} className="text-teal-600" /> Fast processing
              </span>
              <span className="flex items-center gap-1.5">
                <LockKeyhole size={16} className="text-slate-600" /> No account required
              </span>
            </div>
          </div>
        </section>

        {/* Categories */}
        <section className="mx-auto max-w-7xl px-4 pb-10 pt-5 sm:px-6 sm:pt-6 lg:px-8">
          <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="mb-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#00796b]">
                Explore Ezlivo
              </p>
              <h2 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
                Everything you need, organized.
              </h2>
            </div>

            <Link
              href="/tools"
              className="flex items-center gap-1.5 text-sm font-semibold text-[#00796b] transition-colors hover:text-slate-800"
            >
              View all tools <ArrowRight size={16} />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {categories.map((category) => {
              const Icon = category.icon;

              return (
                <Link
                  key={category.name}
                  href={category.href}
                  className={`group flex items-center gap-3.5 rounded-xl border p-3.5 transition-all hover:shadow-md hover:shadow-slate-200/70 ${category.cardBg}`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white shadow-sm transition-colors group-hover:bg-slate-700 group-hover:text-white ${category.iconColor}`}
                  >
                    <Icon size={19} strokeWidth={1.8} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-bold text-slate-800">
                      {category.name}
                    </h3>
                    <p className="truncate text-xs text-[#52647a]">
                      {category.description}
                    </p>
                  </div>

                  <ArrowRight
                    size={15}
                    className="shrink-0 text-slate-400 transition-all group-hover:translate-x-0.5 group-hover:text-slate-700"
                  />
                </Link>
              );
            })}
          </div>
        </section>

        {/* Popular Tools */}
        <section className="border-y border-slate-200 bg-white py-10 sm:py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-6">
              <p className="mb-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#00796b]">
                Get started
              </p>
              <h2 className="text-2xl font-bold text-slate-800 sm:text-3xl">Popular tools</h2>
              <p className="mt-1.5 text-sm text-slate-500">
                Quick access to some useful everyday tools.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {popularTools.map((tool) => (
                <Link
                  href={tool.href}
                  key={tool.name}
                  className={`group rounded-2xl border p-5 transition-all hover:-translate-y-0.5 hover:shadow-md hover:shadow-slate-200/70 ${tool.cardBg}`}
                >
                  <span
                    className={`inline-block rounded-full px-2.5 py-1 text-[10px] font-bold tracking-widest ${tool.badge}`}
                  >
                    {tool.category}
                  </span>

                  <h3 className="mt-3 text-base font-bold text-slate-800">
                    {tool.name}
                  </h3>

                  <div className="mt-4 flex items-center justify-between text-xs font-semibold text-[#52647a] transition-colors group-hover:text-slate-800">
                    Open tool
                    <ArrowRight
                      size={16}
                      className={`transition-transform group-hover:translate-x-1 ${tool.arrow}`}
                    />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>


        {/* Privacy Section */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
          <div className="overflow-hidden rounded-3xl bg-slate-800 px-6 py-10 text-white sm:px-10 sm:py-12">
            <div className="max-w-3xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-teal-300">
                <ShieldCheck size={14} /> PRIVACY FIRST
              </div>

              <h2 className="text-2xl font-bold leading-tight sm:text-4xl">
                Your files belong to you.
              </h2>

              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">
                Ezlivo is designed around browser-first file processing.
                Wherever technically possible, your files are processed directly
                on your device instead of being uploaded to a server.
              </p>

              <div className="mt-6 flex items-center gap-2 text-sm font-semibold text-teal-300">
                <LockKeyhole size={17} />
                No permanent document storage
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="border-t border-slate-200 bg-white px-4 py-12 text-center sm:py-14">
          <h2 className="text-2xl font-bold text-slate-800 sm:text-3xl">
            Ready to make your work simpler?
          </h2>
          <p className="mt-2.5 text-sm text-slate-500">
            Find the right tool and get things done.
          </p>

          <Link
            href="/tools"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#00796b]"
          >
            Explore all tools <ArrowRight size={17} />
          </Link>
        </section>

      </main>
      <Footer />

    </>
  );
}
