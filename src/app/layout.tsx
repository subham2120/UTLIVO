import { Suspense } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/layout/Navbar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || "https://utlivo.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),

  title: {
    default: "EZLIVO – Free Online Tools for PDF, Images, Files & More",
    template: "%s | EZLIVO",
  },

  description:
    "Use free online tools from EZLIVO to merge and convert PDFs, edit images, process files, format text and calculate everyday values. Fast, simple and privacy-focused.",

  applicationName: "EZLIVO",

  keywords: [
    "free online tools",
    "PDF tools",
    "PDF converter",
    "image compressor",
    "file converter",
    "online utilities",
    "unit converter",
    "developer tools",
    "EZLIVO",
  ],

  alternates: {
    canonical: "/",
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },

  openGraph: {
    title: "EZLIVO – All Your Tools. One Simple Place.",
    description:
      "Discover free online tools for documents, images, files, developers and everyday tasks.",
    url: "/",
    siteName: "EZLIVO",
    locale: "en_US",
    type: "website",
  },

  twitter: {
    card: "summary",
    title: "EZLIVO – All Your Tools. One Simple Place.",
    description:
      "Free online utilities for PDF, images, documents, files and everyday tasks.",
  },

  referrer: "strict-origin-when-cross-origin",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-screen flex-col pb-16 lg:pb-0">
        <Suspense
          fallback={
            <header className="sticky top-0 z-50 h-14 w-full border-b border-slate-200/80 bg-white/90 sm:h-16" />
          }
        >
          <Navbar />
        </Suspense>

        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}