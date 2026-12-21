import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/layout/Navbar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist({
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
      <body className="flex min-h-screen flex-col pb-16 md:pb-0">
        <Navbar />
        <main className="flex-1">{children}</main>

      </body>

    </html>
  );
}