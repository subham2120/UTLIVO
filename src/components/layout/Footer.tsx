import Link from "next/link";
import { Wrench, ShieldCheck, ArrowUpRight, Heart } from "lucide-react";

const toolCategories = [
  { name: "PDF Tools", href: "/pdf" },
  { name: "Image Tools", href: "/image" },
  { name: "Office Tools", href: "/office" },
  { name: "Text Tools", href: "/text" },
  { name: "Developer Tools", href: "/developer" },
  { name: "QR & Barcode", href: "/qr-barcode" },
  { name: "Calculators", href: "/calculator" },
  { name: "Audio & Video", href: "/audio" },
];

const popularTools = [
  { name: "Merge PDF", href: "/pdf/merge-pdf" },
  { name: "Compress PDF", href: "/pdf/compress-pdf" },
  { name: "PDF to JPG", href: "/pdf/pdf-to-jpg" },
  { name: "Image Compressor", href: "/image/image-compressor" },
  { name: "Image Resizer", href: "/image/image-resizer" },
  { name: "Image Cropper", href: "/image/image-cropper" },
];

const companyLinks = [
  { name: "About Us", href: "/about" },
  { name: "All Tools", href: "/tools" },
  { name: "FAQs", href: "/faq" },
  { name: "Contact Us", href: "/contact" },
];

const legalLinks = [
  { name: "Privacy Policy", href: "/privacy" },
  { name: "Terms of Use", href: "/terms" },
];

function FooterLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-1 text-sm text-slate-400 transition-colors hover:text-teal-300"
    >
      <span>{children}</span>
      <ArrowUpRight
        size={13}
        className="-translate-x-1 opacity-0 transition-all duration-150 group-hover:translate-x-0 group-hover:opacity-100"
      />
    </Link>
  );
}

export default function Footer() {
  const currentYear = 2026;

  return (
    <footer className="relative mt-auto border-t border-slate-800 bg-slate-900 text-white">
      {/* Subtle Top Accent Line */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-teal-500/50 to-transparent" />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Main Footer Grid */}
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-2 lg:grid-cols-12 lg:gap-10">
          {/* Brand Column */}
          <div className="col-span-2 lg:col-span-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 text-teal-400 ring-1 ring-slate-700">
                <Wrench size={19} />
              </span>

              <span className="text-2xl font-extrabold tracking-tight text-white">
                UTLIVO<span className="text-teal-400">.</span>
              </span>
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
              All Your Tools. One Simple Place. Fast, browser-based utilities
              to manage your PDFs, documents, images, and everyday files.
            </p>

            {/* Privacy Pill Card */}
            <div className="mt-5 flex max-w-sm items-start gap-3 rounded-xl border border-slate-800 bg-slate-800/50 p-3.5">
              <ShieldCheck
                size={18}
                className="mt-0.5 shrink-0 text-teal-400"
              />
              <div>
                <p className="text-xs font-semibold text-slate-100">
                  Privacy-First Processing
                </p>
                <p className="mt-0.5 text-[11px] leading-4 text-slate-400">
                  Files are processed directly in your browser wherever
                  possible, with no permanent storage.
                </p>
              </div>
            </div>

            <Link
              href="/tools"
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-[#00796b] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#00695c]"
            >
              Explore All Tools
              <ArrowUpRight size={15} />
            </Link>
          </div>

          {/* Categories */}
          <div className="col-span-1 lg:col-span-2">
            <h3 className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-200">
              Categories
            </h3>
            <ul className="space-y-2.5">
              {toolCategories.map((item) => (
                <li key={item.href}>
                  <FooterLink href={item.href}>{item.name}</FooterLink>
                </li>
              ))}
            </ul>
          </div>

          {/* Popular Tools */}
          <div className="col-span-1 lg:col-span-2">
            <h3 className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-200">
              Popular Tools
            </h3>
            <ul className="space-y-2.5">
              {popularTools.map((item) => (
                <li key={item.href}>
                  <FooterLink href={item.href}>{item.name}</FooterLink>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div className="col-span-1 lg:col-span-2">
            <h3 className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-200">
              Company
            </h3>
            <ul className="space-y-2.5">
              {companyLinks.map((item) => (
                <li key={item.href}>
                  <FooterLink href={item.href}>{item.name}</FooterLink>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal */}
          <div className="col-span-1 lg:col-span-2">
            <h3 className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-200">
              Legal
            </h3>
            <ul className="space-y-2.5">
              {legalLinks.map((item) => (
                <li key={item.href}>
                  <FooterLink href={item.href}>{item.name}</FooterLink>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-800 pt-6 sm:flex-row">
          <p className="text-xs text-[#94a3b8]">
            © {currentYear} UTLIVO. All rights reserved.
          </p>

          <p className="flex items-center gap-1.5 text-xs text-[#94a3b8]">
            Made with
            <Heart size={13} className="fill-teal-500 text-teal-500" />
            for everyone.
          </p>
        </div>
      </div>
    </footer>
  );
}
