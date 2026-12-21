
import {
  FileText,
  Image,
  Files,
  Type,
  Code2,
  Calculator,
  QrCode,
  Palette,
  AudioLines,
  Video,
  Folder,
  CalendarDays,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

export interface Category {
  slug: string;
  name: string;
  description: string;
  icon: LucideIcon;
  tools: string[];
}

export const categories: Category[] = [
  // PDF Tools
  {
    slug: "pdf",
    name: "PDF Tools",
    description: "Convert, organize, protect and manage PDF files.",
    icon: FileText,
    tools: [
      "Merge PDF",
      "Split PDF",
      "Compress PDF",
      "Word to PDF",
      "Excel to PDF",
      "PowerPoint to PDF",
      "PDF to Word",
      "PDF to Excel",
      "PDF to PowerPoint",
      "PDF to JPG",
      "JPG to PDF",
      "CSV to PDF",
      "PDF to CSV",
      "PDF to TXT",
      "Protect PDF",
      "Rotate PDF",
    ],
  },

  // Image Tools
  {
    slug: "image",
    name: "Image Tools",
    description: "Compress, resize, crop and convert images.",
    icon: Image,
    tools: [
      "Image Compressor",
      "Image Resizer",
      "Image Cropper",
      "JPG to PNG",
      "PNG to JPG",
    ],
  },

  // Office Tools
  {
    slug: "office",
    name: "Office Tools",
    description: "Convert and manage Word, Excel, CSV and text files.",
    icon: Files,
    tools: [
      "Word to TXT",
      "TXT to Word",
      "CSV to Excel",
      "Excel to CSV",
    ],
  },

  // Text Tools
  {
    slug: "text",
    name: "Text Tools",
    description: "Count, format, clean and transform text.",
    icon: Type,
    tools: [
      "Word Counter",
      "Character Counter",
      "Case Converter",
      "Remove Duplicate Lines",
      "Text Diff",
    ],
  },

  // Developer Tools
  {
    slug: "developer",
    name: "Developer Tools",
    description: "Useful utilities for developers and programmers.",
    icon: Code2,
    tools: [
      "JSON Formatter",
      "JSON Validator",
      "Base64 Encoder / Decoder",
      "URL Encoder / Decoder",
      "UUID Generator",
      "JWT Decoder",
    ],
  },

  // Calculators
  {
    slug: "calculator",
    name: "Calculators",
    description: "Simple calculators for everyday calculations.",
    icon: Calculator,
    tools: [
      "Age Calculator",
      "Percentage Calculator",
      "EMI Calculator",
      "GST Calculator",
      "BMI Calculator",
      "Discount Calculator",
    ],
  },

  // QR & Barcode Tools
  {
    slug: "qr-barcode",
    name: "QR & Barcode Tools",
    description: "Create QR codes and generate barcodes.",
    icon: QrCode,
    tools: [
      "QR Code Generator",
      "QR Code Scanner",
      "Wi-Fi QR Generator",
      "URL QR Generator",
      "Barcode Generator",
    ],
  },

  // Color & Design Tools
  {
    slug: "color-design",
    name: "Color & Design Tools",
    description: "Pick colors, create gradients and build palettes.",
    icon: Palette,
    tools: [
      "Color Picker",
      "HEX to RGB",
      "RGB to HEX",
      "Gradient Generator",
      "Contrast Checker",
      "Palette Generator",
    ],
  },

  // Audio Tools
  {
    slug: "audio",
    name: "Audio Tools",
    description: "Convert, trim and optimize audio files.",
    icon: AudioLines,
    tools: [
      "Audio Converter",
      "Audio Trimmer",
      "Audio Compressor",
      "Audio Metadata Viewer",
    ],
  },

  // Video Tools
  {
    slug: "video",
    name: "Video Tools",
    description: "Convert, trim and optimize video files.",
    icon: Video,
    tools: [
      "Video Converter",
      "Video Compressor",
      "Video Trimmer",
      "Video to GIF",
      "Video Metadata Viewer",
    ],
  },

  // File Tools
  {
    slug: "file",
    name: "File Tools",
    description: "Manage, inspect and organize your files.",
    icon: Folder,
    tools: [
      "ZIP Creator",
      "ZIP Extractor",
      "File Type Checker",
      "File Size Converter",
      "Hash Checker",
    ],
  },

  // Everyday Utilities
  {
    slug: "everyday",
    name: "Everyday Utilities",
    description: "Helpful tools for daily tasks and calculations.",
    icon: CalendarDays,
    tools: [
      "Unit Converter",
      "Currency Converter",
      "Time Zone Converter",
      "Date Difference Calculator",
      "Data Size Converter",
      "Stopwatch",
      "Timer",
    ],
  },
];
