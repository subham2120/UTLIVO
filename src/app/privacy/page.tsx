
import type { Metadata } from "next";
import Link from "next/link";
import {
  ShieldCheck,
  LockKeyhole,
  FileText,
  Database,
  Globe,
  ClipboardCheck,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy | EZLIVO",
  description:
    "Read the EZLIVO Privacy Policy and understand how browser-based file processing and personal information are handled.",
};

const sections = [
  {
    id: "information",
    title: "1. Information We Handle",
    content: [
      "EZLIVO is designed to provide online utility tools without requiring an account for basic use.",
      "Depending on how you use the platform, information you enter into a tool may be processed inside your browser. This can include text, document data, images and other file contents.",
      "We do not intentionally maintain an application database of uploaded document contents in the current platform.",
    ],
  },
  {
    id: "file-processing",
    title: "2. How File Processing Works",
    content: [
      "Our preferred approach is browser-based processing. Where technically possible, files are processed directly on your device using browser capabilities and client-side libraries.",
      "Some operations may behave differently depending on the tool and its implementation. Always read the processing and privacy information shown inside the individual workspace before using it.",
      "Do not assume that every tool uses the same processing method. We aim to clearly identify any tool that requires external or server-side processing before introducing that functionality.",
    ],
  },
  {
    id: "temporary-files",
    title: "3. Temporary Files and Downloads",
    content: [
      "Browser-based tools may use temporary memory, Blob objects, canvas resources and object URLs while processing your files.",
      "Temporary resources should be released when you remove a file, reset a workspace or close the page. You can also close the browser tab after completing your work.",
      "Files that you download are saved to a location controlled by your browser and device. EZLIVO does not control how your device stores those downloaded copies.",
    ],
  },
  {
    id: "contact",
    title: "4. Contact Form Information",
    content: [
      "The current EZLIVO contact form prepares a message and copies it to your clipboard. It does not submit the message to an EZLIVO server.",
      "You choose what to do with the copied message. For example, you may paste it into an email or another communication channel.",
      "Information shared through an external email or communication service will be handled according to that service's own privacy policy.",
    ],
  },
  {
    id: "technical",
    title: "5. Technical Information",
    content: [
      "When you visit a website, the hosting and infrastructure providers may process technical request information such as IP address, browser details, device information, timestamps and security logs.",
      "The exact information collected and its retention period depend on the hosting, security and infrastructure services used to operate EZLIVO.",
      "We will update this policy when additional analytics, monitoring, advertising or other data-collection services are introduced.",
    ],
  },
  {
    id: "sharing",
    title: "6. Sharing and Third-Party Services",
    content: [
      "EZLIVO is designed to minimize unnecessary sharing of user file contents.",
      "Browser-based processing libraries run as part of the tool experience. If a future tool requires an external API or service, its data flow should be disclosed in that tool's instructions.",
      "We do not promise that third-party services have the same privacy practices as EZLIVO. Review their policies before using externally processed services.",
    ],
  },
  {
    id: "security",
    title: "7. Security",
    content: [
      "We aim to use appropriate technical measures to protect the platform and reduce unnecessary handling of user data.",
      "No website, browser or internet transmission can be guaranteed to be completely secure. Keep copies of important files and avoid using online tools for highly confidential documents unless you understand their processing method.",
    ],
  },
  {
    id: "children",
    title: "8. Children's Privacy",
    content: [
      "EZLIVO is a general-purpose utility platform and is not specifically designed to collect personal information from children.",
      "Parents and guardians should supervise children's use of online services and help them avoid sharing personal or sensitive information unnecessarily.",
    ],
  },
  {
    id: "changes",
    title: "9. Changes to This Policy",
    content: [
      "We may update this Privacy Policy as the platform, tools and processing methods evolve.",
      "The updated version will be published on this page with a revised last-updated date. Please review this page periodically.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      {/* Hero */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 text-center sm:px-6 sm:py-16 lg:px-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
            <ShieldCheck size={29} />
          </div>

          <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-teal-600">
            YOUR PRIVACY MATTERS
          </p>

          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-800 sm:text-5xl">
            Privacy Policy
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-slate-500 sm:text-base">
            Understand how EZLIVO approaches file processing,
            information handling and privacy.
          </p>

          <p className="mt-5 text-xs font-medium text-slate-400">
            Last updated: December 21, 2026
          </p>
        </div>
      </section>

      {/* Privacy Highlights */}
      <section className="mx-auto grid max-w-7xl gap-4 px-4 py-10 sm:grid-cols-3 sm:px-6 lg:px-8">
        {[
          {
            icon: LockKeyhole,
            title: "No Account Required",
            description:
              "Basic tools are designed to be accessible without creating an account.",
          },
          {
            icon: FileText,
            title: "Browser-First",
            description:
              "Files are processed in your browser wherever technically possible.",
          },
          {
            icon: Database,
            title: "No Document Database",
            description:
              "The current platform does not intentionally store uploaded document contents in an application database.",
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                <Icon size={22} />
              </div>

              <h2 className="mt-4 font-bold text-slate-800">
                {item.title}
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                {item.description}
              </p>
            </div>
          );
        })}
      </section>

      {/* Policy Content */}
      <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
        <div className="grid items-start gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
          {/* Quick Navigation */}
          <aside className="rounded-2xl border border-slate-200 bg-white p-5 lg:sticky lg:top-24">
            <h2 className="text-sm font-bold text-slate-800">
              On this page
            </h2>

            <nav className="mt-4 space-y-1.5">
              {sections.map((section) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className="block rounded-lg px-3 py-2 text-xs font-medium text-slate-500 transition hover:bg-teal-50 hover:text-teal-700"
                >
                  {section.title}
                </a>
              ))}
            </nav>
          </aside>

          {/* Main Policy */}
          <div className="space-y-5">
            <div className="rounded-2xl border border-teal-200 bg-teal-50 p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <ShieldCheck
                  size={21}
                  className="mt-0.5 shrink-0 text-teal-700"
                />
                <div>
                  <h2 className="font-bold text-teal-900">
                    Our Privacy Approach
                  </h2>
                  <p className="mt-2 text-sm leading-7 text-teal-900/80">
                    EZLIVO aims to minimize unnecessary data collection
                    and process files locally wherever possible. The
                    processing method can vary between individual tools.
                  </p>
                </div>
              </div>
            </div>

            {sections.map((section) => (
              <section
                id={section.id}
                key={section.id}
                className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7"
              >
                <h2 className="text-lg font-bold text-slate-800">
                  {section.title}
                </h2>

                <div className="mt-4 space-y-3">
                  {section.content.map((paragraph, index) => (
                    <p
                      key={index}
                      className="text-sm leading-7 text-slate-500"
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>
              </section>
            ))}

            {/* User Responsibility */}
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <AlertCircle
                  size={21}
                  className="mt-0.5 shrink-0 text-amber-700"
                />
                <div>
                  <h2 className="font-bold text-amber-900">
                    Before uploading a sensitive file
                  </h2>
                  <p className="mt-2 text-sm leading-7 text-amber-900/80">
                    Check the specific tool&apos;s privacy notice and
                    processing method. Avoid uploading confidential
                    documents when you are unsure how they are handled.
                  </p>
                </div>
              </div>
            </div>

            {/* Contact */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7">
              <div className="flex items-center gap-3">
                <ClipboardCheck size={22} className="text-teal-600" />
                <h2 className="text-lg font-bold text-slate-800">
                  Questions about privacy?
                </h2>
              </div>

              <p className="mt-3 text-sm leading-7 text-slate-500">
                For privacy-related feedback or questions, visit our
                Contact page.
              </p>

              <Link
                href="/contact"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-600"
              >
                Contact EZLIVO
                <ArrowRight size={16} />
              </Link>
            </section>

            <p className="flex items-start gap-2 px-1 text-xs leading-6 text-slate-400">
              <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
              This policy should be reviewed whenever hosting, analytics,
              contact handling or file-processing behaviour changes.
            </p>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="border-t border-slate-200 bg-white px-4 py-12 text-center">
        <Globe size={25} className="mx-auto text-teal-600" />

        <h2 className="mt-4 text-2xl font-bold text-slate-800">
          Explore EZLIVO with confidence.
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          Discover useful tools for your everyday digital tasks.
        </p>

        <Link
          href="/tools"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-teal-600"
        >
          Explore All Tools
          <ArrowRight size={17} />
        </Link>
      </section>
    </main>
  );
}
