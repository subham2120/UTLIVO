import Link from "next/link";
import {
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
} from "lucide-react";

const categories = [
  {
    name: "PDF Tools",
    description: "Merge, split, compress and convert PDFs.",
    href: "/pdf",
    icon: FileText,
    cardBg: "bg-rose-50/60 border-rose-100 hover:border-rose-300",
    iconColor: "text-rose-600",
  },
  {
    name: "Image Tools",
    description: "Resize, crop and optimize images.",
    href: "/image",
    icon: Image,
    cardBg: "bg-violet-50/60 border-violet-100 hover:border-violet-300",
    iconColor: "text-violet-600",
  },
  {
    name: "Office Tools",
    description: "Work with Word, Excel and documents.",
    href: "/office",
    icon: Files,
    cardBg: "bg-blue-50/60 border-blue-100 hover:border-blue-300",
    iconColor: "text-blue-600",
  },
  {
    name: "Text Tools",
    description: "Count, format and transform text.",
    href: "/text",
    icon: Type,
    cardBg: "bg-amber-50/60 border-amber-100 hover:border-amber-300",
    iconColor: "text-amber-600",
  },
  {
    name: "Developer Tools",
    description: "Useful tools for everyday coding.",
    href: "/developer",
    icon: Code2,
    cardBg: "bg-emerald-50/60 border-emerald-100 hover:border-emerald-300",
    iconColor: "text-emerald-600",
  },
  {
    name: "Calculators",
    description: "Quick everyday calculations.",
    href: "/calculator",
    icon: Calculator,
    cardBg: "bg-cyan-50/60 border-cyan-100 hover:border-cyan-300",
    iconColor: "text-cyan-600",
  },
  {
    name: "QR & Barcode",
    description: "Create and scan QR codes.",
    href: "/qr-barcode",
    icon: QrCode,
    cardBg: "bg-indigo-50/60 border-indigo-100 hover:border-indigo-300",
    iconColor: "text-indigo-600",
  },
  {
    name: "Color & Design",
    description: "Pick colors and create gradients.",
    href: "/color-design",
    icon: Palette,
    cardBg: "bg-fuchsia-50/60 border-fuchsia-100 hover:border-fuchsia-300",
    iconColor: "text-fuchsia-600",
  },
  {
    name: "Audio Tools",
    description: "Convert and edit audio files.",
    href: "/audio",
    icon: AudioLines,
    cardBg: "bg-orange-50/60 border-orange-100 hover:border-orange-300",
    iconColor: "text-orange-600",
  },
  {
    name: "Video Tools",
    description: "Trim and optimize videos.",
    href: "/video",
    icon: Video,
    cardBg: "bg-pink-50/60 border-pink-100 hover:border-pink-300",
    iconColor: "text-pink-600",
  },
  {
    name: "File Tools",
    description: "Manage and archive files.",
    href: "/file",
    icon: Folder,
    cardBg: "bg-teal-50/60 border-teal-100 hover:border-teal-300",
    iconColor: "text-teal-600",
  },
  {
    name: "Everyday Tools",
    description: "Date, time and unit utilities.",
    href: "/everyday",
    icon: CalendarDays,
    cardBg: "bg-lime-50/60 border-lime-100 hover:border-lime-300",
    iconColor: "text-lime-600",
  },
];

export default function ToolsPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6">
          <p className="mb-1.5 text-xs font-bold uppercase tracking-[0.2em] text-teal-600">
            UTLIVO TOOLs
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
            Explore All Tools
          </h1>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">

          {categories.map((category) => {
            const Icon = category.icon;

            return (
              <Link
                href={category.href}
                key={category.name}
                className={`group flex items-center gap-3.5 rounded-xl border p-3.5 transition-all hover:shadow-md hover:shadow-slate-200/70 ${category.cardBg}`}
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white shadow-sm transition-colors group-hover:bg-slate-700 group-hover:text-white ${category.iconColor}`}
                >
                  <Icon size={19} strokeWidth={1.8} />
                </div>

                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-sm font-bold text-slate-800">
                    {category.name}
                  </h2>
                  <p className="truncate text-xs text-slate-500">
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
      </div>
    </main>
  );
}
