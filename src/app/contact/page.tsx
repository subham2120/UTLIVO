
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  MessageSquare,
  Bug,
  Lightbulb,
  ShieldCheck,
  Copy,
  CheckCircle2,
  ArrowRight,
  Send,
  Info,
} from "lucide-react";

const topics = [
  "General Feedback",
  "Report a Bug",
  "Feature Request",
  "Privacy Concern",
  "Other",
];

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState(topics[0]);
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setCopied(false);

    const contactMessage = [
      "EZLIVO Contact Message",
      "",
      `Name: ${name}`,
      `Email: ${email}`,
      `Topic: ${topic}`,
      "",
      "Message:",
      message,
    ].join("\n");

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard is not supported in this browser.");
      }

      await navigator.clipboard.writeText(contactMessage);
      setCopied(true);
    } catch {
      setError(
        "Could not copy automatically. Please allow clipboard access and try again."
      );
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      {/* Hero */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 text-center sm:px-6 sm:py-16 lg:px-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
            <MessageSquare size={27} />
          </div>

          <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-teal-600">
            GET IN TOUCH
          </p>

          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-800 sm:text-5xl">
            Contact EZLIVO
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-slate-500 sm:text-base">
            Have feedback, found a problem or have an idea?
            We would love to hear what you think about EZLIVO.
          </p>
        </div>
      </section>

      {/* Contact Content */}
      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:px-8">
        {/* Left Information */}
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-600">
            WE ARE LISTENING
          </p>

          <h2 className="mt-3 text-2xl font-bold text-slate-800 sm:text-3xl">
            How can we help?
          </h2>

          <p className="mt-4 text-sm leading-7 text-slate-500">
            Your suggestions and feedback help us improve the platform
            and make our tools more useful.
          </p>

          <div className="mt-8 space-y-4">
            <div className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                <MessageSquare size={21} />
              </div>
              <div>
                <h3 className="font-semibold text-slate-800">
                  General Feedback
                </h3>
                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Share your experience and suggestions.
                </p>
              </div>
            </div>

            <div className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <Bug size={21} />
              </div>
              <div>
                <h3 className="font-semibold text-slate-800">
                  Report a Problem
                </h3>
                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Tell us about errors or tools that are not working.
                </p>
              </div>
            </div>

            <div className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                <Lightbulb size={21} />
              </div>
              <div>
                <h3 className="font-semibold text-slate-800">
                  Suggest a Feature
                </h3>
                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Tell us which tools or improvements you would like.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-teal-100 bg-teal-50 p-5">
            <div className="flex items-center gap-2 font-semibold text-teal-800">
              <ShieldCheck size={19} />
              Privacy matters
            </div>
            <p className="mt-2 text-sm leading-6 text-teal-800/80">
              This contact form does not upload or store your message.
              It only copies the message to your clipboard when you submit.
            </p>
          </div>
        </div>

        {/* Right Contact Form */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          <h2 className="text-xl font-bold text-slate-800">
            Send us your feedback
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Complete the form and copy your message.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div>
              <label
                htmlFor="contact-name"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Your Name
              </label>
              <input
                id="contact-name"
                type="text"
                required
                maxLength={100}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Enter your name"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              />
            </div>

            <div>
              <label
                htmlFor="contact-email"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Email Address
              </label>
              <input
                id="contact-email"
                type="email"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              />
            </div>

            <div>
              <label
                htmlFor="contact-topic"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                What is this about?
              </label>
              <select
                id="contact-topic"
                value={topic}
                onChange={(event) => setTopic(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              >
                {topics.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="contact-message"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Your Message
              </label>
              <textarea
                id="contact-message"
                required
                minLength={10}
                maxLength={3000}
                rows={6}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Write your message here..."
                className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              />
              <p className="mt-1 text-right text-xs text-slate-400">
                {message.length}/3000 characters
              </p>
            </div>

            {error && (
              <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {copied && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-xl bg-teal-50 p-3 text-sm font-medium text-teal-700"
              >
                <CheckCircle2 size={18} />
                Message copied! Paste it into your email or support channel.
              </div>
            )}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-700 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-teal-600"
            >
              {copied ? <Copy size={17} /> : <Send size={17} />}
              {copied ? "Copy Again" : "Copy Message"}
            </button>

            <div className="flex items-start gap-2 text-xs leading-5 text-slate-400">
              <Info size={15} className="mt-0.5 shrink-0" />
              This button copies your message. It does not send it to EZLIVO.
              Your information is not saved by this form.
            </div>
          </form>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="border-t border-slate-200 bg-white px-4 py-12 text-center">
        <h2 className="text-2xl font-bold text-slate-800">
          Explore EZLIVO
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          Discover useful tools for your everyday digital work.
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
