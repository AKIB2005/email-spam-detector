import { Results, EmptyResult } from "./Results";
import { useScanner, EXAMPLES } from "./useScanner";
import { UrlIntelligence } from "./UrlFindings";
import { IntelligenceSection } from "./IntelligenceSection";
import { ContentPanels } from "./ContentPanels";
import "./phase4c.css";
import { useEffect, useRef, useState, type DragEvent } from "react";
import "./scanner-ui.css";
export type ScanController = ReturnType<typeof useScanner>;
function WindowHeader({
  output = false,
  count = "",
}: {
  output?: boolean;
  count?: string;
}) {
  return (
    <div className="card-head">
      <span className="dots">
        <i />
        <i />
        <i />
      </span>
      <span className="ch-title">
        {output ? "verdict.report" : "compose.eml"}
      </span>
      {output ? (
        <span className="ch-right">
          <i className="led" />
          <span className="status" />
        </span>
      ) : (
        <span className="ch-right" id="count">
          <span className="counter-value" key={count}>{count}</span>
        </span>
      )}
    </div>
  );
}
export function Scanner({ scan }: { scan: ScanController }) {
  const output = useRef<HTMLDivElement>(null);
  const lastSequence = useRef(scan.state.sequence);
  const [dropTarget, setDropTarget] = useState("");
  const {
    subject,
    body,
    state,
    setSubject,
    setBody,
    check,
    clear,
    example,
    reduced,
  } = scan;
  const busy = state.phase === "scanning",
    show = state.phase === "result" && state.result;
  const total = subject.length + body.length;
  const inputInvalid = total > 100000 || state.error === "Enter a subject or some email text first.";
  const inconclusive = state.phase === "idle" && state.message.toLowerCase().includes("inconclusive");
  useEffect(() => {
    if (lastSequence.current === state.sequence) return;
    lastSequence.current = state.sequence;
    if (state.error) {
      document.getElementById("body")?.focus();
    } else if (state.phase === "result" || inconclusive) {
      // Discover completed evidence immediately on stacked layouts; do not wait for reveals.
      const node = output.current;
      node?.classList.add("in", "done");
      node?.focus({ preventScroll: true });
      if (window.matchMedia?.("(max-width:879px)").matches)
        node?.scrollIntoView?.({ block: "start", behavior: reduced ? "instant" : "smooth" });
    }
  }, [state.sequence, state.phase, state.error, inconclusive, reduced]);
  useEffect(() => setDropTarget(""), [scan.evidence.revision]);
  const backToEmail = () => {
    document.getElementById("subject")?.focus();
  };
  const drop = (kind: string, event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDropTarget("");
    if (busy || scan.evidence.decoding) return;
    const files = Array.from(event.dataTransfer.files);
    if (!files.length) return;
    if (kind === "attachments") scan.evidence.setFiles(files.slice(0, 21).map(({ name, size, type }) => ({ name, size, type })));
    else if (files[0]) void scan.evidence.selectQr(files[0]);
  };
  const dragHandlers = (kind: string) => ({
    onDragOver: (event: DragEvent<HTMLDivElement>) => {
      if (!Array.from(event.dataTransfer.types).includes("Files")) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = busy || scan.evidence.decoding ? "none" : "copy";
      if (!busy && !scan.evidence.decoding) setDropTarget(kind);
    },
    onDragLeave: (event: DragEvent<HTMLDivElement>) => {
      if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDropTarget("");
    },
    onDrop: (event: DragEvent<HTMLDivElement>) => drop(kind, event),
  });
  const words = body.trim() ? body.trim().split(/\s+/).length : 0;
  const count =
    words.toLocaleString() +
    " word" +
    (words === 1 ? "" : "s") +
    " · " +
    body.length.toLocaleString() +
    " chars";
  return (
    <section id="scanner" data-phase={state.phase} data-feedback={state.error ? "error" : inconclusive ? "inconclusive" : "none"}>
      <h2 className="reveal">Scanner</h2>
      <p className="lead reveal">
        Runs in your browser. Nothing you paste is sent anywhere.
      </p>
      <div className="grid">
        <div className="card reveal rl">
          <WindowHeader count={count} />
          <div className="examples">
            {"Try an example:\n          "}
            {(Object.keys(EXAMPLES) as (keyof typeof EXAMPLES)[]).map(
              (id, i) => (
                <button
                  className="badge"
                  id={id}
                  type="button"
                  key={id}
                  onClick={() => example(id)}
                >
                  {["Spam", "Phishing", "Normal"][i]}
                </button>
              ),
            )}
          </div>
          <label htmlFor="subject">Subject</label>
          <input
            id="subject"
            type="text"
            autoComplete="off"
            placeholder="What is the email about?"
            value={subject}
            aria-describedby={state.error ? "input-limit error" : "input-limit"}
            aria-invalid={inputInvalid}
            onChange={(e) => setSubject(e.target.value)}
          />
          <label htmlFor="body">Email body</label>
          <div className={"scan-box" + (busy ? " scanning" : "")} id="scanbox">
            <textarea
              id="body"
              placeholder="Paste the email text here"
              value={body}
              readOnly={busy}
              aria-describedby="input-limit"
              aria-invalid={inputInvalid}
              onChange={(e) => setBody(e.target.value)}
            />
            <div className="frame" />
            <div className="beam" />
            <div className="line" />
          </div>
          <p id="input-limit" data-limit={total > 100000 ? "over" : total >= 95000 ? "near" : "normal"}>
            <span className="counter-value" key={total}>{total.toLocaleString()}</span> / 100,000 total characters · subject + body
          </p>
          <div className="actions">
            <button
              className="primary"
              id="check"
              type="button"
              disabled={busy || scan.evidence.decoding}
              onClick={() => check()}
            >
              {busy ? "Preparing results..." : "Check email"}
            </button>
            <button className="ghost" id="clear" type="button" onClick={clear}>
              Clear
            </button>
          </div>
          <details className="local-evidence">
            <summary>Local attachment and QR checks</summary>
            <p id="local-limits">Attachments: metadata only, first 20 files. QR: one PNG, up to 2 MB, 2048 pixels per side and 4 million pixels. Nothing is uploaded. Press Check email after selection.</p>
            <div className="file-drop" data-drop={dropTarget === "attachments"} {...dragHandlers("attachments")}>
            <label htmlFor="attachments">Attachment metadata <span>Drop files here or choose files</span></label>
            <input key={`files-${scan.evidence.revision}`} id="attachments" type="file" multiple disabled={busy} aria-describedby="local-limits" onChange={e => scan.evidence.setFiles(Array.from(e.target.files ?? []).slice(0, 21).map(({ name, size, type }) => ({ name, size, type })))} />
            <p className="selected-evidence" aria-live="polite">{scan.evidence.files.length ? `${Math.min(scan.evidence.files.length, 20)} file(s) selected for metadata checks${scan.evidence.files.length > 20 ? "; only the first 20 are analyzed" : ""}. ${scan.evidence.files.slice(0, 3).map(f => f.name).join(", ")}` : "No attachment metadata selected."}</p>
            </div>
            <div className="file-drop" data-drop={dropTarget === "qr"} {...dragHandlers("qr")}>
            <label htmlFor="qr-image">QR image (PNG) <span>Drop one PNG here or choose an image</span></label>
            <input key={`qr-${scan.evidence.revision}`} id="qr-image" type="file" accept="image/png" disabled={busy} aria-describedby="local-limits" onChange={e => { void scan.evidence.selectQr(e.target.files?.[0]); }} />
            </div>
            <p role="status">{scan.evidence.decoding ? "Decoding QR locally..." : scan.evidence.status}</p>
          </details>
          <div
            id="error"
            role="alert"
            style={{ display: state.error ? "block" : "none" }}
          >
            {state.error}
          </div>
        </div>
        <div className="card out reveal rr" aria-live="polite" aria-busy={busy} role="region" aria-label="Email analysis results" tabIndex={-1} ref={output}>
          <WindowHeader output />
          {(show || inconclusive) && <button type="button" className="result-back" onClick={backToEmail}>Back to email</button>}
          <div
            id="placeholder"
            className={busy ? "busy" : inconclusive ? "inconclusive" : undefined}
            key={`${state.phase}-${state.sequence}`}
            style={
              state.phase === "idle" && !state.reset
                ? undefined
                : { display: show ? "none" : "block" }
            }
          >
            <div className="pulse" />
            <span id="ptext">{state.message}</span>
            <small className="ph-sub">
              Pick an example or paste an email, then press <kbd>Ctrl</kbd>
              {" + "}
              <kbd>Enter</kbd>
            </small>
          </div>
          {show ? (
            <Results
              key={state.sequence}
              result={state.result!}
              snapshot={state.snapshot}
              reduced={reduced}
            />
          ) : (
            <EmptyResult />
          )}
          {state.urlAnalysis && <UrlIntelligence analysis={state.urlAnalysis} />}
          {state.headerAnalysis && <IntelligenceSection title="Header Intelligence" analysis={state.headerAnalysis} empty={state.headerAnalysis.available ? "No listed header indicators found." : "Email headers unavailable. Paste raw headers at the beginning of the email body."} header />}
          {state.socialAnalysis && <IntelligenceSection title="Social Engineering" analysis={state.socialAnalysis} empty="No listed language indicators found." />}
          {state.content && <ContentPanels content={state.content} />}
        </div>
      </div>
    </section>
  );
}
