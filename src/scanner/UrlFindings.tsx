import type { UrlAnalysis } from "./urlIntelligence";
import "./urlFindings.css";

export function UrlIntelligence({ analysis }: { analysis: UrlAnalysis }) {
  return <section className="url-intelligence" aria-label="URL Intelligence">
    <h3>URL Intelligence</h3>
    <p>Local indicators only. They do not confirm whether a link is malicious or safe.</p>
    {analysis.unavailable ? <p>URL analysis unavailable.</p> : analysis.urls.length === 0 ? <p>No URL found.</p> :
      <ul className="url-list">{analysis.urls.map((item, index) => <li key={index}>
        <div className="url-heading"><span className={`url-severity ${item.severity}`}>{item.severity === "none" ? "No indicators" : item.severity === "attention" ? "Attention" : "Notice"}</span>
          {item.occurrences > 1 && <small>{item.occurrences} occurrences</small>}</div>
        <code className="url-text" dir="ltr">{item.text}</code>
        {item.findings.length > 0 && <p>Indicators: {item.findings.map(f => f.code).join(", ")}.</p>}
        <details><summary>Detailed findings ({item.findings.length})</summary>
          {item.hostname && <p>Parsed host: <bdi>{item.hostname}</bdi></p>}
          {item.findings.length ? <ul>{item.findings.map(f => <li key={f.code}>{f.explanation}</li>)}</ul> : <p>No listed indicators detected; this does not establish safety.</p>}
        </details>
      </li>)}</ul>}
    {analysis.truncated && <p>Analysis was limited; some input or URLs were not inspected.</p>}
  </section>;
}
