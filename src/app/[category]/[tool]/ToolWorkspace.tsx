"use client";

import dynamic from "next/dynamic";

const MergePDFWorkspace = dynamic(() => import("@/features/pdf/merge/MergePDFWorkspace"));
const SplitPDFWorkspace = dynamic(() => import("@/features/pdf/split/SplitPDFWorkspace"));
const CompressPDFWorkspace = dynamic(() => import("@/features/pdf/compress/CompressPDFWorkspace"));
const PDFtoJPGWorkspace = dynamic(() => import("@/features/pdf/to-jpg/PDFtoJPGWorkspace"));
const JPGtoPDFWorkspace = dynamic(() => import("@/features/pdf/jpg-to-pdf/JPGtoPDFWorkspace"));
const RotatePDFWorkspace = dynamic(() => import("@/features/pdf/rotate/RotatePDFWorkspace"));
const ProtectPDFWorkspace = dynamic(() => import("@/features/pdf/protect/ProtectPDFWorkspace"));
const WordToPDFWorkspace = dynamic(() => import("@/features/office/word-to-pdf/WordToPDFWorkspace"));
const PDFToWordWorkspace = dynamic(() => import("@/features/office/pdf-to-word/PDFToWordWorkspace"));
const ExcelToPDFWorkspace = dynamic(() => import("@/features/office/excel/ExcelToPDFWorkspace"));
const PowerPointToPDFWorkspace = dynamic(() => import("@/features/office/powerpoint/PowerPointToPDFWorkspace"));
const CSVToPDFWorkspace = dynamic(() => import("@/features/pdf/convert/CSVToPDFWorkspace"));
const PDFToExcelWorkspace = dynamic(() => import("@/features/office/excel/PDFToExcelWorkspace"));
const CSVToExcelWorkspace = dynamic(() => import("@/features/office/excel/CSVToExcelWorkspace"));
const PDFToPowerPointWorkspace = dynamic(() => import("@/features/office/powerpoint/PDFToPowerPointWorkspace"));
const ExcelToCSVWorkspace = dynamic(() => import("@/features/office/excel/ExcelToCSVWorkspace"));
const PDFToCSVWorkspace = dynamic(() => import("@/features/office/excel/PDFToCSVWorkspace"));
const WordToTXTWorkspace = dynamic(() => import("@/features/office/word/WordToTXTWorkspace"));
const TXTToWordWorkspace = dynamic(() => import("@/features/office/word/TXTToWordWorkspace"));
const PDFToTXTWorkspace = dynamic(() => import("@/features/text/PDFToTXTWorkspace"));
const ImageCompressorWorkspace = dynamic(() => import("@/features/image/optimize/ImageCompressorWorkspace"));
const ImageResizerWorkspace = dynamic(() => import("@/features/image/edit/ImageResizerWorkspace"));
const ImageConverterWorkspace = dynamic(() => import("@/features/image/convert/ImageConverterWorkspace"));
const ImageCropperWorkspace = dynamic(() => import("@/features/image/edit/ImageCropperWorkspace"));
const SVGToPDFWorkspace = dynamic(() => import("@/features/pdf/convert/SVGToPDFWorkspace"));
const WordCounterWorkspace = dynamic(() => import("@/features/text/WordCounterWorkspace"));
const CharacterCounterWorkspace = dynamic(() => import("@/features/text/CharacterCounterWorkspace"));
const CaseConverterWorkspace = dynamic(() => import("@/features/text/CaseConverterWorkspace"));
const RemoveDuplicateLinesWorkspace = dynamic(() => import("@/features/text/RemoveDuplicateLinesWorkspace"));
const TextDiffWorkspace = dynamic(() => import("@/features/text/TextDiffWorkspace"));
const JSONFormatterWorkspace = dynamic(() => import("@/features/developer/JSONFormatterWorkspace"));
const JSONValidatorWorkspace = dynamic(() => import("@/features/developer/JSONValidatorWorkspace"));
const Base64Workspace = dynamic(() => import("@/features/developer/Base64Workspace"));
const URLEncoderDecoderWorkspace = dynamic(() => import("@/features/developer/URLEncoderDecoderWorkspace"));
const UUIDGeneratorWorkspace = dynamic(() => import("@/features/developer/UUIDGeneratorWorkspace"));
const JWTDecoderWorkspace = dynamic(() => import("@/features/developer/JWTDecoderWorkspace"));
const AgeCalculatorWorkspace = dynamic(() => import("@/features/calculator/AgeCalculatorWorkspace"));
const PercentageCalculatorWorkspace = dynamic(() => import("@/features/calculator/PercentageCalculatorWorkspace"));
const EMICalculatorWorkspace = dynamic(() => import("@/features/calculator/EMICalculatorWorkspace"));
const GSTCalculatorWorkspace = dynamic(() => import("@/features/calculator/GSTCalculatorWorkspace"));
const BMICalculatorWorkspace = dynamic(() => import("@/features/calculator/BMICalculatorWorkspace"));
const DiscountCalculatorWorkspace = dynamic(() => import("@/features/calculator/DiscountCalculatorWorkspace"));
const QRCodeGeneratorWorkspace = dynamic(() => import("@/features/qr-barcode/QRCodeGeneratorWorkspace"));
const QRCodeScannerWorkspace = dynamic(() => import("@/features/qr-barcode/QRCodeScannerWorkspace"));
const WiFiQRGeneratorWorkspace = dynamic(() => import("@/features/qr-barcode/WiFiQRGeneratorWorkspace"));
const URLQRGeneratorWorkspace = dynamic(() => import("@/features/qr-barcode/URLQRGeneratorWorkspace"));
const BarcodeGeneratorWorkspace = dynamic(() => import("@/features/qr-barcode/BarcodeGeneratorWorkspace"));
const ColorPickerWorkspace = dynamic(() => import("@/features/color-design/ColorPickerWorkspace"));
const HEXToRGBWorkspace = dynamic(() => import("@/features/color-design/HEXToRGBWorkspace"));
const RGBToHEXWorkspace = dynamic(() => import("@/features/color-design/RGBToHEXWorkspace"));
const GradientGeneratorWorkspace = dynamic(() => import("@/features/color-design/GradientGeneratorWorkspace"));
const ContrastCheckerWorkspace = dynamic(() => import("@/features/color-design/ContrastCheckerWorkspace"));
const PaletteGeneratorWorkspace = dynamic(() => import("@/features/color-design/PaletteGeneratorWorkspace"));
const AudioConverterWorkspace = dynamic(() => import("@/features/audio/AudioConverterWorkspace"));
const AudioTrimmerWorkspace = dynamic(() => import("@/features/audio/AudioTrimmerWorkspace"));
const AudioCompressorWorkspace = dynamic(() => import("@/features/audio/AudioCompressorWorkspace"));
const AudioMetadataViewerWorkspace = dynamic(() => import("@/features/audio/AudioMetadataViewerWorkspace"));
const VideoConverterWorkspace = dynamic(() => import("@/features/video/VideoConverterWorkspace"));
const VideoCompressorWorkspace = dynamic(() => import("@/features/video/VideoCompressorWorkspace"));
const VideoTrimmerWorkspace = dynamic(() => import("@/features/video/VideoTrimmerWorkspace"));
const VideoToGifWorkspace = dynamic(() => import("@/features/video/VideoToGifWorkspace"));
const VideoMetadataViewerWorkspace = dynamic(() => import("@/features/video/VideoMetadataViewerWorkspace"));
const ZipCreatorWorkspace = dynamic(() => import("@/features/file/ZipCreatorWorkspace"));
const ZipExtractorWorkspace = dynamic(() => import("@/features/file/ZipExtractorWorkspace"));
const FileTypeCheckerWorkspace = dynamic(() => import("@/features/file/FileTypeCheckerWorkspace"));
const FileSizeConverterWorkspace = dynamic(() => import("@/features/file/FileSizeConverterWorkspace"));
const HashCheckerWorkspace = dynamic(() => import("@/features/file/HashCheckerWorkspace"));
const UnitConverterWorkspace = dynamic(() => import("@/features/everyday/EverydayWorkspaces").then((module) => module.UnitConverterWorkspace));
const CurrencyConverterWorkspace = dynamic(() => import("@/features/everyday/EverydayWorkspaces").then((module) => module.CurrencyConverterWorkspace));
const TimeZoneConverterWorkspace = dynamic(() => import("@/features/everyday/EverydayWorkspaces").then((module) => module.TimeZoneConverterWorkspace));
const DateDifferenceCalculatorWorkspace = dynamic(() => import("@/features/everyday/EverydayWorkspaces").then((module) => module.DateDifferenceCalculatorWorkspace));
const DataSizeConverterWorkspace = dynamic(() => import("@/features/everyday/EverydayWorkspaces").then((module) => module.DataSizeConverterWorkspace));
const StopwatchWorkspace = dynamic(() => import("@/features/everyday/EverydayWorkspaces").then((module) => module.StopwatchWorkspace));
const TimerWorkspace = dynamic(() => import("@/features/everyday/EverydayWorkspaces").then((module) => module.TimerWorkspace));

interface ToolWorkspaceProps {
  categorySlug: string;
  toolSlug: string;
  toolName: string;
}

export default function ToolWorkspace({ categorySlug, toolSlug, toolName }: ToolWorkspaceProps) {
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
    <>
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
    </>
  );
}
