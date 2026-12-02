import type { IntelligenceFinding } from "./headerIntelligence";
import "./phase4b.css";

export function IntelligenceSection({ title, analysis, empty, header = false, description }: { title: string; analysis: { findings: IntelligenceFinding[]; truncated: boolean; unavailable?: boolean }; empty: string; header?: boolean; description?: string }) {
  return <section className="phase4b-intelligence" aria-label={title}>
    <h3>{title}</h3>
    <p>{description ?? (header ? "Pasted headers are untrusted. Authentication results are reported, not independently verified." : "Language indicators are contextual and do not establish malicious intent.")}</p>
    {analysis.unavailable ? <p>Analysis unavailable.</p> : analysis.findings.length === 0 ? <p>{empty}</p> : <ul className="url-list">{analysis.findings.map((finding, i) => <li key={i}>
      <span className={`url-severity ${finding.severity}`}>{finding.severity === "attention" ? "Attention" : "Notice"}</span>
      <p>{finding.explanation}</p>
      <details><summary>Evidence and limitations</summary><p><bdi>{finding.evidence}</bdi></p><p>{finding.limitation}</p></details>
    </li>)}</ul>}
    {analysis.truncated && <p>Analysis was limited; some input was not inspected.</p>}
  </section>;
}
