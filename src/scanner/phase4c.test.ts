import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { analyzeHtml, analyzeAttachments } from "./contentIntelligence";
import { decodeQrPixels, decodeQrFile, pngDimensions } from "./localQr";

describe("Phase 4C local content analysis", () => {
  it("finds decoded HTML destinations and visible-host mismatch without inserting HTML", () => {
    const result = analyzeHtml('<a href="https://evil.invalid/?a=1&amp;b=2">https://good.invalid/</a>');
    expect(result.findings.map(f => f.code)).toContain("link-mismatch");
    expect(result.urls.urls[0]?.text).toBe("https://evil.invalid/?a=1&b=2");
    expect(document.querySelector('a[href*="evil.invalid"]')).toBeNull();
  });
  it("reports active HTML, hidden text, remote images and forms without execution", () => {
    const result = analyzeHtml('<script>globalThis.pwned=1</script><iframe src="https://bad.invalid"></iframe><p hidden onclick="alert(1)">x</p><form action="//submit.invalid"><input type=password></form><img src="https://pixel.invalid" width=1>');
    expect(result.findings.map(f => f.code)).toEqual(expect.arrayContaining(["active", "hidden", "handler", "form", "remote-image"]));
    expect(result.urls.urls.map(u => u.hostname)).toContain("submit.invalid");
    expect((globalThis as Record<string, unknown>).pwned).toBeUndefined();
  });
  it("accepts plain, malformed and multilingual text without treating it as a safety verdict", () => {
    expect(analyzeHtml("会议 завтра meeting").findings).toEqual([]);
    expect(() => analyzeHtml('<p broken &#999999999999; <a href="javascript:alert(1)">x')).not.toThrow();
    expect(analyzeHtml('<a href="java&#10;script:alert(1)">x</a>').findings[0]?.code).toBe("scheme");
    expect(analyzeHtml('<p style="opacity:0.5;font-size:0.8em">visible</p>').findings).toEqual([]);
    expect(analyzeHtml('<p style="opacity:0.0!important">hidden</p>').findings[0]?.code).toBe("hidden");
  });
  it("discloses character, node and finding limits", () => {
    expect(analyzeHtml("x".repeat(100001)).truncated).toBe(true);
    expect(analyzeHtml("<p>x</p>".repeat(2001)).truncated).toBe(true);
    const result = analyzeHtml("<p hidden>x</p>".repeat(70));
    expect(result.findings).toHaveLength(50); expect(result.truncated).toBe(true);
  });
  it("inspects metadata only and distinguishes missing evidence from file safety", () => {
    const result = analyzeAttachments([{ name: "invoice.pdf.exe", size: 44, type: "application/pdf" }, { name: "bill\u202egnp.exe", size: 1, type: "" }, { name: "a.zip", size: 0, type: "" }, { name: "a.pdf", size: 4, type: "image/png" }]);
    expect(result.findings.map(f => f.code)).toEqual(expect.arrayContaining(["active-file", "double-extension", "bidi", "archive", "size", "mime"]));
    expect(analyzeAttachments([{ name: "notes.txt", size: 12, type: "text/plain" }]).findings).toEqual([]);
    expect(analyzeAttachments(Array.from({ length: 21 }, () => ({ name: "a", size: 1, type: "" }))).truncated).toBe(true);
  });
  it("rejects non-PNG and oversized QR dimensions before image decoding", () => {
    expect(() => pngDimensions(new Uint8Array(40))).toThrow("valid PNG");
    const bytes = new Uint8Array(readFileSync("tests/qr-synthetic.png"));
    expect(pngDimensions(bytes)).toEqual([240, 240]);
    new DataView(bytes.buffer).setUint32(16, 4096);
    expect(() => pngDimensions(bytes)).toThrow("2048");
    expect(() => decodeQrPixels(new Uint8ClampedArray(4), 3000, 1)).toThrow();
  });
  it("decodes an actual synthetic QR fixture using the production decoder", () => {
    // Synthetic fixture generated with qrcode CLI; reconstruct PNG scanline filters.
    const png = readFileSync("tests/qr-synthetic.png");
    const chunks: Buffer[] = []; let offset = 8;
    while (offset < png.length) { const n = png.readUInt32BE(offset); if (png.toString("ascii", offset + 4, offset + 8) === "IDAT") chunks.push(png.subarray(offset + 8, offset + 8 + n)); offset += n + 12; }
    const raw = inflateSync(Buffer.concat(chunks));
    // pngjs/qrcode emits RGBA with adaptive row filters; reconstruct all PNG filters.
    const channels = png[25] === 6 ? 4 : 1, stride = 240 * channels;
    const pixels = new Uint8ClampedArray(240 * 240 * 4), rows = new Uint8Array(240 * stride);
    const paeth = (a: number, b: number, c: number) => { const p = a + b - c; return Math.abs(p-a) <= Math.abs(p-b) && Math.abs(p-a) <= Math.abs(p-c) ? a : Math.abs(p-b) <= Math.abs(p-c) ? b : c; };
    for (let y = 0; y < 240; y++) for (let x = 0; x < stride; x++) {
      const filter = raw[y * (stride + 1)]!, a = x >= channels ? rows[y * stride + x - channels]! : 0, b = y ? rows[(y-1)*stride+x]! : 0, c = y && x >= channels ? rows[(y-1)*stride+x-channels]! : 0;
      rows[y*stride+x] = (raw[y*(stride+1)+x+1]! + ([0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][filter] ?? 0)) & 255;
    }
    for (let i = 0; i < 240*240; i++) { pixels[i*4] = rows[i*channels]!; pixels[i*4+1] = rows[i*channels + (channels === 4 ? 1 : 0)]!; pixels[i*4+2] = rows[i*channels + (channels === 4 ? 2 : 0)]!; pixels[i*4+3] = 255; }
    expect(decodeQrPixels(pixels,240,240)).toBe("https://qr.example.invalid/login");
    expect(decodeQrPixels(new Uint8ClampedArray(40*40*4).fill(255),40,40)).toBeNull();
  });
  it("rejects oversized QR files before reading their bytes", async () => {
    const file = { size: 2_000_001, slice: () => { throw new Error("must not read"); } } as unknown as File;
    await expect(decodeQrFile(file)).rejects.toThrow("2 MB");
  });
});
