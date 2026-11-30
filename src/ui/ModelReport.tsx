import { memo } from "react";
import type { CSSProperties } from "react";
import { model } from "../scanner/engine";

function Counter({
  value,
  dec = 0,
  suffix = "",
  className,
}: {
  value: number;
  dec?: number;
  suffix?: string;
  className?: string;
}) {
  return (
    <b
      className={["cnt", className].filter(Boolean).join(" ")}
      data-to={value}
      data-dec={dec}
      data-suf={suffix}
    >
      {(dec ? value.toFixed(dec) : Math.round(value).toLocaleString()) + suffix}
    </b>
  );
}
const accuracy =
  typeof model.metrics?.accuracy === "number"
    ? model.metrics.accuracy * 100
    : null;
const emails = typeof model.n_emails === "number" ? model.n_emails : null;
function ProofView() {
  return (
    <>
      <div className="stat">
        <span className="ico">🎯</span>
        <span>
          {accuracy === null ? (
            <b>n/a</b>
          ) : (
            <Counter value={Number(accuracy.toFixed(1))} dec={1} suffix="%" />
          )}
          {" Accuracy"}
        </span>
      </div>
      <div className="stat">
        <span className="ico">✉️</span>
        <span>
          {emails === null ? <b>n/a</b> : <Counter value={emails} />}
          {" Emails Trained"}
        </span>
      </div>
      <div className="stat">
        <span className="ico">🔒</span>
        <span>Runs Locally</span>
      </div>
    </>
  );
}
function Tile({
  index,
  icon,
  value,
  label,
  tone = "",
  counter = false,
}: {
  index: number;
  icon: string;
  value: string | number | undefined;
  label: string;
  tone?: string;
  counter?: boolean;
}) {
  const formatted =
    typeof value === "number" ? value.toLocaleString() : (value ?? "n/a");
  return (
    <div
      className={"tile " + tone}
      style={{ animationDelay: 0.3 + index * 0.09 + "s" }}
    >
      <span className="ti">{icon}</span>
      {counter && typeof value === "number" ? (
        <span className="tv cnt" data-to={value} data-dec="0" data-suf="">
          {formatted}
        </span>
      ) : (
        <span className="tv">{formatted}</span>
      )}
      <span className="tl">{label}</span>
    </div>
  );
}
function ModelReportView() {
  const algo =
    model.model_name === "naive_bayes"
      ? "Naive Bayes"
      : model.model_name
        ? "Logistic Regression"
        : "Model not loaded";
  return (
    <>
      <div className="mc-head">
        <span className="mc-title">Model report</span>
        <span className="mc-sub">
          Scored on a 20% slice of emails it never saw during training
        </span>
      </div>
      <div className={"mc-body" + (accuracy === null ? " solo" : "")}>
        {accuracy !== null && (
          <div
            className="gauge"
            style={
              {
                "--off": (339.29 * (1 - accuracy / 100)).toFixed(1),
              } as CSSProperties
            }
          >
            <svg viewBox="0 0 130 130" aria-hidden="true">
              <defs>
                <linearGradient id="gg" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#ffb27a" />
                  <stop offset="1" stopColor="#e8582b" />
                </linearGradient>
              </defs>
              <circle className="trk" cx="65" cy="65" r="54" />
              <circle className="arc" cx="65" cy="65" r="54" />
            </svg>
            <div className="gv">
              <Counter value={Number(accuracy.toFixed(1))} dec={1} suffix="%" />
              <span>test accuracy</span>
            </div>
          </div>
        )}
        <div className="mc-tiles">
          <Tile
            index={0}
            icon="🧠"
            value={algo}
            label="Model used, reading TF-IDF word and phrase features"
            tone="wide"
          />
          <Tile
            index={1}
            icon="✉️"
            value={emails ?? undefined}
            label="Emails trained"
            counter
          />
          <Tile index={2} icon="🧪" value="20%" label="Held out for testing" />
          <Tile
            index={3}
            icon="⚠️"
            value={model.metrics?.false_positives}
            label="Real emails wrongly flagged"
            tone="warn"
            counter
          />
          <Tile
            index={4}
            icon="🕳️"
            value={model.metrics?.false_negatives}
            label="Spam missed"
            tone="bad"
            counter
          />
        </div>
      </div>
      <ul className="mc-notes">
        <li>Reads text only, not sender, headers or attachments.</li>
        <li>
          Trained on the Enron corpus, so it is best at classic spam and
          phishing.
        </li>
        <li>Modern marketing emails can get uncertain scores.</li>
      </ul>
    </>
  );
}

export const ModelReport = memo(ModelReportView);

export const Proof = memo(ProofView);
