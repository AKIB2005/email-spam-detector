import { StrictMode, act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { useScanner } from "./useScanner";
import { Scanner, type ScanController } from "./Scanner";
import { Explainability } from "./Explainability";
import { Highlight } from "./Results";
import type { Classifier, Prediction } from "../types";
import { motionScope } from "../ui/motion";
import { useDecorations } from "../ui/useDecorations";

const prediction: Prediction = {
  label: "spam",
  spamProbability: 0.8,
  spamWords: [{ term: "prize", value: 2 }],
  hamWords: [],
  contributions: [{ term: "prize", value: 2 }],
  featuresFound: 1,
  cleaned: "prize",
  replaced: { links: 0, emails: 0, numbers: 0, htmlTags: 0 },
  tokens: 1,
  vocabSize: 1,
  bias: 0,
  score: 2,
};
let root: Root;
let scan: ScanController;
const predict = vi.fn<Classifier["predict"]>(() => prediction);
const classifier = { predict };
it("replaces unified assessments on repeated scans and removes all prior evidence on Clear", () => {
  mount(true);
  for (const body of ["enter your password", "project meeting", "urgent prize"]) {
    act(() => scan.check("", body));
    expect(document.querySelectorAll(".threat-summary")).toHaveLength(1);
    expect(document.querySelectorAll("#result")).toHaveLength(1);
  }
  act(() => scan.clear());
  expect(document.querySelectorAll(".threat-summary")).toHaveLength(0);
  expect(scan.state.assessment).toBeNull();
});
function Harness({ reduced = false }: { reduced?: boolean }) {
  scan = useScanner(reduced, classifier);
  return (
    <>
      <Scanner scan={scan} />
      <Explainability scan={scan} />
    </>
  );
}
function mount(reduced = false) {
  act(() =>
    root.render(
      <StrictMode>
        <Harness reduced={reduced} />
      </StrictMode>,
    ),
  );
}
beforeEach(() => {
  vi.useFakeTimers();
  predict.mockReset().mockReturnValue(prediction);
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) =>
    setTimeout(() => cb(performance.now()), 16),
  );
  vi.stubGlobal("cancelAnimationFrame", (id: number) => clearTimeout(id));
  document.body.innerHTML = '<div id="test-root"></div>';
  root = createRoot(document.getElementById("test-root")!);
});
afterEach(() => {
  act(() => root.unmount());
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
describe("React lifecycle parity", () => {
  it("retains independent header and social findings on model error and replaces them on rescan", () => {
    mount(true);
    predict.mockImplementationOnce(() => { throw new Error("invalid prediction"); });
    act(() => scan.check("", "From: test@example.invalid\nReply-To: other@example.invalid\n\nPlease send your password."));
    expect(scan.state.error).toContain("could not be completed");
    expect(document.querySelector('[aria-label="Header Intelligence"]')?.textContent).toContain("different address");
    expect(document.querySelector('[aria-label="Social Engineering"]')?.textContent).toContain("password");
    act(() => scan.check("", "Meeting tomorrow"));
    expect(document.querySelector('[aria-label="Header Intelligence"]')?.textContent).toContain("headers unavailable");
    expect(document.querySelector('[aria-label="Social Engineering"]')?.textContent).not.toContain("password");
    act(() => scan.clear());
    expect(document.querySelector('[aria-label="Header Intelligence"]')).toBeNull();
  });
  it("keeps URL findings independent on model errors and replaces them on rescan and clear", () => {
    mount(true);
    predict.mockImplementationOnce(() => { throw new Error("invalid prediction"); });
    act(() => scan.check("", "https://first.invalid/"));
    expect(scan.state.error).toContain("could not be completed");
    expect(document.querySelector(".url-intelligence")?.textContent).toContain("first.invalid");
    act(() => scan.check("", "https://second.invalid/"));
    expect(document.querySelector(".url-intelligence")?.textContent).not.toContain("first.invalid");
    expect(document.querySelector(".url-intelligence")?.textContent).toContain("second.invalid");
    expect(document.querySelector(".url-intelligence a")).toBeNull();
    act(() => scan.clear());
    expect(document.querySelector(".url-intelligence")).toBeNull();
  });
  it("does not duplicate scans under StrictMode or repeated keyboard events", () => {
    mount();
    act(() => scan.check("", "prize"));
    act(() => {
      document.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", ctrlKey: true }),
      );
      document.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", metaKey: true }),
      );
    });
    expect(predict).toHaveBeenCalledTimes(1);
    expect(scan.state.phase).toBe("scanning");
    act(() => vi.advanceTimersByTime(1999));
    expect(scan.state.phase).toBe("scanning");
    act(() => vi.advanceTimersByTime(1));
    expect(scan.state.phase).toBe("result");
    expect(document.querySelector("#verdict")?.textContent).toBe("Likely spam");
  });
  it("cancels live explanation callbacks and clears retained email text", () => {
    mount(true);
    act(() => scan.check("", "prize"));
    act(() => scan.clear());
    act(() => vi.advanceTimersByTime(1000));
    expect(document.querySelectorAll(".step.live")).toHaveLength(0);
    expect(document.querySelector("#highlight")?.textContent).toBe("");
    expect(document.querySelector("#s1c")?.textContent).toBe("");
  });
  it("cancels scanning timers and the global shortcut on unmount", () => {
    mount();
    act(() => scan.check("", "prize"));
    act(() => root.unmount());
    expect(vi.getTimerCount()).toBe(0);
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", ctrlKey: true }),
    );
    expect(predict).toHaveBeenCalledTimes(1);
    root = createRoot(document.getElementById("test-root")!);
  });
  it("restores fresh result nodes for repeated scans and never locks inconclusive results", () => {
    mount(true);
    act(() => scan.check("", "prize"));
    const first = document.querySelector("#result");
    act(() => scan.check("", "prize"));
    expect(document.querySelector("#result")).not.toBe(first);
    predict.mockReturnValueOnce({
      label: "inconclusive",
      reason: "Insufficient model evidence",
      spamProbability: null,
    });
    act(() => scan.check("", "qzxv"));
    expect(scan.state.message).toContain("Inconclusive");
    expect(
      (document.querySelector("#check") as HTMLButtonElement).disabled,
    ).toBe(false);
    expect(document.querySelector("#highlight")?.textContent).toBe("");
  });
  it("preserves the original input snapshot during a running scan", () => {
    mount();
    act(() => scan.check("original", "prize"));
    act(() => scan.example("ex-ham"));
    expect(scan.subject).toBe("DSA assignment deadline");
    act(() => vi.advanceTimersByTime(2000));
    expect(scan.state.snapshot).toEqual(["original", "prize"]);
    expect(predict).toHaveBeenCalledTimes(1);
  });
  it("renders email markup as text while retaining word marks", () => {
    act(() =>
      root.render(
        <Highlight
          text="<b>prize</b>"
          contributions={prediction.contributions}
        />,
      ),
    );
    expect(document.querySelector("#test-root")?.textContent).toBe(
      "<b>prize</b>",
    );
    expect(document.querySelector("b")).toBeNull();
    expect(document.querySelector("mark")?.textContent).toBe("prize");
  });
  it("stages explanations at 150ms intervals and cancels a replaced sequence", () => {
    mount(true);
    act(() => scan.check("", "prize"));
    act(() => vi.advanceTimersByTime(149));
    expect(document.querySelectorAll(".step.live")).toHaveLength(0);
    act(() => vi.advanceTimersByTime(1));
    expect(document.querySelectorAll(".step.live")).toHaveLength(1);
    act(() => vi.advanceTimersByTime(150));
    expect(document.querySelectorAll(".step.live")).toHaveLength(2);
    act(() => scan.check("", "prize again"));
    expect(document.querySelectorAll(".step.live")).toHaveLength(0);
    act(() => vi.advanceTimersByTime(150));
    expect(document.querySelectorAll(".step.live")).toHaveLength(1);
    act(() => scan.clear());
    act(() => vi.advanceTimersByTime(1000));
    expect(document.querySelectorAll(".step.live")).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("recovers from blank input and prediction errors without retained results or locks", () => {
    mount(true);
    act(() => scan.check("", "prize"));
    predict.mockReturnValueOnce(null);
    act(() => scan.check("", ""));
    expect(scan.state.error).toContain("Enter a subject");
    expect(document.querySelector("#highlight")?.textContent).toBe("");
    predict.mockImplementationOnce(() => { throw new Error("invalid prediction"); });
    act(() => scan.check("", "prize"));
    expect(scan.state.error).toContain("could not be completed");
    expect((document.querySelector("#check") as HTMLButtonElement).disabled).toBe(false);
    act(() => scan.check("", "prize"));
    expect(scan.state.error).toBe("");
    expect(scan.state.phase).toBe("result");
  });
  it("disposes all scheduled work, including animation frames", () => {
    const scope = motionScope();
    const callback = vi.fn();
    scope.later(callback, 10);
    scope.frame(callback);
    scope.dispose();
    vi.advanceTimersByTime(100);
    expect(callback).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
  it("keeps exactly 18 embers under StrictMode and removes decorations on unmount", () => {
    function Decorations() {
      useDecorations(false);
      return (
        <>
          <div id="embers" />
          <div id="progress" />
          <div className="card" />
        </>
      );
    }
    act(() =>
      root.render(
        <StrictMode>
          <Decorations />
        </StrictMode>,
      ),
    );
    expect(document.querySelectorAll(".ember")).toHaveLength(18);
    act(() => root.unmount());
    expect(document.querySelectorAll(".ember")).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);
    root = createRoot(document.getElementById("test-root")!);
  });
  it("snapshots attachment metadata separately from classifier inputs and clears it", () => {
    mount();
    act(() => scan.evidence.setFiles([{ name: "invoice.pdf.exe", size: 44, type: "" }]));
    act(() => scan.check("", "meeting tomorrow"));
    expect(predict).toHaveBeenLastCalledWith("", "meeting tomorrow");
    act(() => vi.advanceTimersByTime(2000));
    expect(scan.state.content?.attachments.findings[0]?.code).toBe("active-file");
    act(() => scan.evidence.setFiles([]));
    expect(scan.state.content?.files).toHaveLength(1);
    act(() => scan.clear());
    expect(scan.state.content).toBeNull(); expect(scan.evidence.files).toEqual([]);
  });
  it("shows metadata-only evidence without inventing a classifier verdict", () => {
    mount(true); predict.mockReturnValueOnce(null);
    act(() => scan.evidence.setFiles([{ name: "file.zip", size: 10, type: "" }]));
    act(() => scan.check("", ""));
    expect(scan.state.result).toBeNull(); expect(scan.state.error).toBe("");
    expect(scan.state.message).toContain("no email text");
    expect(scan.state.content?.attachments.findings[0]?.code).toBe("archive");
  });
  it("preserves every CSS rule, keyframe, delay and breakpoint from the approved reference", () => {
    const baseline = readFileSync("tests/reference/phase1.html", "utf8");
    expect(readFileSync("src/styles.css", "utf8")).toBe(
      baseline.split("<style>")[1]?.split("</style>")[0],
    );
  });
});
