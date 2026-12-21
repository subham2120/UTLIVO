
import type { MetadataRoute } from "next";
import { categories } from "@/data/categories";

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
).replace(/\/+$/, "");

const implementedTools = [
  "pdf/merge-pdf",
  "pdf/split-pdf",
  "pdf/compress-pdf",
  "pdf/word-to-pdf",
  "pdf/excel-to-pdf",
  "pdf/powerpoint-to-pdf",
  "pdf/pdf-to-word",
  "pdf/pdf-to-excel",
  "pdf/pdf-to-powerpoint",
  "pdf/pdf-to-jpg",
  "pdf/jpg-to-pdf",
  "pdf/csv-to-pdf",
  "pdf/pdf-to-csv",
  "pdf/pdf-to-txt",
  "pdf/protect-pdf",
  "pdf/rotate-pdf",
  "image/image-compressor",
  "image/image-resizer",
  "image/image-cropper",
  "image/jpg-to-png",
  "image/png-to-jpg",
  "office/word-to-txt",
  "office/txt-to-word",
  "office/csv-to-excel",
  "office/excel-to-csv",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPages = [
    "",
    "/tools",
    "/about",
    "/contact",
    "/faq",
    "/privacy",
    "/terms",
  ];

  const categoryPages = categories.map(
    (category) => `/${category.slug}`
  );

  const toolPages = implementedTools.map(
    (path) => `/${path}`
  );

  const allPages = [
    ...new Set([
      ...staticPages,
      ...categoryPages,
      ...toolPages,
    ]),
  ];

  return allPages.map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority:
      path === ""
        ? 1
        : path === "/tools"
          ? 0.9
          : 0.7,
  }));
}
