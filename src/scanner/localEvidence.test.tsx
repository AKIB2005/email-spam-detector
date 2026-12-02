import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useLocalEvidence } from "./useLocalEvidence";
const decode = vi.hoisted(() => vi.fn());
vi.mock("./localQr", () => ({ decodeQrFile: decode }));
let evidence: ReturnType<typeof useLocalEvidence>;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  decode.mockReset();
  const node = document.createElement("div"); document.body.append(node); root = createRoot(node);
  function Harness() { evidence = useLocalEvidence(); return null; }
  act(() => root.render(<Harness />));
});
afterEach(() => { act(() => root.unmount()); document.body.innerHTML = ""; });
it("clears metadata and ignores a QR decode completing after Clear", async () => {
  let finish!: (text: string) => void;
  decode.mockImplementation(() => new Promise<string>(resolve => { finish = resolve; }));
  let pending!: Promise<void>;
  await act(async () => { evidence.setFiles([{ name: "file.exe", size: 1, type: "" }]); pending = evidence.selectQr(new File([], "test.png")); await Promise.resolve(); });
  expect(evidence.decoding).toBe(true);
  act(() => evidence.clearEvidence());
  await act(async () => { finish("https://stale.invalid"); await pending; });
  expect(evidence.qr).toBe(""); expect(evidence.status).toBe(""); expect(evidence.files).toEqual([]); expect(evidence.decoding).toBe(false);
});
it("keeps the latest QR selection and reports decode errors", async () => {
  decode.mockResolvedValueOnce("https://example.invalid");
  await act(async () => { await evidence.selectQr(new File([], "test.png")); });
  expect(evidence.qr).toBe("https://example.invalid");
  decode.mockRejectedValueOnce(new Error("Select a valid PNG image."));
  await act(async () => { await evidence.selectQr(new File([], "bad.png")); });
  expect(evidence.qr).toBe(""); expect(evidence.status).toContain("valid PNG"); expect(evidence.decoding).toBe(false);
});
it("ignores a pending decode after unmount", async () => {
  let finish!: (text: string) => void;
  decode.mockImplementation(() => new Promise<string>(resolve => { finish = resolve; }));
  let pending!: Promise<void>;
  await act(async () => { pending = evidence.selectQr(new File([], "test.png")); await Promise.resolve(); });
  act(() => root.unmount());
  await act(async () => { finish("stale"); await pending; });
  expect(evidence.qr).toBe("");
  root = createRoot(document.createElement("div"));
});
