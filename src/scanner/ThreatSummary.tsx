import type { CSSProperties } from "react";
import type { ThreatAssessment } from "./threatAssessment";

export function ThreatSummary({ assessment:a }: { assessment:ThreatAssessment }) {
  const tone=a.level==="Critical risk"||a.level==="High risk"?"danger":a.level==="Moderate risk"?"warning":a.level==="Insufficient evidence"?"muted":"low";
  const contextualWarnings=a.warnings.filter(w=>!w.startsWith("Heuristic index,")&&!w.startsWith("Coverage is incomplete."));
  return <section className="threat-summary" aria-label="Unified threat assessment" data-tone={tone}>
    <div className="threat-heading"><h3>{a.level}</h3><span>{a.score} / 100 <small>heuristic index</small></span></div>
    <div className="threat-track" aria-hidden="true"><span style={{"--risk":a.score/100} as CSSProperties}/></div>
    <p className="threat-caveat">Local heuristic index, not a probability of harm. No listed indicators does not establish safety. ML spam probability remains separate below.</p>
    {a.signals.length>0 && <ol className="priority-findings">{a.signals.filter(s=>s.points>0).slice(0,3).map((s,i)=><li key={s.id} style={{"--delay":i*45+"ms"} as CSSProperties}><strong>+{s.points}</strong><span>{s.explanation}</span></li>)}</ol>}
    <p className="coverage-summary">{a.coverage.filter(c=>c.state==="complete").length} of 7 engines complete for supplied evidence. Expand for coverage and limitations.</p>
    <details className="assessment-breakdown"><summary>Evidence, contributions and analysis coverage</summary>
      <p>Policy {a.policy}. Equivalent indicators are merged; family limits and a 100-point ceiling prevent repetition from inflating the index.</p>
      <ul className="coverage-list">{a.coverage.map(c=><li key={c.engine}><strong>{c.engine}</strong><span className="coverage-state">{c.state.replace("-"," ")}</span><small>{c.detail}</small></li>)}</ul>
      <h4>Scored evidence</h4>
      {a.signals.length?<ul className="contribution-list">{a.signals.map(s=><li key={s.id}><div><strong>{s.explanation}</strong><span>+{s.points} points</span></div><div className="contribution-track" aria-hidden="true"><i style={{width:s.points+"%"}}/></div><small>{s.sources.join(", ")} · {s.family} · rule {s.id} · maximum weight {s.weight}</small>{s.evidence.map(e=><code key={e}>{e}</code>)}</li>)}</ul>:<p>No scored indicators were found in the supplied evidence. This does not establish safety.</p>}
      <ul className="assessment-warnings">{a.warnings.map(w=><li key={w}>{w}</li>)}</ul>
    </details>
    {contextualWarnings.length>0 && <ul className="assessment-warnings">{contextualWarnings.map(w=><li key={w}>{w}</li>)}</ul>}
    <details><summary>What to do next</summary><ul>{a.recommendations.map(r=><li key={r}>{r}</li>)}</ul></details>
  </section>;
}
