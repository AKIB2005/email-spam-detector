import jsQR from "jsqr";

export function pngDimensions(bytes: Uint8Array): [number, number] {
  if (bytes.length < 33 || ![137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => bytes[i] === v) || String.fromCharCode(...bytes.slice(12, 16)) !== "IHDR") throw new Error("Select a valid PNG image.");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const w = view.getUint32(16), h = view.getUint32(20);
  if (!w || !h || w > 2048 || h > 2048 || w * h > 4_000_000) throw new Error("QR image must be at most 2048 pixels per side and 4 million pixels.");
  return [w, h];
}
export function decodeQrPixels(data: Uint8ClampedArray, width: number, height: number): string | null {
  if (width < 1 || height < 1 || width > 2048 || height > 2048 || width * height > 4_000_000 || data.length !== width * height * 4) throw new Error("Invalid QR pixel dimensions.");
  const result = jsQR(data, width, height, { inversionAttempts: "attemptBoth" });
  if (result && result.data.length > 8192) throw new Error("Decoded QR text exceeds the 8192-character limit.");
  return result?.data ?? null;
}
export async function decodeQrFile(file: File): Promise<string | null> {
  if (file.size > 2_000_000) throw new Error("QR image must be at most 2 MB.");
  pngDimensions(new Uint8Array(await file.slice(0, 33).arrayBuffer()));
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width > 2048 || bitmap.height > 2048 || bitmap.width * bitmap.height > 4_000_000) throw new Error("QR image dimensions exceed the limit.");
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width; canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Local image decoding is unavailable in this browser.");
    ctx.drawImage(bitmap, 0, 0);
    return decodeQrPixels(ctx.getImageData(0, 0, bitmap.width, bitmap.height).data, bitmap.width, bitmap.height);
  } finally { bitmap.close(); }
}
