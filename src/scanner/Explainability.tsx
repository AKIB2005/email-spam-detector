import { memo } from "react";
import { useLayoutEffect } from "react";
import { Fragment } from "react";
import type { ScanController } from "./Scanner";
import { motionScope } from "../ui/motion";

const original = [
  "HTML is stripped, then links, email addresses and numbers are replaced with placeholder tokens so the model learns patterns, not exact values.",
  'Common words like "the" are dropped. Single words and word pairs are matched against the 20,000 features the model learned during training.',
  "Every matched feature has a learned weight: positive pushes toward spam, negative toward legitimate. The weighted TF-IDF values are summed with a starting bias.",
  "The score becomes a probability between 0% and 100%. Above the 50% decision line the email is called spam.",
];
function ExplainabilityView({ scan }: { scan: ScanController }) {
  const { result, reset } = scan.state;
  useLayoutEffect(() => {
    const scope = motionScope();
    const steps = document.querySelectorAll(".step");
    steps.forEach((step) => step.classList.remove("live"));
    if (result)
      steps.forEach((step, i) =>
        scope.later(() => step.classList.add("live"), 150 * (i + 1)),
      );
    return () => {
      scope.dispose();
      steps.forEach((step) => step.classList.remove("live"));
    };
  }, [result, scan.state.sequence]);
  const awaiting = (i: number) =>
    reset ? "Awaiting a supported scan." : original[i];
  const p = result?.replaced,
    pct = result ? Math.round(result.spamProbability * 100) : 0;
  const plural = (n: number, w: string) =>
    n + " " + w + (n === 1 ? "" : w.endsWith("ss") ? "es" : "s");
  const top = result
    ? [...result.spamWords.slice(0, 4), ...result.hamWords.slice(0, 4)]
    : [];
  const max = Math.max(...top.map((c) => Math.abs(c.value)), 1e-9);
  return (
    <section id="how">
      <h2 className="reveal">How HAMMER decided</h2>
      <p className="lead reveal" id="howlead">
        {result
          ? "This is what HAMMER did to your email, step by step."
          : "Run a scan and this section fills in with the real numbers from your email."}
      </p>
      <div className="steps">
        <div className="step reveal" id="s1">
          <div className="num">1</div>
          <h4>Clean the email</h4>
          <p id="s1t">
            {p ? (
              <>
                Replaced <b>{plural(p.links, "link")}</b>,{" "}
                <b>{plural(p.emails, "email address")}</b> and{" "}
                <b>{plural(p.numbers, "number")}</b>, and removed{" "}
                <b>{plural(p.htmlTags, "HTML tag")}</b>. Cleaned text:
              </>
            ) : (
              awaiting(0)
            )}
          </p>
          <code className="prev" tabIndex={0} aria-label="Cleaned email preview" id="s1c" hidden={!result}>
            {result
              ? result.cleaned.length > 220
                ? result.cleaned.slice(0, 220) + "..."
                : result.cleaned
              : ""}
          </code>
        </div>
        <div className="step reveal" id="s2">
          <div className="num">2</div>
          <h4>Pick out the words that matter</h4>
          <p id="s2t">
            {result ? (
              <>
                Kept <b>{plural(result.tokens, "meaningful word")}</b> after
                dropping common ones. <b>{result.featuresFound}</b> of the{" "}
                <b>{result.vocabSize.toLocaleString()}</b> features the model
                knows were found in this email.
              </>
            ) : (
              awaiting(1)
            )}
          </p>
        </div>
        <div className="step reveal" id="s3">
          <div className="num">3</div>
          <h4>Add up the evidence</h4>
          <p id="s3t">
            {result ? (
              <>
                Starting bias <b>{result.bias.toFixed(2)}</b> + word evidence{" "}
                <b>{(result.score - result.bias).toFixed(2)}</b> = score{" "}
                <b>{result.score.toFixed(2)}</b>. Strongest signals:
              </>
            ) : (
              awaiting(2)
            )}
          </p>
          <div id="s3c">
            {result && (
              <div className="contrib" key={scan.state.sequence}>
                {top.map((c, i) => (
                  <Fragment key={c.term}>
                    <div className="t">{c.term}</div>
                    <div
                      className={"b " + (c.value > 0 ? "s" : "h")}
                      style={{
                        width:
                          Math.max(4, (Math.abs(c.value) / max) * 100) + "%",
                        animationDelay: 0.2 + i * 0.07 + "s",
                      }}
                    />
                  </Fragment>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="step reveal" id="s4">
          <div className="num">4</div>
          <h4>Turn it into a verdict</h4>
          <p id="s4t">
            {result ? (
              <>
                <span className="formula">
                  1 / (1 + e<sup>-{result.score.toFixed(2)}</sup>) = {pct}%
                </span>
                <br />
                <b>{pct}%</b> is {result.label === "spam" ? "above" : "below"}{" "}
                the 50% decision line, so the verdict is{" "}
                <b>
                  {result.label === "spam" ? "Likely spam" : "Looks legitimate"}
                </b>
                .
              </>
            ) : (
              awaiting(3)
            )}
          </p>
        </div>
      </div>
    </section>
  );
}

export const Explainability = memo(
  ExplainabilityView,
  (previous, next) => previous.scan.state === next.scan.state,
);
