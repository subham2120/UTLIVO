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

export const metadata: Metadata = {
  title: {
    default: "UTLIVO | All Your Tools. One Simple Place.",
    template: "%s | UTLIVO",
  },
  description:
    "UTLIVO brings PDF, image, office, developer and everyday utility tools together in one simple place. Fast, accessible and privacy-focused online tools.",
  applicationName: "UTLIVO",
  keywords: [
    "UTLIVO",
    "Online Tools",
    "PDF Tools",
    "Image Tools",
    "PDF Converter",
    "Image Compressor",
    "Office Tools",
    "Developer Tools",
    "Free Online Utilities",
  ],
  openGraph: {
    title: "UTLIVO | All Your Tools. One Simple Place.",
    description:
      "Discover useful online tools for documents, images, development and everyday tasks.",
    siteName: "UTLIVO",
    type: "website",
  },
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
