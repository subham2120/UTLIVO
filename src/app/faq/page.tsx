
import type { Metadata } from "next";
import Link from "next/link";
import {
  HelpCircle,
  FileText,
  ShieldCheck,
  Upload,
  Download,
  Wrench,
  MessageCircle,
  ArrowRight,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Frequently Asked Questions | UTLIVO",
  description:
    "Find answers about UTLIVO tools, file processing, privacy and downloads.",
};

const faqGroups = [
  {
    title: "Getting Started",
    icon: Wrench,
    questions: [
      {
        question: "What is UTLIVO?",
        answer:
          "UTLIVO is an online utility platform that brings document, image, developer and everyday tools together in one convenient place.",
      },
      {
        question: "How do I use a tool?",
        answer:
          "Open All Tools or choose a category, select an available tool, upload your file when required, configure its options and process it.",
      },
      {
        question: "Do I need to create an account?",
        answer:
          "No account is required for the current basic tools. You can open supported tools directly from your browser.",
      },
      {
        question: "Can I use UTLIVO on my mobile phone?",
        answer:
          "Yes. UTLIVO is designed to work on desktop, tablet and mobile browsers. Some large-file operations may work better on a desktop.",
      },
    ],
  },
  {
    title: "Files and Tools",
    icon: FileText,
    questions: [
      {
        question: "Which file formats are supported?",
        answer:
          "Supported formats depend on the selected tool. For example, image tools support formats such as JPG, PNG and GIF where specified. Check the upload area of each tool for its accepted formats.",
      },
      {
        question: "How do I download my processed file?",
        answer:
          "After processing completes, the tool displays a download option. Select it to save the generated file to your device.",
      },
      {
        question: "Is there a file size limit?",
        answer:
          "File size and processing limits vary by tool. Check the instructions shown in the selected workspace before uploading.",
      },
      {
        question: "Why is a tool not available yet?",
        answer:
          "UTLIVO is being developed in stages. Some tools may still be under development. We are adding and testing more workspaces over time.",
      },
      {
        question: "Will converted files look exactly like the original?",
        answer:
          "Not always. Some conversions can change fonts, spacing, images or document layout. Results depend on the source file and conversion method. Always review the downloaded file.",
      },
    ],
  },
  {
    title: "Privacy and Security",
    icon: ShieldCheck,
    questions: [
      {
        question: "Does UTLIVO upload my files?",
        answer:
          "Many tools are designed for browser-based processing, so files can be handled directly on your device. Check the privacy note inside each tool because processing methods can differ.",
      },
      {
        question: "Does UTLIVO permanently store my documents?",
        answer:
          "UTLIVO is designed to avoid permanent storage of user documents. Browser-based tools use temporary browser resources, which should be cleared when no longer needed.",
      },
      {
        question: "Should I upload sensitive documents?",
        answer:
          "Be careful with confidential or sensitive documents. Before uploading, review the privacy information and processing behaviour of the specific tool.",
      },
      {
        question: "Are my files saved in my account?",
        answer:
          "The current basic tools do not require an account. Do not use the browser's download or preview history as a guarantee that temporary files have been erased from your device.",
      },
    ],
  },
  {
    title: "Troubleshooting",
    icon: Upload,
    questions: [
      {
        question: "My file is not uploading. What should I do?",
        answer:
          "Check that the file format is supported, the file is within the size limit and the file is not damaged. You can also try another browser.",
      },
      {
        question: "Why is processing taking so long?",
        answer:
          "Large files and complex conversions can take more time. Close unnecessary browser tabs and try a smaller file if processing does not complete.",
      },
      {
        question: "What if my download does not start?",
        answer:
          "Check your browser's download permissions, pop-up settings and available device storage. Then try downloading again.",
      },
    ],
  },
];

export default function FAQPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      {/* Hero */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 text-center sm:px-6 sm:py-16 lg:px-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
            <HelpCircle size={28} />
          </div>

          <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-teal-600">
            HELP CENTER
          </p>

          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-800 sm:text-5xl">
            Frequently Asked Questions
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-slate-500 sm:text-base">
            Find quick answers about UTLIVO, using online tools,
            file processing and privacy.
          </p>
        </div>
      </section>

      {/* FAQ Content */}
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="space-y-10">
          {faqGroups.map((group) => {
            const Icon = group.icon;

            return (
              <section key={group.title}>
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                    <Icon size={21} />
                  </div>

                  <h2 className="text-xl font-bold text-slate-800">
                    {group.title}
                  </h2>
                </div>

                <div className="space-y-3">
                  {group.questions.map((item) => (
                    <details
                      key={item.question}
                      className="group rounded-xl border border-slate-200 bg-white p-4 transition hover:border-teal-200 sm:p-5"
                    >
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate-800 [&::-webkit-details-marker]:hidden">
                        {item.question}

                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-50 text-teal-600 transition group-open:rotate-45 group-open:bg-teal-50">
                          <span className="text-xl font-normal leading-none">
                            +
                          </span>
                        </span>
                      </summary>

                      <p className="mt-4 border-t border-slate-100 pt-4 text-sm leading-7 text-slate-500">
                        {item.answer}
                      </p>
                    </details>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </section>

      {/* Contact CTA */}
      <section className="border-t border-slate-200 bg-white px-4 py-12 sm:py-14">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
            <MessageCircle size={24} />
          </div>

          <h2 className="mt-5 text-2xl font-bold text-slate-800">
            Still have questions?
          </h2>

          <p className="mt-3 text-sm leading-7 text-slate-500">
            Share your feedback, report a problem or suggest a new tool.
          </p>

          <Link
            href="/contact"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-teal-600"
          >
            Contact Us
            <ArrowRight size={17} />
          </Link>
        </div>
      </section>
    </main>
  );
}
