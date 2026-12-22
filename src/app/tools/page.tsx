import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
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
  Loader2,
} from "lucide-react";

import { categories as toolCatalog } from "@/data/categories";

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

interface ToolsPageProps {
  searchParams: Promise<{
    search?: string | string[];
  }>;
}

function createSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const implementedToolPaths = new Set([
  "/pdf/merge-pdf",
  "/pdf/split-pdf",
  "/pdf/compress-pdf",
  "/pdf/word-to-pdf",
  "/pdf/excel-to-pdf",
  "/pdf/powerpoint-to-pdf",
  "/pdf/pdf-to-word",
  "/pdf/pdf-to-excel",
  "/pdf/pdf-to-powerpoint",
  "/pdf/pdf-to-jpg",
  "/pdf/jpg-to-pdf",
  "/pdf/csv-to-pdf",
  "/pdf/pdf-to-csv",
  "/pdf/pdf-to-txt",
  "/pdf/protect-pdf",
  "/pdf/rotate-pdf",
  "/pdf/svg-to-pdf",
  

  "/image/image-compressor",
  "/image/image-resizer",
  "/image/image-cropper",
  "/image/jpg-to-png",
  "/image/png-to-jpg",

  "/office/word-to-txt",
  "/office/txt-to-word",
  "/office/csv-to-excel",
  "/office/excel-to-csv",

  "/text/word-counter",
  "/text/character-counter",
  "/text/case-converter",
  "/text/remove-duplicate-lines",
  "/text/text-diff",

  "/developer/json-formatter",
  "/developer/json-validator",
  "/developer/base64-encoder-decoder",
  "/developer/url-encoder-decoder",
  "/developer/uuid-generator",
  "/developer/jwt-decoder",

  "/calculator/age-calculator",
  "/calculator/percentage-calculator",
  "/calculator/emi-calculator",
  "/calculator/gst-calculator",
  "/calculator/bmi-calculator",
  "/calculator/discount-calculator",

  "/qr-barcode/qr-code-generator",
  "/qr-barcode/qr-code-scanner",
  "/qr-barcode/wi-fi-qr-generator",
  "/qr-barcode/url-qr-generator",

  "/color-design/color-picker",
  "/color-design/hex-to-rgb",
  "/color-design/rgb-to-hex",
  "/color-design/gradient-generator",
  "/color-design/contrast-checker",
  "/color-design/palette-generator",

  "/audio/audio-converter",
  "/audio/audio-trimmer",
  "/audio/audio-compressor",
  "/audio/audio-metadata-viewer",

  "/video/video-converter",
  "/video/video-compressor",
  "/video/video-trimmer",
  "/video/video-to-gif",
  "/video/video-metadata-viewer",

  "/file/zip-creator",
  "/file/zip-extractor",
  "/file/file-type-checker",
  "/file/file-size-converter",
  "/qr-barcode/barcode-generator",
  "/file/hash-checker",

  "/everyday/unit-converter",
  "/everyday/currency-converter",
  "/everyday/time-zone-converter",
  "/everyday/date-difference-calculator",
  "/everyday/data-size-converter",
  "/everyday/stopwatch",
  "/everyday/timer",
]);

function CategoriesGrid() {
  return (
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
  );
}

function ToolsFallback() {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-2 text-sm text-slate-500">
      <Loader2 size={22} className="animate-spin text-teal-600" />
      <span>Opening tool...</span>
    </div>
  );
}

async function ToolsResults({ searchParams }: ToolsPageProps) {
  const { search } = await searchParams;

  const query = Array.isArray(search)
    ? search[0]?.trim() ?? ""
    : search?.trim() ?? "";

  if (!query) {
    return <CategoriesGrid />;
  }

  const normalizedQuery = query.toLowerCase();
  const querySlug = createSlug(query);

  const matchingTools = toolCatalog.flatMap((category) =>
    category.tools
      .filter((tool) =>
        `${tool} ${category.name} ${category.description}`
          .toLowerCase()
          .includes(normalizedQuery)
      )
      .map((tool) => {
        const href = `/${category.slug}/${createSlug(tool)}`;

        return {
          name: tool,
          slug: createSlug(tool),
          category: category.name,
          href,
          implemented: implementedToolPaths.has(href),
        };
      })
  );

  const exactMatch = matchingTools.find(
    (tool) =>
      tool.name.toLowerCase() === normalizedQuery ||
      tool.slug === querySlug
  );

  if (exactMatch?.implemented) {
    redirect(exactMatch.href);
  }

  if (matchingTools.length === 1 && matchingTools[0].implemented) {
    redirect(matchingTools[0].href);
  }

  // 3. Multiple matches (jaise "image" ya "pdf") ke liye results list dikhao
  return (
    <section>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Search Results</h2>
          <p className="mt-1 text-sm text-slate-500">
            Results for &quot;{query}&quot; · {matchingTools.length} tools found
          </p>
        </div>

        <Link
          href="/tools"
          className="text-xs font-semibold text-teal-600 hover:text-teal-700 hover:underline"
        >
          Clear search
        </Link>
      </div>

      {matchingTools.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {matchingTools.map((tool) => (
            <Link
              key={`${tool.category}-${tool.name}`}
              href={tool.href}
              className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 transition hover:border-teal-300 hover:shadow-md"
            >
              <div>
                <h3 className="text-sm font-bold text-slate-800 group-hover:text-teal-700">
                  {tool.name}
                </h3>
                <p className="mt-1 text-xs text-slate-500">{tool.category}</p>
              </div>
              <ArrowRight
                size={17}
                className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-teal-600"
              />
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <h3 className="font-semibold text-slate-800">No tools found</h3>
          <p className="mt-2 text-sm text-slate-500">
            Try another tool name or category.
          </p>
          <Link
            href="/tools"
            className="mt-4 inline-block font-semibold text-teal-600 hover:text-teal-700"
          >
            View all categories
          </Link>
        </div>
      )}
    </section>
  );
}

export default function ToolsPage({ searchParams }: ToolsPageProps) {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6">
          <p className="mb-1.5 text-xs font-bold uppercase tracking-[0.2em] text-teal-600">
            UTLIVO TOOLS
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
            Explore All Tools
          </h1>
        </div>

        <Suspense fallback={<ToolsFallback />}>
          <ToolsResults searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
