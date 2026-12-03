import { memo } from "react";
import { useLayoutEffect, useRef } from "react";
import type { Contribution, Prediction } from "../types";
import { motionScope, tween } from "../ui/motion";

export function EmptyResult() {
  return (
    <div id="result" style={{ display: "none" }}>
      <div className="head">
        <div id="verdict" />
        <div id="percent" />
      </div>
      <div className="bar">
        <div className="fill" id="fill" />
      </div>
      <p id="borderline">
        Close to the decision line, so treat this result with caution.
      </p>
      <h3>Pushing toward spam</h3>
      <div className="chips" id="spam-words" />
      <h3>Pushing toward legitimate</h3>
      <div className="chips" id="ham-words" />
      <h3>Your email</h3>
      <div className="hl" tabIndex={0} aria-label="Highlighted email content" id="highlight" />
    </div>
  );
}

export function Highlight({
  text,
  contributions,
}: {
  text: string;
  contributions: Contribution[];
}) {
  const spam = new Set(
    contributions
      .filter((c) => c.value > 0 && !c.term.includes(" "))
      .slice(0, 12)
      .map((c) => c.term),
  );
  const ham = new Set(
    contributions
      .filter((c) => c.value < 0 && !c.term.includes(" "))
      .slice(-12)
      .map((c) => c.term),
  );
  return (
    <>
      {(text.match(/[A-Za-z]+|[^A-Za-z]+/g) ?? []).map((chunk, i) => {
        const word = chunk.toLowerCase();
        return spam.has(word) || ham.has(word) ? (
          <mark key={i} className={spam.has(word) ? "s" : "h"}>
            {chunk}
          </mark>
        ) : (
          chunk
        );
      })}
    </>
  );
}
function Chips({ words, tone }: { words: Contribution[]; tone: string }) {
  return words.length
    ? words.map((word, i) => (
        <span
          className={"chip " + tone}
          key={word.term}
          style={{ animationDelay: i * 45 + "ms" }}
        >
          {word.term}
        </span>
      ))
    : "None found";
}
function ResultsView({
  result,
  snapshot,
  reduced,
}: {
  result: Prediction;
  snapshot: [string, string];
  reduced: boolean;
}) {
  const percent = useRef<HTMLDivElement>(null),
    fill = useRef<HTMLDivElement>(null);
  const pct = Math.round(result.spamProbability * 100);
  useLayoutEffect(() => {
    const scope = motionScope();
    if (!reduced)
      tween(scope, 0, pct, 900, (value) => {
        if (percent.current)
          percent.current.textContent =
            Math.round(value) + "% spam probability";
      });
    if (fill.current) fill.current.style.width = "0%";
    scope.frame(() => {
      if (fill.current) fill.current.style.width = pct + "%";
    });
    return () => scope.dispose();
  }, [pct, reduced]);
  return (
    <div
      id="result"
      className={result.label + " show"}
      style={{ display: "block" }}
    >
      <div className="head">
        <div id="verdict">
          {result.label === "spam" ? "Likely spam" : "Looks legitimate"}
        </div>
        <div id="percent" ref={percent}>
          {pct}% spam probability
        </div>
      </div>
      <div className="bar">
        <div className="fill" id="fill" ref={fill} />
      </div>
      <p
        id="borderline"
        style={{
          display:
            result.spamProbability > 0.35 && result.spamProbability < 0.65
              ? "block"
              : "none",
        }}
      >
        Close to the decision line, so treat this result with caution.
      </p>
      <h3>Pushing toward spam</h3>
      <div className="chips" id="spam-words">
        <Chips words={result.spamWords} tone="s" />
      </div>
      <h3>Pushing toward legitimate</h3>
      <div className="chips" id="ham-words">
        <Chips words={result.hamWords} tone="h" />
      </div>
      <h3>Your email</h3>
      <div className="hl" tabIndex={0} aria-label="Highlighted email content" id="highlight">
        <Highlight
          text={(snapshot[0] + "\n" + snapshot[1]).trim()}
          contributions={result.contributions}
        />
      </div>
    </div>
  );
}

export const Results = memo(ResultsView);
