import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { categories } from "@/data/categories";
import MergePDFWorkspace from "@/features/pdf/merge/MergePDFWorkspace";

export const instant = false;

interface ToolPageProps {
  params: Promise<{
    category: string;
    tool: string;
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

export default async function ToolPage({ params }: ToolPageProps) {
  const { category: categorySlug, tool: toolSlug } = await params;

  const category = categories.find((item) => item.slug === categorySlug);

  if (!category) {
    notFound();
  }

  const toolName = category.tools.find(
    (item) => createSlug(item) === toolSlug
  );

  if (!toolName) {
    notFound();
  }

  const isMergePDF = categorySlug === "pdf" && toolSlug === "merge-pdf";

  return (
    <main className="flex min-h-[calc(100vh-4rem)] flex-col bg-slate-50">
      {/* Top Centered Tool Switcher Pills Bar */}
      <div className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Link
            href={`/${category.slug}`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:text-teal-600"
          >
            <ArrowLeft size={14} />
            {category.name}
          </Link>

          <span className="h-4 w-px shrink-0 bg-slate-200" />

          {category.tools.map((item) => {
            const itemSlug = createSlug(item);
            const isActive = itemSlug === toolSlug;

            return (
              <Link
                key={item}
                href={`/${category.slug}/${itemSlug}`}
                className={`inline-flex shrink-0 items-center rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? "border-slate-700 bg-slate-700 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:bg-teal-50/50 hover:text-teal-700"
                }`}
              >
                {item}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Workspace Area */}
      {isMergePDF ? (
        <div className="flex-1">
          <MergePDFWorkspace />
        </div>
      ) : (
        <div className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
          <section className="w-full rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <p className="mb-2 text-xs font-bold uppercase tracking-widest text-teal-600">
              {category.name}
            </p>
            <h1 className="text-2xl font-bold text-slate-800">{toolName}</h1>
            <p className="mt-2 text-sm text-slate-500">
              This tool workspace will be implemented next.
            </p>
          </section>
        </div>
      )}
    </main>
  );
}
