import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import ToolWorkspace from "./ToolWorkspace";


import { categories } from "@/data/categories";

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

  return (
    <main className="flex min-h-[calc(100vh-4rem)] flex-col bg-slate-50">
      {/* Top Tool Switcher Pills Bar */}
      <div className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-start gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Link
            href={`/${category.slug}`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:text-teal-600"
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
                className={`inline-flex shrink-0 whitespace-nowrap items-center rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${isActive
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
      <ToolWorkspace categorySlug={categorySlug} toolSlug={toolSlug} toolName={toolName} />
    </main>
  );
}
