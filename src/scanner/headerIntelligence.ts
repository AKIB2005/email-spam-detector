export interface IntelligenceFinding { code: string; severity: "notice" | "attention"; evidence: string; explanation: string; limitation: string }
export interface HeaderAnalysis { available: boolean; findings: IntelligenceFinding[]; truncated: boolean; unavailable?: boolean }
const relevant = new Set(["from", "reply-to", "return-path", "authentication-results"]);
const brands: Record<string, string[]> = { paypal: ["paypal.com"], google: ["google.com"], microsoft: ["microsoft.com"], apple: ["apple.com"], amazon: ["amazon.com"] };
const addr = (value: string) => {
  const match = value.match(/(?:<\s*)?([a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+)(?:\s*>)?/i);
  if (!match || !match[1] || !/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(match[1].split("@")[1] ?? "")) return null;
  return match[1].toLowerCase();
};
export function analyzeHeaders(body: string): HeaderAnalysis {
  const truncated = body.length > 100_000;
  const lines = body.slice(0, 100_000).split(/\r\n|\n|\r/);
  const headers: Record<string, string[]> = {};
  let last: string | null = null, found = false, inspected = 0, ended = false;
  // Only a leading header block is accepted; body text is never searched for spoofed headers.
  for (const line of lines.slice(0, 200)) {
    inspected++;
    if (!line.trim()) { ended = true; break; }
    if (/^[ \t]/.test(line)) {
      if (!last) { ended = true; break; }
      const values = headers[last]; if (values?.length) values[values.length - 1] += " " + line.trim();
      continue;
    }
    const match = /^([!-9;-~]+):[ \t]*(.*)$/.exec(line);
    if (!match || !match[1] || match[2] === undefined) { ended = true; break; }
    last = match[1].toLowerCase();
    (headers[last] ??= []).push(match[2]);
    if (relevant.has(last)) found = true;
  }
  const findings: IntelligenceFinding[] = [];
  const add = (code: string, evidence: string, explanation: string, severity: IntelligenceFinding["severity"] = "notice", limitation = "This is a textual indicator and does not prove spoofing.") => findings.push({ code, evidence: evidence.slice(0, 300), explanation, severity, limitation });
  if (!found) return { available: false, findings, truncated };
  for (const key of ["from", "reply-to", "return-path"]) {
    const values = headers[key] ?? [];
    if (values.length > 1) add("duplicate-header", key, "Multiple instances make the sender information ambiguous.", "attention");
    for (const value of values) if (!addr(value) && !(key === "return-path" && value.trim() === "<>")) add("malformed-address", `${key}: ${value}`, "The address could not be reliably parsed.");
  }
  const from = addr(headers.from?.[0] ?? ""), reply = addr(headers["reply-to"]?.[0] ?? ""), returned = addr(headers["return-path"]?.[0] ?? "");
  if (from && reply && from !== reply) add("reply-mismatch", `From: ${from}; Reply-To: ${reply}`, "Replies go to a different address than the displayed sender.", "attention", "Different reply addresses can be legitimate.");
  if (from && returned && from.split("@")[1] !== returned.split("@")[1]) add("return-domain-mismatch", `From: ${from}; Return-Path: ${returned}`, "The return-path domain differs from the From domain.", "notice", "Mailing services and forwarding commonly use different domains.");
  if (from && reply && from.split("@")[1] !== reply.split("@")[1]) add("reply-domain-mismatch", `From: ${from}; Reply-To: ${reply}`, "The reply domain differs from the sender domain.", "attention", "Different domains may be legitimate.");
  const display = (headers.from?.[0] ?? "").split("<")[0]?.toLowerCase() ?? "";
  const domain = from?.split("@")[1] ?? "";
  if (from && (headers.from?.[0] ?? "").includes("<")) for (const [brand, domains] of Object.entries(brands)) {
    if (new RegExp(`\\b${brand}\\b`, "i").test(display) && !domains.some(d => domain === d || domain.endsWith("." + d))) {
      add("display-name", `From: ${headers.from?.[0] ?? ""}`, `The display name mentions ${brand} but the sender is not under the listed ${brand} domain.`, "attention", "The small domain list is incomplete and cannot establish identity or ownership."); break;
    }
  }
  for (const value of headers["authentication-results"] ?? []) {
    for (const match of value.matchAll(/\b(spf|dkim|dmarc)\s*=\s*([a-z][a-z0-9_-]*)/gi)) add("authentication-reported", `${match[1]?.toUpperCase()}=${match[2]}`, "The pasted header reports this authentication result.", "notice", "Header text can be forged; HAMMER did not independently verify it or its source.");
  }
  return { available: true, findings, truncated: truncated || (!ended && inspected === 200 && lines.length > 200) };
}
