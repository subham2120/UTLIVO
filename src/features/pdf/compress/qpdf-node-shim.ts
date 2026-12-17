export function createRequire(): never {
  throw new Error("Node.js modules are unavailable in the browser.");
}

export async function readFile(): Promise<never> {
  throw new Error("Node.js modules are unavailable in the browser.");
}
