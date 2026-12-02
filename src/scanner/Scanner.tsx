import { Results, EmptyResult } from "./Results";
import { useScanner, EXAMPLES } from "./useScanner";
import { UrlIntelligence } from "./UrlFindings";
import { IntelligenceSection } from "./IntelligenceSection";
import { ContentPanels } from "./ContentPanels";
import "./phase4c.css";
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
          {count}
        </span>
      )}
    </div>
  );
}
export function Scanner({ scan }: { scan: ScanController }) {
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
  const words = body.trim() ? body.trim().split(/\s+/).length : 0;
  const count =
    words.toLocaleString() +
    " word" +
    (words === 1 ? "" : "s") +
    " · " +
    body.length.toLocaleString() +
    " chars";
  return (
    <section id="scanner">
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
            onChange={(e) => setSubject(e.target.value)}
          />
          <label htmlFor="body">Email body</label>
          <div className={"scan-box" + (busy ? " scanning" : "")} id="scanbox">
            <textarea
              id="body"
              placeholder="Paste the email text here"
              value={body}
              readOnly={busy}
              onChange={(e) => setBody(e.target.value)}
            />
            <div className="frame" />
            <div className="beam" />
            <div className="line" />
          </div>
          <div className="actions">
            <button
              className="primary"
              id="check"
              type="button"
              disabled={busy || scan.evidence.decoding}
              onClick={() => check()}
            >
              {busy ? "Scanning..." : "Check email"}
            </button>
            <button className="ghost" id="clear" type="button" onClick={clear}>
              Clear
            </button>
          </div>
          <details className="local-evidence">
            <summary>Local attachment and QR checks</summary>
            <p id="local-limits">Attachments: metadata only, first 20 files. QR: one PNG, up to 2 MB, 2048 pixels per side and 4 million pixels. Nothing is uploaded. Press Check email after selection.</p>
            <label htmlFor="attachments">Attachment metadata</label>
            <input key={`files-${scan.evidence.revision}`} id="attachments" type="file" multiple disabled={busy} aria-describedby="local-limits" onChange={e => scan.evidence.setFiles(Array.from(e.target.files ?? []).slice(0, 21).map(({ name, size, type }) => ({ name, size, type })))} />
            <label htmlFor="qr-image">QR image (PNG)</label>
            <input key={`qr-${scan.evidence.revision}`} id="qr-image" type="file" accept="image/png" disabled={busy} aria-describedby="local-limits" onChange={e => { void scan.evidence.selectQr(e.target.files?.[0]); }} />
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
        <div className="card out reveal rr" aria-live="polite">
          <WindowHeader output />
          <div
            id="placeholder"
            className={busy ? "busy" : undefined}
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
