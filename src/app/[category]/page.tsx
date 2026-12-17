import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock3 } from "lucide-react";
import { categories } from "@/data/categories";

export const instant = false;

function createSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const cardThemes = [
  { card: "bg-rose-50/60 border-rose-100 hover:border-rose-300", text: "text-rose-600" },
  { card: "bg-violet-50/60 border-violet-100 hover:border-violet-300", text: "text-violet-600" },
  { card: "bg-blue-50/60 border-blue-100 hover:border-blue-300", text: "text-blue-600" },
  { card: "bg-amber-50/60 border-amber-100 hover:border-amber-300", text: "text-amber-600" },
  { card: "bg-emerald-50/60 border-emerald-100 hover:border-emerald-300", text: "text-emerald-600" },
  { card: "bg-cyan-50/60 border-cyan-100 hover:border-cyan-300", text: "text-cyan-600" },
  { card: "bg-indigo-50/60 border-indigo-100 hover:border-indigo-300", text: "text-indigo-600" },
  { card: "bg-fuchsia-50/60 border-fuchsia-100 hover:border-fuchsia-300", text: "text-fuchsia-600" },
  { card: "bg-orange-50/60 border-orange-100 hover:border-orange-300", text: "text-orange-600" },
  { card: "bg-pink-50/60 border-pink-100 hover:border-pink-300", text: "text-pink-600" },
  { card: "bg-teal-50/60 border-teal-100 hover:border-teal-300", text: "text-teal-600" },
  { card: "bg-lime-50/60 border-lime-100 hover:border-lime-300", text: "text-lime-600" },
];

interface CategoryPageProps {
  params: Promise<{
    category: string;
  }>;
}

export default async function CategoryPage({
  params,
}: CategoryPageProps) {
  const { category: slug } = await params;

  const category = categories.find(
    (item) => item.slug === slug
  );

  if (!category) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        {/* Quick Category Switcher */}
        <div className="mb-5 flex items-center gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Link
            href="/tools"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:text-teal-600"
          >
            <ArrowLeft size={14} />
            All Tools
          </Link>

          <span className="h-4 w-px shrink-0 bg-slate-200" />

          {categories.map((item) => {
            const isActive = item.slug === slug;
            const ItemIcon = item.icon;

            return (
              <Link
                key={item.slug}
                href={`/${item.slug}`}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? "border-slate-700 bg-slate-700 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:bg-teal-50/50 hover:text-teal-700"
                }`}
              >
                <ItemIcon
                  size={14}
                  className={isActive ? "text-teal-300" : "text-slate-400"}
                />
                {item.name}
              </Link>
            );
          })}
        </div>

        {/* Tools Grid (Same Original Size & Layout, With Pastel Colors) */}
        <section>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {category.tools.map((tool, index) => {
              const theme = cardThemes[index % cardThemes.length];

              return (
                <Link
                  key={tool}
                  href={`/${slug}/${createSlug(tool)}`}
                  className={`group flex flex-col justify-between rounded-xl border p-4 transition-all hover:shadow-md hover:shadow-slate-200/60 ${theme.card}`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-sm font-bold text-slate-800">
                        {tool}
                      </h3>

                      <Clock3
                        size={16}
                        className={`shrink-0 ${theme.text}`}
                      />
                    </div>

                    <p className="mt-2 text-xs text-slate-500">
                      Open this tool to get started.
                    </p>
                  </div>

                  <div className={`mt-4 flex items-center gap-1.5 text-xs font-semibold ${theme.text}`}>
                    Open Tool
                    <ArrowRight
                      size={14}
                      className="transition-transform group-hover:translate-x-0.5"
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

      </div>
    </main>
  );
}
