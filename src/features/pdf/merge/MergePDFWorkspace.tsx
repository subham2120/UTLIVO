"use client";

import { useState, useRef, useEffect } from "react";
import {
    UploadCloud,
    FileText,
    Plus,
    ArrowDownAZ,
    Download,
    Trash2,
    Info,
    GripVertical,
    ExternalLink,
    Loader2,
} from "lucide-react";

interface PDFFileItem {
    id: string;
    file: File;
    previewUrl: string;
}

function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function MergePDFWorkspace() {
    const [items, setItems] = useState<PDFFileItem[]>([]);
    const [dragIndex, setDragIndex] = useState<number | null>(null);
    const [overIndex, setOverIndex] = useState<number | null>(null);
    const [isMerging, setIsMerging] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const itemsRef = useRef<PDFFileItem[]>([]);

    useEffect(() => {
        itemsRef.current = items;
    }, [items]);

    useEffect(() => {
        return () => {
            itemsRef.current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
        };
    }, []);

    const addFiles = (fileList: File[]) => {
        setErrorMsg(null);
        const pdfFiles = fileList.filter((file) => file.type === "application/pdf");
        const newItems: PDFFileItem[] = pdfFiles.map((file) => ({
            id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
            file,
            previewUrl: URL.createObjectURL(file),
        }));
        setItems((prev) => [...prev, ...newItems]);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files) return;
        addFiles(Array.from(e.target.files));
        e.target.value = "";
    };

    const handleDropZone = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        if (dragIndex !== null) return;
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            addFiles(Array.from(e.dataTransfer.files));
        }
    };

    const removeFile = (index: number) => {
        setErrorMsg(null);
        setItems((prev) => {
            const target = prev[index];
            if (target) URL.revokeObjectURL(target.previewUrl);
            return prev.filter((_, i) => i !== index);
        });
    };

    const clearAllFiles = () => {
        setErrorMsg(null);
        items.forEach((item) => URL.revokeObjectURL(item.previewUrl));
        setItems([]);
    };

    const sortAlphabetically = () => {
        setItems((prev) =>
            [...prev].sort((a, b) => a.file.name.localeCompare(b.file.name))
        );
    };

    // Real PDF Merge & Download Function
    const handleMergePDFs = async () => {
        if (items.length < 2) return;

        setIsMerging(true);
        setErrorMsg(null);

        try {
          const { PDFDocument } = await import("pdf-lib");
            const mergedPdf = await PDFDocument.create();

            for (const item of items) {
                const arrayBuffer = await item.file.arrayBuffer();
                const pdf = await PDFDocument.load(arrayBuffer);
                const copiedPages = await mergedPdf.copyPages(
                    pdf,
                    pdf.getPageIndices()
                );
                copiedPages.forEach((page) => mergedPdf.addPage(page));
            }

            const mergedPdfBytes = await mergedPdf.save();
            const blob = new Blob([new Uint8Array(mergedPdfBytes)], {
                type: "application/pdf",
            });

            const downloadUrl = URL.createObjectURL(blob);

            const link = document.createElement("a");
            link.href = downloadUrl;
            link.download = `utlivo-merged-${Date.now()}.pdf`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
        } catch (err) {
            console.error("Merge failed:", err);
            setErrorMsg(
                "Merge fail ho gaya. Check karo ki koi PDF password-protected ya corrupted na ho."
            );
        } finally {
            setIsMerging(false);
        }
    };

    const handleCardDragStart = (
        e: React.DragEvent<HTMLDivElement>,
        index: number
    ) => {
        setDragIndex(index);
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", String(index));
    };

    const handleCardDragOver = (
        e: React.DragEvent<HTMLDivElement>,
        index: number
    ) => {
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = "move";
        if (overIndex !== index) {
            setOverIndex(index);
        }
    };

    const handleCardDrop = (
        e: React.DragEvent<HTMLDivElement>,
        dropIndex: number
    ) => {
        e.preventDefault();
        e.stopPropagation();

        const fromIndex =
            dragIndex !== null
                ? dragIndex
                : Number(e.dataTransfer.getData("text/plain"));

        if (
            Number.isNaN(fromIndex) ||
            fromIndex < 0 ||
            fromIndex >= items.length ||
            fromIndex === dropIndex
        ) {
            setDragIndex(null);
            setOverIndex(null);
            return;
        }

        setItems((prev) => {
            const updated = [...prev];
            const [moved] = updated.splice(fromIndex, 1);
            updated.splice(dropIndex, 0, moved);
            return updated;
        });

        setDragIndex(null);
        setOverIndex(null);
    };

    const handleCardDragEnd = () => {
        setDragIndex(null);
        setOverIndex(null);
    };

    return (
        <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
            <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf"
                multiple
                onChange={handleFileChange}
                className="hidden"
            />

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                {/* LEFT BOX: Uploaded Files Area */}
                <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={handleDropZone}
                    className="flex min-h-[420px] flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-8 xl:col-span-9"
                >
                    {/* Top Bar inside Left Box */}
                    <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                        <div>
                            <h2 className="text-sm font-bold text-slate-800">
                                Uploaded PDFs ({items.length})
                            </h2>
                            <p className="text-xs text-slate-500">
                                {items.length === 0
                                    ? "Upload files to see them here"
                                    : "Drag cards to reorder or click to open PDF"}
                            </p>
                        </div>

                        {items.length > 0 && (
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={sortAlphabetically}
                                    title="Sort A to Z"
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:text-teal-700"
                                >
                                    <ArrowDownAZ size={14} />
                                    Sort
                                </button>

                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600"
                                >
                                    <Plus size={14} />
                                    Add more
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Empty Upload State OR Centered Uploaded Cards */}
                    {items.length === 0 ? (
                        <div
                            onClick={() => fileInputRef.current?.click()}
                            className="flex flex-1 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-8 text-center transition-colors hover:border-teal-400 hover:bg-teal-50/30"
                        >
                            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                                <UploadCloud size={26} />
                            </div>

                            <h3 className="text-sm font-bold text-slate-800">
                                Click to upload or drag & drop PDFs
                            </h3>
                            <p className="mt-1 text-xs text-slate-500">
                                Add 2 or more PDF files to merge them together
                            </p>

                            <button
                                type="button"
                                className="mt-5 rounded-xl bg-slate-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-600"
                            >
                                Choose PDF Files
                            </button>
                        </div>
                    ) : (
                        <div className="flex flex-1 flex-wrap items-center justify-center gap-4 py-2">
                            {items.map((item, index) => {
                                const isDragging = dragIndex === index;
                                const isOver = overIndex === index && dragIndex !== index;

                                return (
                                    <div
                                        key={item.id}
                                        draggable
                                        onClick={() =>
                                            window.open(
                                                item.previewUrl,
                                                "_blank",
                                                "noopener,noreferrer"
                                            )
                                        }
                                        onDragStart={(e) => handleCardDragStart(e, index)}
                                        onDragOver={(e) => handleCardDragOver(e, index)}
                                        onDragLeave={() => setOverIndex(null)}
                                        onDrop={(e) => handleCardDrop(e, index)}
                                        onDragEnd={handleCardDragEnd}
                                        title="Click to open PDF"
                                        className={`group flex h-56 w-44 cursor-pointer select-none flex-col justify-between rounded-xl border p-2.5 transition-all active:cursor-grabbing ${isDragging
                                                ? "scale-[0.97] border-teal-400 bg-white opacity-60 shadow-md"
                                                : isOver
                                                    ? "scale-[1.03] border-2 border-teal-500 bg-teal-50/40 shadow-md ring-2 ring-teal-100"
                                                    : "border-slate-200 bg-slate-50/70 hover:border-teal-300 hover:bg-white hover:shadow-sm"
                                            }`}
                                    >
                                        {/* Card Top Controls */}
                                        <div className="mb-1.5 flex w-full items-center justify-between">
                                            <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-600 ring-1 ring-slate-200">
                                                #{index + 1}
                                            </span>

                                            <div className="flex items-center gap-0.5">
                                                <ExternalLink
                                                    size={12}
                                                    className="text-slate-400 opacity-0 transition-opacity group-hover:opacity-100"
                                                />
                                                <GripVertical size={13} className="text-slate-400" />
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        removeFile(index);
                                                    }}
                                                    title="Remove file"
                                                    className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                                >
                                                    <Trash2 size={13} />
                                                </button>
                                            </div>
                                        </div>

                                        {/* Real PDF First-Page Preview */}
                                        <div className="relative flex flex-1 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white">
                                            <iframe
                                                src={`${item.previewUrl}#page=1&toolbar=0&navpanes=0&scrollbar=0&view=Fit`}
                                                title={item.file.name}
                                                className="pointer-events-none h-full w-full border-0"
                                            />
                                            <div className="pointer-events-none absolute inset-0 -z-10 flex flex-col items-center justify-center bg-slate-50">
                                                <FileText size={24} className="text-rose-500" />
                                            </div>
                                        </div>

                                        {/* File Name & Size */}
                                        <div className="mt-2 w-full text-center">
                                            <p
                                                title={item.file.name}
                                                className="truncate text-[11px] font-semibold text-slate-700 group-hover:text-teal-700"
                                            >
                                                {item.file.name}
                                            </p>
                                            <p className="text-[10px] text-slate-400">
                                                {formatFileSize(item.file.size)}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* RIGHT BOX: Merge & Download Panel */}
                <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4 xl:col-span-3">
                    <div>
                        <h1 className="border-b border-slate-100 pb-3 text-lg font-bold text-slate-800">
                            Merge PDF
                        </h1>

                        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-teal-200 bg-teal-50/70 p-3 text-xs leading-5 text-slate-600">
                            <Info size={15} className="mt-0.5 shrink-0 text-teal-600" />
                            <p>
                                Drag and drop PDF cards in the left box to change their merge
                                order.
                            </p>
                        </div>

                        <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3 text-xs">
                            <div className="flex justify-between">
                                <span className="text-slate-500">Total files</span>
                                <span className="font-bold text-slate-800">{items.length}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Total size</span>
                                <span className="font-bold text-slate-800">
                                    {formatFileSize(
                                        items.reduce((acc, item) => acc + item.file.size, 0)
                                    )}
                                </span>
                            </div>
                        </div>

                        {errorMsg && (
                            <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-600">
                                {errorMsg}
                            </p>
                        )}
                    </div>

                    <div className="mt-6 space-y-2">
                        <button
                            type="button"
                            onClick={handleMergePDFs}
                            disabled={items.length < 2 || isMerging}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
                        >
                            {isMerging ? (
                                <>
                                    <Loader2 size={16} className="animate-spin" />
                                    Merging...
                                </>
                            ) : (
                                <>
                                    <Download size={16} />
                                    {items.length < 2
                                        ? "Add 2+ PDFs to Merge"
                                        : "Merge & Download PDF"}
                                </>
                            )}
                        </button>

                        {items.length > 0 && (
                            <button
                                type="button"
                                onClick={clearAllFiles}
                                disabled={isMerging}
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                            >
                                Clear all files
                            </button>
                        )}
                    </div>
                </aside>
            </div>
        </div>
    );
}
