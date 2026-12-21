
import { configure, encrypt } from "@arshad-shah/qpdf-wasm";

interface ProtectRequest {
  input: ArrayBuffer;
  password: string;
  permissions: {
    allowPrint: boolean;
    allowCopy: boolean;
    allowModify: boolean;
  };
}

type WorkerResponse =
  | {
      type: "success";
      bytes: ArrayBuffer;
      warnings: string[];
    }
  | {
      type: "error";
      error: string;
    };

type WorkerScope = {
  location: Location;
  onmessage: ((event: MessageEvent<ProtectRequest>) => void) | null;
  postMessage(
    message: WorkerResponse,
    transfer?: Transferable[]
  ): void;
};

const workerScope = self as unknown as WorkerScope;

configure({
  wasmUrl: new URL("/qpdf.wasm", workerScope.location.origin),
});

workerScope.onmessage = async (
  event: MessageEvent<ProtectRequest>
) => {
  try {
    const { input, password, permissions } = event.data;

    const ownerSecret = crypto.getRandomValues(
      new Uint8Array(32)
    );

    const ownerPassword = Array.from(ownerSecret)
      .map((value) => value.toString(16).padStart(2, "0"))
      .join("");

    ownerSecret.fill(0);

    const result = await encrypt(
      new Uint8Array(input),
      {
        userPassword: password,
        ownerPassword,
        permissions: {
          print: permissions.allowPrint ? "full" : "none",
          extract: permissions.allowCopy,
          modify: permissions.allowModify ? "all" : "none",
        },
      }
    );

    const outputBuffer = new ArrayBuffer(result.bytes.byteLength);

    new Uint8Array(outputBuffer).set(result.bytes);

    const response: WorkerResponse = {
      type: "success",
      bytes: outputBuffer,
      warnings: result.warnings,
    };

    workerScope.postMessage(response, [outputBuffer]);

  } catch (error) {
    const response: WorkerResponse = {
      type: "error",
      error:
        error instanceof Error
          ? error.message
          : "Unable to protect this PDF.",
    };

    workerScope.postMessage(response);
  }
};
