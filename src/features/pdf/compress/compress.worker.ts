import { configure, optimize } from "@arshad-shah/qpdf-wasm";

interface WorkerOutput {
  type: "success" | "error";
  bytes?: ArrayBuffer;
  warnings?: string[];
  error?: string;
}

interface WorkerScope {
  location: Location;
  onmessage: ((event: MessageEvent<ArrayBuffer>) => void) | null;
  postMessage: (
    message: WorkerOutput,
    transfer?: Transferable[]
  ) => void;
}

const workerScope = self as unknown as WorkerScope;

workerScope.onmessage = async (event: MessageEvent<ArrayBuffer>) => {
  try {
    configure({
      wasmUrl: new URL("/qpdf.wasm", workerScope.location.origin),
    });

    const inputBytes = new Uint8Array(event.data);

    const result = await optimize(inputBytes, {
      objectStreams: "generate",
      compressStreams: true,
      recompressFlate: true,
      removeUnreferenced: true,
      linearize: false,
    });

    const output = new Uint8Array(result.bytes);

    // Agar optimized file original se badi hai, to original hi return karo
    const finalBytes =
      output.byteLength < inputBytes.byteLength
        ? output
        : inputBytes;

    const finalBuffer = finalBytes.slice().buffer;

    const warnings = [...(result.warnings || [])];
    if (output.byteLength >= inputBytes.byteLength) {
      warnings.push(
        "This PDF is already optimized. Keeping the original smaller file."
      );
    }

    workerScope.postMessage(
      {
        type: "success",
        bytes: finalBuffer,
        warnings,
      },
      [finalBuffer]
    );
  } catch (error) {
    workerScope.postMessage({
      type: "error",
      error:
        error instanceof Error
          ? error.message
          : "PDF optimization failed.",
    });
  }
};
