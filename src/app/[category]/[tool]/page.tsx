import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";


import { categories } from "@/data/categories";
import MergePDFWorkspace from "@/features/pdf/merge/MergePDFWorkspace";
import SplitPDFWorkspace from "@/features/pdf/split/SplitPDFWorkspace";
import CompressPDFWorkspace from "@/features/pdf/compress/CompressPDFWorkspace";
import PDFtoJPGWorkspace from "@/features/pdf/to-jpg/PDFtoJPGWorkspace";
import JPGtoPDFWorkspace from "@/features/pdf/jpg-to-pdf/JPGtoPDFWorkspace";
import RotatePDFWorkspace from "@/features/pdf/rotate/RotatePDFWorkspace";
import ProtectPDFWorkspace from "@/features/pdf/protect/ProtectPDFWorkspace";
import WordToPDFWorkspace from "@/features/office/word-to-pdf/WordToPDFWorkspace";
import PDFToWordWorkspace from "@/features/office/pdf-to-word/PDFToWordWorkspace";
import ExcelToPDFWorkspace from "@/features/office/excel/ExcelToPDFWorkspace";
import PowerPointToPDFWorkspace from "@/features/office/powerpoint/PowerPointToPDFWorkspace";
import CSVToPDFWorkspace from "@/features/pdf/convert/CSVToPDFWorkspace";
import PDFToExcelWorkspace from "@/features/office/excel/PDFToExcelWorkspace";
import CSVToExcelWorkspace from "@/features/office/excel/CSVToExcelWorkspace";
import PDFToPowerPointWorkspace from "@/features/office/powerpoint/PDFToPowerPointWorkspace";
import ExcelToCSVWorkspace from "@/features/office/excel/ExcelToCSVWorkspace";
import PDFToCSVWorkspace from "@/features/office/excel/PDFToCSVWorkspace";
import WordToTXTWorkspace from "@/features/office/word/WordToTXTWorkspace";
import TXTToWordWorkspace from "@/features/office/word/TXTToWordWorkspace";
import PDFToTXTWorkspace from "@/features/text/PDFToTXTWorkspace";
import ImageCompressorWorkspace from "@/features/image/optimize/ImageCompressorWorkspace";
import ImageResizerWorkspace from "@/features/image/edit/ImageResizerWorkspace";
import ImageConverterWorkspace from "@/features/image/convert/ImageConverterWorkspace";
import ImageCropperWorkspace from "@/features/image/edit/ImageCropperWorkspace";
import SVGToPDFWorkspace from "@/features/pdf/convert/SVGToPDFWorkspace";
import WordCounterWorkspace from "@/features/text/WordCounterWorkspace";
import CharacterCounterWorkspace from "@/features/text/CharacterCounterWorkspace";
import CaseConverterWorkspace from "@/features/text/CaseConverterWorkspace";
import RemoveDuplicateLinesWorkspace from "@/features/text/RemoveDuplicateLinesWorkspace";
import TextDiffWorkspace from "@/features/text/TextDiffWorkspace";
import JSONFormatterWorkspace from "@/features/developer/JSONFormatterWorkspace";
import JSONValidatorWorkspace from "@/features/developer/JSONValidatorWorkspace";
import Base64Workspace from "@/features/developer/Base64Workspace";
import URLEncoderDecoderWorkspace from "@/features/developer/URLEncoderDecoderWorkspace";
import UUIDGeneratorWorkspace from "@/features/developer/UUIDGeneratorWorkspace";
import JWTDecoderWorkspace from "@/features/developer/JWTDecoderWorkspace";
import AgeCalculatorWorkspace from "@/features/calculator/AgeCalculatorWorkspace";
import PercentageCalculatorWorkspace from "@/features/calculator/PercentageCalculatorWorkspace";
import EMICalculatorWorkspace from "@/features/calculator/EMICalculatorWorkspace";
import GSTCalculatorWorkspace from "@/features/calculator/GSTCalculatorWorkspace";
import BMICalculatorWorkspace from "@/features/calculator/BMICalculatorWorkspace";
import DiscountCalculatorWorkspace from "@/features/calculator/DiscountCalculatorWorkspace";
import QRCodeGeneratorWorkspace from "@/features/qr-barcode/QRCodeGeneratorWorkspace";
import QRCodeScannerWorkspace from "@/features/qr-barcode/QRCodeScannerWorkspace";
import WiFiQRGeneratorWorkspace from "@/features/qr-barcode/WiFiQRGeneratorWorkspace";
import URLQRGeneratorWorkspace from "@/features/qr-barcode/URLQRGeneratorWorkspace";
import BarcodeGeneratorWorkspace from "@/features/qr-barcode/BarcodeGeneratorWorkspace";
import ColorPickerWorkspace from "@/features/color-design/ColorPickerWorkspace";
import HEXToRGBWorkspace from "@/features/color-design/HEXToRGBWorkspace";
import RGBToHEXWorkspace from "@/features/color-design/RGBToHEXWorkspace";
import GradientGeneratorWorkspace from "@/features/color-design/GradientGeneratorWorkspace";
import ContrastCheckerWorkspace from "@/features/color-design/ContrastCheckerWorkspace";
import PaletteGeneratorWorkspace from "@/features/color-design/PaletteGeneratorWorkspace";
import AudioConverterWorkspace from "@/features/audio/AudioConverterWorkspace";
import AudioTrimmerWorkspace from "@/features/audio/AudioTrimmerWorkspace";
import AudioCompressorWorkspace from "@/features/audio/AudioCompressorWorkspace";
import AudioMetadataViewerWorkspace from "@/features/audio/AudioMetadataViewerWorkspace";
import VideoConverterWorkspace from "@/features/video/VideoConverterWorkspace";
import VideoCompressorWorkspace from "@/features/video/VideoCompressorWorkspace";
import VideoTrimmerWorkspace from "@/features/video/VideoTrimmerWorkspace";
import VideoToGifWorkspace from "@/features/video/VideoToGifWorkspace";
import VideoMetadataViewerWorkspace from "@/features/video/VideoMetadataViewerWorkspace";
import ZipCreatorWorkspace from "@/features/file/ZipCreatorWorkspace";
import ZipExtractorWorkspace from "@/features/file/ZipExtractorWorkspace";
import FileTypeCheckerWorkspace from "@/features/file/FileTypeCheckerWorkspace";
import FileSizeConverterWorkspace from "@/features/file/FileSizeConverterWorkspace";
import HashCheckerWorkspace from "@/features/file/HashCheckerWorkspace";
import {
  UnitConverterWorkspace,
  CurrencyConverterWorkspace,
  TimeZoneConverterWorkspace,
  DateDifferenceCalculatorWorkspace,
  DataSizeConverterWorkspace,
  StopwatchWorkspace,
  TimerWorkspace,
} from "@/features/everyday/EverydayWorkspaces";

export const instant = false;

interface ToolPageProps {
  params: Promise<{
    category: string;
    tool: string;
  }>;
}

function createSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default async function ToolPage({ params }: ToolPageProps) {
  const { category: categorySlug, tool: toolSlug } = await params;

  const category = categories.find((item) => item.slug === categorySlug);

  if (!category) {
    notFound();
  }

  const toolName = category.tools.find(
    (item) => createSlug(item) === toolSlug
  );

  if (!toolName) {
    notFound();
  }

  const isMergePDF = categorySlug === "pdf" && toolSlug === "merge-pdf";
  const isSplitPDF = categorySlug === "pdf" && toolSlug === "split-pdf";
  const isCompressPDF = categorySlug === "pdf" && toolSlug === "compress-pdf";
  const isPDFtoJPG = toolSlug === "pdf-to-jpg";
  const isJPGtoPDF = categorySlug === "pdf" && toolSlug === "jpg-to-pdf";
  const isRotatePDF = categorySlug === "pdf" && toolSlug === "rotate-pdf";
  const isProtectPDF = categorySlug === "pdf" && toolSlug === "protect-pdf";
  const isWordToPDF = toolSlug === "word-to-pdf";
  const isPdfToWord = toolSlug === "pdf-to-word";
  const isExcelToPDF = toolSlug === "excel-to-pdf";
  const isPowerPointToPDF = toolSlug === "powerpoint-to-pdf";
  const isCSVtoPDF = toolSlug === "csv-to-pdf";
  const isPDFtoExcel = toolSlug === "pdf-to-excel";
  const isCSVtoExcel = toolSlug === "csv-to-excel";
  const isPdfToPowerPoint = toolSlug === "pdf-to-powerpoint";
  const isExcelToCSV = toolSlug === "excel-to-csv";
  const isPDFtoCSV = toolSlug === "pdf-to-csv";
  const isWordToTXT = toolSlug === "word-to-txt";
  const isTXTToWord = toolSlug === "txt-to-word";
  const isPdfToTXT = toolSlug === "pdf-to-txt";
  const isImageCompressor = categorySlug === "image" && toolSlug === "image-compressor";
  const isImageResizer = categorySlug === "image" && toolSlug === "image-resizer";
  const isImageConverter = categorySlug === "image" && ["jpg-to-png", "png-to-jpg", "image-format-converter"].includes(toolSlug);
  const isImageCropper = categorySlug === "image" && toolSlug === "image-cropper";
  const isSVGtoPDF = categorySlug === "pdf" && toolSlug === "svg-to-pdf";
  const isWordCounter = categorySlug === "text" && toolSlug === "word-counter";
  const isCharacterCounter = categorySlug === "text" && toolSlug === "character-counter";
  const isCaseConverter = categorySlug === "text" && toolSlug === "case-converter";
  const isRemoveDuplicateLines = categorySlug === "text" && toolSlug === "remove-duplicate-lines";
  const isTextDiff = categorySlug === "text" && toolSlug === "text-diff";
  const isJSONFormatter = categorySlug === "developer" && toolSlug === "json-formatter";
  const isJSONValidator = categorySlug === "developer" && toolSlug === "json-validator";
  const isBase64 = categorySlug === "developer" && toolSlug === "base64-encoder-decoder";
  const isURLEncoderDecoder = categorySlug === "developer" && toolSlug === "url-encoder-decoder";
  const isUUIDGenerator = categorySlug === "developer" && toolSlug === "uuid-generator";
  const isJWTDecoder = categorySlug === "developer" && toolSlug === "jwt-decoder";
  const isAgeCalculator = categorySlug === "calculator" && toolSlug === "age-calculator";
  const isPercentageCalculator = categorySlug === "calculator" && toolSlug === "percentage-calculator";
  const isEMICalculator = categorySlug === "calculator" && toolSlug === "emi-calculator";
  const isGSTCalculator = categorySlug === "calculator" && toolSlug === "gst-calculator";
  const isBMICalculator = categorySlug === "calculator" && toolSlug === "bmi-calculator";
  const isDiscountCalculator = categorySlug === "calculator" && toolSlug === "discount-calculator";
  const isQRCodeGenerator = categorySlug === "qr-barcode" && toolSlug === "qr-code-generator";
  const isQRCodeScanner = categorySlug === "qr-barcode" && toolSlug === "qr-code-scanner";
  const isWiFiQRGenerator = categorySlug === "qr-barcode" && toolSlug === "wi-fi-qr-generator";
  const isURLQRGenerator = categorySlug === "qr-barcode" && toolSlug === "url-qr-generator";
  const isBarcodeGenerator = categorySlug === "qr-barcode" && toolSlug === "barcode-generator";
  const isColorPicker = categorySlug === "color-design" && toolSlug === "color-picker";
  const isHEXToRGB = categorySlug === "color-design" && toolSlug === "hex-to-rgb";
  const isRGBToHEX = categorySlug === "color-design" && toolSlug === "rgb-to-hex";
  const isGradientGenerator = categorySlug === "color-design" && toolSlug === "gradient-generator";
  const isContrastChecker = categorySlug === "color-design" && toolSlug === "contrast-checker";
  const isPaletteGenerator = categorySlug === "color-design" && toolSlug === "palette-generator";
  const isAudioConverter = categorySlug === "audio" && toolSlug === "audio-converter";
  const isAudioTrimmer = categorySlug === "audio" && toolSlug === "audio-trimmer";
  const isAudioCompressor = categorySlug === "audio" && toolSlug === "audio-compressor";
  const isAudioMetadataViewer = categorySlug === "audio" && toolSlug === "audio-metadata-viewer";
  const isVideoConverter = categorySlug === "video" && toolSlug === "video-converter";
  const isVideoCompressor = categorySlug === "video" && toolSlug === "video-compressor";
  const isVideoTrimmer = categorySlug === "video" && toolSlug === "video-trimmer";
  const isVideoToGif = categorySlug === "video" && toolSlug === "video-to-gif";
  const isVideoMetadataViewer = categorySlug === "video" && toolSlug === "video-metadata-viewer";
  const isZipCreator = categorySlug === "file" && toolSlug === "zip-creator";
  const isZipExtractor = categorySlug === "file" && toolSlug === "zip-extractor";
  const isFileTypeChecker = categorySlug === "file" && toolSlug === "file-type-checker";
  const isFileSizeConverter = categorySlug === "file" && toolSlug === "file-size-converter";
  const isHashChecker = categorySlug === "file" && toolSlug === "hash-checker";
  const isUnitConverter =
    categorySlug === "everyday" && toolSlug === "unit-converter";

  const isCurrencyConverter =
    categorySlug === "everyday" && toolSlug === "currency-converter";

  const isTimeZoneConverter =
    categorySlug === "everyday" && toolSlug === "time-zone-converter";

  const isDateDifferenceCalculator =
    categorySlug === "everyday" && toolSlug === "date-difference-calculator";

  const isDataSizeConverter =
    categorySlug === "everyday" && toolSlug === "data-size-converter";

  const isStopwatch =
    categorySlug === "everyday" && toolSlug === "stopwatch";

  const isTimer =
    categorySlug === "everyday" && toolSlug === "timer";

  return (
    <main className="flex min-h-[calc(100vh-4rem)] flex-col bg-slate-50">
      {/* Top Tool Switcher Pills Bar */}
      <div className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-start gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Link
            href={`/${category.slug}`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-300 hover:text-teal-600"
          >
            <ArrowLeft size={14} />
            {category.name}
          </Link>

          <span className="h-4 w-px shrink-0 bg-slate-200" />

          {category.tools.map((item) => {
            const itemSlug = createSlug(item);
            const isActive = itemSlug === toolSlug;

            return (
              <Link
                key={item}
                href={`/${category.slug}/${itemSlug}`}
                className={`inline-flex shrink-0 whitespace-nowrap items-center rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${isActive
                  ? "border-slate-700 bg-slate-700 text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:bg-teal-50/50 hover:text-teal-700"
                  }`}
              >
                {item}
              </Link>
            );
          })}
        </div>
      </div>
      {/* Workspace Area */}
      {isMergePDF ? (
        <MergePDFWorkspace />
      ) : isSplitPDF ? (
        <SplitPDFWorkspace />
      ) : isCompressPDF ? (
        <CompressPDFWorkspace />
      ) : isPDFtoJPG ? (
        <PDFtoJPGWorkspace />
      ) : isJPGtoPDF ? (
        <JPGtoPDFWorkspace />
      ) : isRotatePDF ? (
        <RotatePDFWorkspace />
      ) : isProtectPDF ? (
        <ProtectPDFWorkspace />
      ) : isWordToPDF ? (
        <WordToPDFWorkspace />
      ) : isPdfToWord ? (
        <PDFToWordWorkspace />
      ) : isExcelToPDF ? (
        <ExcelToPDFWorkspace />
      ) : isPowerPointToPDF ? (
        <PowerPointToPDFWorkspace />
      ) : isCSVtoPDF ? (
        <CSVToPDFWorkspace />
      ) : isPDFtoExcel ? (
        <PDFToExcelWorkspace />
      ) : isCSVtoExcel ? (
        <CSVToExcelWorkspace />
      ) : isPdfToPowerPoint ? (
        <PDFToPowerPointWorkspace />
      ) : isExcelToCSV ? (
        <ExcelToCSVWorkspace />
      ) : isPDFtoCSV ? (
        <PDFToCSVWorkspace />
      ) : isWordToTXT ? (
        <WordToTXTWorkspace />
      ) : isTXTToWord ? (
        <TXTToWordWorkspace />
      ) : isPdfToTXT ? (
        <PDFToTXTWorkspace />
      ) : isImageCompressor ? (
        <ImageCompressorWorkspace />
      ) : isImageResizer ? (
        <ImageResizerWorkspace />
      ) : isImageConverter ? (
        <ImageConverterWorkspace />
      ) : isImageCropper ? (
        <ImageCropperWorkspace />
      ) : isSVGtoPDF ? (
        <SVGToPDFWorkspace />
      ) : isWordCounter ? (
        <WordCounterWorkspace />
      ) : isCharacterCounter ? (
        <CharacterCounterWorkspace />
      ) : isCaseConverter ? (
        <CaseConverterWorkspace />
      ) : isRemoveDuplicateLines ? (
        <RemoveDuplicateLinesWorkspace />
      ) : isTextDiff ? (
        <TextDiffWorkspace />
      ) : isJSONFormatter ? (
        <JSONFormatterWorkspace />
      ) : isJSONValidator ? (
        <JSONValidatorWorkspace />
      ) : isBase64 ? (
        <Base64Workspace />
      ) : isURLEncoderDecoder ? (
        <URLEncoderDecoderWorkspace />
      ) : isUUIDGenerator ? (
        <UUIDGeneratorWorkspace />
      ) : isJWTDecoder ? (
        <JWTDecoderWorkspace />
      ) : isAgeCalculator ? (
        <AgeCalculatorWorkspace />
      ) : isPercentageCalculator ? (
        <PercentageCalculatorWorkspace />
      ) : isEMICalculator ? (
        <EMICalculatorWorkspace />
      ) : isGSTCalculator ? (
        <GSTCalculatorWorkspace />
      ) : isBMICalculator ? (
        <BMICalculatorWorkspace />
      ) : isDiscountCalculator ? (
        <DiscountCalculatorWorkspace />
      ) : isQRCodeGenerator ? (
        <QRCodeGeneratorWorkspace />
      ) : isQRCodeScanner ? (
        <QRCodeScannerWorkspace />
      ) : isWiFiQRGenerator ? (
        <WiFiQRGeneratorWorkspace />
      ) : isURLQRGenerator ? (
        <URLQRGeneratorWorkspace />
      ) : isBarcodeGenerator ? (
        <BarcodeGeneratorWorkspace />
      ) : isColorPicker ? (
        <ColorPickerWorkspace />
      ) : isHEXToRGB ? (
        <HEXToRGBWorkspace />
      ) : isRGBToHEX ? (
        <RGBToHEXWorkspace />
      ) : isGradientGenerator ? (
        <GradientGeneratorWorkspace />
      ) : isContrastChecker ? (
        <ContrastCheckerWorkspace />
      ) : isPaletteGenerator ? (
        <PaletteGeneratorWorkspace />
      ) : isAudioConverter ? (
        <AudioConverterWorkspace />
      ) : isAudioTrimmer ? (
        <AudioTrimmerWorkspace />
      ) : isAudioCompressor ? (
        <AudioCompressorWorkspace />
      ) : isAudioMetadataViewer ? (
        <AudioMetadataViewerWorkspace />
      ) : isVideoConverter ? (
        <VideoConverterWorkspace />
      ) : isVideoCompressor ? (
        <VideoCompressorWorkspace />
      ) : isVideoTrimmer ? (
        <VideoTrimmerWorkspace />
      ) : isVideoToGif ? (
        <VideoToGifWorkspace />
      ) : isVideoMetadataViewer ? (
        <VideoMetadataViewerWorkspace />
      ) : isZipCreator ? (
        <ZipCreatorWorkspace />
      ) : isZipExtractor ? (
        <ZipExtractorWorkspace />
      ) : isFileTypeChecker ? (
        <FileTypeCheckerWorkspace />
      ) : isFileSizeConverter ? (
        <FileSizeConverterWorkspace />
      ) : isHashChecker ? (
        <HashCheckerWorkspace />
      ) : isUnitConverter ? (
        <UnitConverterWorkspace />
      ) : isCurrencyConverter ? (
        <CurrencyConverterWorkspace />
      ) : isTimeZoneConverter ? (
        <TimeZoneConverterWorkspace />
      ) : isDateDifferenceCalculator ? (
        <DateDifferenceCalculatorWorkspace />
      ) : isDataSizeConverter ? (
        <DataSizeConverterWorkspace />
      ) : isStopwatch ? (
        <StopwatchWorkspace />
      ) : isTimer ? (
        <TimerWorkspace />) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <h2 className="text-lg font-bold text-slate-800">
            {toolName}
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            This tool workspace will be implemented next.
          </p>
        </section>
      )}
    </main>
  );
}
