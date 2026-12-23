"use client";

import { useEffect, useRef, useState } from "react";
import type { PDFDocumentLoadingTask } from "pdfjs-dist";
import type { ChangeEvent, DragEvent } from "react";
import {
    UploadCloud,
    Download,
    ShieldCheck,
    Info,
    Trash2,
    Loader2,
    CheckCircle2,
} from "lucide-react";
import type { Paragraph } from "docx";

const MAX_FILE_SIZE = 25 * 1024 * 1024;
const MAX_PAGES = 100;

interface ExtractedTextItem {
    str: string;
    x: number;
    y: number;
}

interface TextLine {
    y: number;
    items: ExtractedTextItem[];
}

function groupTextIntoLines(items: ExtractedTextItem[]): string[] {
    const sortedItems = [...items].sort((a, b) => {
        if (Math.abs(a.y - b.y) > 3) {
            return b.y - a.y;
        }
        return a.x - b.x;
    });

    const lines: TextLine[] = [];

    for (const item of sortedItems) {
        const existingLine = lines.find((line) => Math.abs(line.y - item.y) <= 3);

        if (existingLine) {
            existingLine.items.push(item);
        } else {
            lines.push({
                y: item.y,
                items: [item],
            });
        }
    }

    return lines
        .sort((a, b) => b.y - a.y)
        .map((line) =>
            line.items
                .sort((a, b) => a.x - b.x)
                .map((item) => item.str.trim())
                .filter(Boolean)
                .join(" ")
                .replace(/\s+/g, " ")
                .trim()
        )
        .filter(Boolean);
}

function formatFileSize(bytes: number): string {
    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function PDFToWordWorkspace() {
    const inputRef = useRef<HTMLInputElement>(null);

    const [file, setFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    const [isDragging, setIsDragging] = useState(false);
    const [isConverting, setIsConverting] = useState(false);
    const [preservePageBreaks, setPreservePageBreaks] = useState(true);

    const [progress, setProgress] = useState(0);
    const [progressText, setProgressText] = useState("");

    const [pageCount, setPageCount] = useState(0);
    const [extractedLineCount, setExtractedLineCount] = useState(0);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        return () => {
            if (previewUrl) {
                URL.revokeObjectURL(previewUrl);
            }
        };
    }, [previewUrl]);

    const loadFile = (selectedFile: File) => {
        setError("");
        setSuccess("");
        setProgress(0);
        setPageCount(0);
        setExtractedLineCount(0);

        if (!selectedFile.name.toLowerCase().endsWith(".pdf")) {
            setError("Please select a valid PDF file.");
            return;
        }

        if (selectedFile.size > MAX_FILE_SIZE) {
            setError("File size must be less than 25 MB.");
            return;
        }

        setFile(selectedFile);
        setPreviewUrl(URL.createObjectURL(selectedFile));
    };

    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        const selectedFile = event.target.files?.[0];
        if (selectedFile) {
            loadFile(selectedFile);
        }
        event.target.value = "";
    };

    const handleDrop = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        setIsDragging(false);

        const selectedFile = event.dataTransfer.files?.[0];
        if (selectedFile) {
            loadFile(selectedFile);
        }
    };

    const resetWorkspace = () => {
        setFile(null);
        setPreviewUrl(null);
        setError("");
        setSuccess("");
        setProgress(0);
        setProgressText("");
        setPageCount(0);
        setExtractedLineCount(0);

        if (inputRef.current) {
            inputRef.current.value = "";
        }
    };

    const convertToWord = async () => {
                if (!file) {
            setError("Please upload a PDF file first.");
            return;
        }

        setError("");
        setSuccess("");
        setProgress(0);
        setIsConverting(true);

        let loadingTask: PDFDocumentLoadingTask | null = null;



        try {
            const { Document, Packer, Paragraph: ParagraphConstructor, TextRun } = await import("docx");
            setProgressText("Loading PDF processing engine...");
            const pdfjs = await import("pdfjs-dist");
            pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

            const fileData = new Uint8Array(await file.arrayBuffer());
            loadingTask = pdfjs.getDocument({ data: fileData });

            setProgressText("Reading PDF document...");
            const pdf = await loadingTask.promise;

            if (pdf.numPages > MAX_PAGES) {
                throw new Error(
                    `This PDF has ${pdf.numPages} pages. Maximum supported pages: ${MAX_PAGES}.`
                );
            }

            setPageCount(pdf.numPages);

            const extractedPages: string[][] = [];
            let totalLines = 0;

            for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
                setProgressText(
                    `Extracting text from page ${pageNumber} of ${pdf.numPages}...`
                );

                const page = await pdf.getPage(pageNumber);
                const textContent = await page.getTextContent();
                const textItems: ExtractedTextItem[] = [];

                for (const item of textContent.items) {
                    if (
                        "str" in item &&
                        "transform" in item &&
                        typeof item.str === "string" &&
                        Array.isArray(item.transform)
                    ) {
                        const x = Number(item.transform[4]);
                        const y = Number(item.transform[5]);

                        if (item.str.trim()) {
                            textItems.push({ str: item.str, x, y });
                        }
                    }
                }

                const pageLines = groupTextIntoLines(textItems);
                extractedPages.push(pageLines);
                totalLines += pageLines.length;

                setProgress(Math.round((pageNumber / pdf.numPages) * 70));
                page.cleanup();
            }

            if (totalLines === 0) {
                throw new Error("NO_TEXT_FOUND");
            }

            setExtractedLineCount(totalLines);
            setProgressText("Creating Word document...");

            const paragraphs: Paragraph[] = [];

            extractedPages.forEach((pageLines, pageIndex) => {
                pageLines.forEach((line, lineIndex) => {
                    paragraphs.push(
                        new ParagraphConstructor({
                            children: [
                                new TextRun({
                                    text: line,
                                    font: "Arial",
                                    size: 22,
                                }),
                            ],
                            spacing: { after: 100 },
                            pageBreakBefore:
                                preservePageBreaks && pageIndex > 0 && lineIndex === 0,
                        })
                    );
                });
            });

            const wordDocument = new Document({
                sections: [
                    {
                        properties: {
                            page: {
                                margin: { top: 900, right: 900, bottom: 900, left: 900 },
                            },
                        },
                        children: paragraphs,
                    },
                ],
            });

            setProgress(85);
            setProgressText("Generating DOCX file...");

            const blob = await Packer.toBlob(wordDocument);
            const outputName = file.name.replace(/\.pdf$/i, "") + ".docx";

            const downloadUrl = URL.createObjectURL(blob);
            const anchor = document.createElement("a");
            anchor.href = downloadUrl;
            anchor.download = outputName;
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();

            window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1500);

            setProgress(100);
            setProgressText("Conversion completed.");
            setSuccess(
                `Successfully converted ${pdf.numPages} page(s) into a Word document.`
            );
        } catch (err) {
            console.error("PDF to Word conversion error:", err);

            if (err instanceof Error && err.message === "NO_TEXT_FOUND") {
                setError(
                    "No selectable text was found. This may be a scanned PDF. OCR support is not available in this version."
                );
            } else {
                setError(
                    err instanceof Error
                        ? err.message
                        : "Unable to convert this PDF. Please try another file."
                );
            }

            setProgressText("");
        } finally {
            if (loadingTask) {
                try {
                                await loadingTask.destroy();
                } catch (destroyError) {
                    console.warn("PDF processing cleanup warning:", destroyError);
                }
            }
            setIsConverting(false);
        }
    };

    return (
        <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
            <input
                ref={inputRef}
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleFileChange}
                className="hidden"
            />

            {/* Fixed height 2-box grid so page never stretches or scrolls */}
            <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-11rem)] lg:grid-cols-12">
                {/* LEFT BOX: Upload Area & Full-Height PDF Preview */}
                <div
                    onDragOver={(event) => {
                        event.preventDefault();
                        setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    className={`flex min-h-[420px] flex-col overflow-hidden rounded-2xl border p-4 shadow-sm transition-colors lg:col-span-8 lg:h-full xl:col-span-9 ${isDragging
                        ? "border-teal-400 bg-teal-50/40"
                        : "border-slate-200 bg-white"
                        }`}
                >
                    {/* Header */}
                    <div className="mb-4 flex shrink-0 items-center justify-between border-b border-slate-100 pb-3">
                        <div className="min-w-0">
                            <h2 className="truncate text-sm font-bold text-slate-800">
                                {file ? file.name : "Upload PDF Document"}
                            </h2>
                            <p className="text-xs text-slate-500">
                                {file
                                    ? `${formatFileSize(file.size)}${pageCount > 0 ? ` · ${pageCount} pages` : ""
                                    }`
                                    : "PDF format only · Maximum size 25 MB"}
                            </p>
                        </div>

                        {file && (
                            <button
                                type="button"
                                onClick={resetWorkspace}
                                disabled={isConverting}
                                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                            >
                                <Trash2 size={14} />
                                Remove
                            </button>
                        )}
                    </div>

                    {/* Empty Upload State */}
                    {!file && (
                        <div
                            onClick={() => inputRef.current?.click()}
                            className="flex flex-1 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-8 text-center transition-colors hover:border-teal-400 hover:bg-teal-50/30"
                        >
                            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                                <UploadCloud size={26} />
                            </div>

                            <h3 className="text-sm font-bold text-slate-800">
                                Click to upload or drag & drop PDF
                            </h3>
                            <p className="mt-1 text-xs text-slate-500">
                                Extract text and convert PDF into editable Word (DOCX)
                            </p>

                            <button
                                type="button"
                                className="mt-5 rounded-xl bg-slate-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600"
                            >
                                Choose PDF File
                            </button>
                        </div>
                    )}

                    {/* PDF Preview */}
                    {file && previewUrl && (
                        <div className="flex-1 overflow-hidden rounded-xl border border-slate-200 bg-white">
                            <iframe
                                src={`${previewUrl}#toolbar=0&navpanes=0`}
                                title="PDF document preview"
                                className="h-full w-full border-0"
                            />
                        </div>
                    )}

                    {/* Privacy Footer */}
                    <div className="mt-4 flex shrink-0 items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                        <ShieldCheck size={14} className="text-teal-600" />
                        Your PDF is processed locally in your browser.
                    </div>
                </div>

                {/* RIGHT BOX: Locked Height Conversion Settings & Action Button */}
                <aside className="flex flex-col justify-between overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4 lg:h-full xl:col-span-3">
                    <div>
                        <h1 className="border-b border-slate-100 pb-3 text-lg font-bold text-slate-800">
                            PDF to Word
                        </h1>

                        <div className="mt-4 space-y-4">
                            {/* Preserve Page Breaks */}
                            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                                <input
                                    type="checkbox"
                                    checked={preservePageBreaks}
                                    onChange={(event) =>
                                        setPreservePageBreaks(event.target.checked)
                                    }
                                    disabled={isConverting}
                                    className="mt-0.5 h-4 w-4 accent-teal-600"
                                />
                                <span>
                                    <span className="block text-xs font-semibold text-slate-700">
                                        Preserve page breaks
                                    </span>
                                    <span className="mt-0.5 block text-[11px] text-slate-500">
                                        Start each PDF page on a new Word page.
                                    </span>
                                </span>
                            </label>

                            {/* Progress Bar */}
                            {isConverting && (
                                <div className="space-y-1.5">
                                    <div className="flex justify-between text-[11px] font-medium text-slate-600">
                                        <span className="truncate pr-2">{progressText}</span>
                                        <span>{progress}%</span>
                                    </div>
                                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                                        <div
                                            className="h-full rounded-full bg-teal-600 transition-all duration-300"
                                            style={{ width: `${progress}%` }}
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Conversion Details */}
                            <div className="space-y-2 rounded-xl bg-slate-50 p-3 text-xs">
                                <div className="flex justify-between">
                                    <span className="text-slate-500">Format</span>
                                    <span className="font-bold text-slate-800">PDF → DOCX</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-500">Pages processed</span>
                                    <span className="font-bold text-slate-800">
                                        {pageCount || "—"}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-500">Lines extracted</span>
                                    <span className="font-bold text-slate-800">
                                        {extractedLineCount || "—"}
                                    </span>
                                </div>
                            </div>

                            {/* Info Note */}
                            <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white p-3 text-[11px] leading-4 text-slate-500">
                                <Info size={14} className="mt-0.5 shrink-0 text-teal-600" />
                                <ul className="space-y-1">
                                    <li>Max 25 MB / 100 pages.</li>
                                    <li>Scanned PDFs need OCR (not included).</li>
                                    <li>Text-based PDFs work best.</li>
                                </ul>
                            </div>
                        </div>

                        {error && (
                            <p
                                role="alert"
                                className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-600"
                            >
                                {error}
                            </p>
                        )}

                        {success && (
                            <p
                                role="status"
                                className="mt-4 flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 p-2.5 text-xs text-teal-700"
                            >
                                <CheckCircle2 size={15} className="shrink-0" />
                                {success}
                            </p>
                        )}
                    </div>

                    <div className="mt-6 space-y-2">
                        <button
                            type="button"
                            onClick={convertToWord}
                            disabled={!file || isConverting}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
                        >
                            {isConverting ? (
                                <>
                                    <Loader2 size={16} className="animate-spin" />
                                    Converting...
                                </>
                            ) : (
                                <>
                                    <Download size={16} />
                                    Convert to Word
                                </>
                            )}
                        </button>

                        {file && (
                            <button
                                type="button"
                                onClick={resetWorkspace}
                                disabled={isConverting}
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:text-teal-600 disabled:opacity-50"
                            >
                                Convert Another PDF
                            </button>
                        )}
                    </div>
                </aside>
            </div>
        </div>
    );
}
