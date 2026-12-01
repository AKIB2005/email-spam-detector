export type Severity = "attention" | "notice" | "none";
export interface Finding { code: string; explanation: string; severity: Exclude<Severity, "none"> }
export interface UrlFinding { text: string; hostname: string | null; occurrences: number; severity: Severity; findings: Finding[] }
export interface UrlAnalysis { urls: UrlFinding[]; truncated: boolean; unavailable?: boolean }

// These compact, illustrative lists are not reputation feeds or ownership verification.
const shorteners = new Set(["bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly"]);
const brands: Record<string, string[]> = {
  paypal: ["paypal.com"], google: ["google.com"], microsoft: ["microsoft.com"],
  apple: ["apple.com"], amazon: ["amazon.com"],
};
const maxInput = 100_000, maxCandidates = 100, maxUrl = 2048, maxResults = 50;

function editDistanceOne(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1 || a === b) return false;
  let i = 0, j = 0, changes = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++changes > 1) return false;
    if (a.length >= b.length) i++;
    if (b.length >= a.length) j++;
  }
  return changes + Number(i < a.length || j < b.length) === 1;
}

function inspect(text: string): UrlFinding {
  const findings: Finding[] = [];
  const add = (code: string, explanation: string, severity: Finding["severity"] = "notice") => findings.push({ code, explanation, severity });
  let hostname: string | null = null;
  if (text.length > maxUrl || /[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/u.test(text)) {
    add("invalid", "This address is too long or contains control characters.", "attention");
  } else {
    try {
      const deobfuscated = text.replace(/^hxxps?:/i, value => value.toLowerCase() === "hxxps:" ? "https:" : "http:");
      if (deobfuscated !== text) add("obfuscation", "The protocol has been intentionally altered; the interpretation is an approximation.");
      const url = new URL(deobfuscated);
      hostname = url.hostname.toLowerCase().replace(/\.$/, "");
      if (!hostname || !["http:", "https:"].includes(url.protocol)) add("protocol", "This protocol is not HTTP or HTTPS.", "attention");
      if (url.protocol === "http:") add("http", "HTTP does not encrypt the connection.");
      if (url.username || url.password) add("credentials", "The address contains credentials before the host; this can disguise the destination.", "attention");
      if (url.port) add("port", "The address specifies a non-default port.");
      if (hostname.startsWith("[") || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname)) add("ip", "The host is an IP address instead of a domain name.", "attention");
      if (hostname.split(".").some(part => part.startsWith("xn--"))) add("idn", "This internationalized domain uses punycode; visually similar characters can be misleading.");
      if (shorteners.has(hostname)) add("shortener", "This known shortening service hides the final destination; it was not followed.");
      const labels = hostname.split(".");
      if (labels.length > 4) add("depth", "The hostname contains several subdomain levels.");
      for (const [brand, domains] of Object.entries(brands)) {
        const owned = domains.some(domain => hostname === domain || hostname?.endsWith("." + domain));
        if (owned) continue;
        if (labels.slice(0, -1).some(label => label === brand || label.startsWith(brand + "-") || label.endsWith("-" + brand))) {
          add("brand", `The hostname contains “${brand}” but is not under the listed ${brand} domain; it may be misleading.`, "attention");
          break;
        }
        if (labels.some(label => editDistanceOne(label, brand))) {
          add("lookalike", `A hostname label resembles “${brand}”; resemblance does not establish ownership.`, "attention");
          break;
        }
      }
      if (/%(?:25|2e|2f|3a|40|5c)/i.test(text) || /%[0-9a-f]{2}.*%[0-9a-f]{2}.*%[0-9a-f]{2}/i.test(text)) add("encoding", "Encoded characters may obscure how this address is interpreted.");
      if (/\\|\[\.\]|\(dot\)/i.test(text)) add("obfuscation", "The address includes unusual separators or backslashes.");
    } catch { add("invalid", "This URL could not be parsed reliably.", "attention"); }
  }
  const display = text.slice(0, maxUrl).replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, "�") + (text.length > maxUrl ? "…" : "");
  return { text: display, hostname, occurrences: 1, severity: findings.some(f => f.severity === "attention") ? "attention" : findings.length ? "notice" : "none", findings };
}

export function analyzeUrls(subject: string, body: string): UrlAnalysis {
  const combined = subject + "\n" + body;
  const text = combined.slice(0, maxInput);
  let truncated = combined.length > maxInput, count = 0;
  const urls: UrlFinding[] = [], seen = new Map<string, UrlFinding>();
  const pattern = /\b[a-z][a-z0-9+.-]{0,15}:\/\/[^\s<>"']+/gi;
  for (const match of text.matchAll(pattern)) {
    if (++count > maxCandidates) { truncated = true; break; }
    const candidate = match[0].replace(/[.,!?;]+$/, "").replace(/\)+$/, tail => "".padEnd(Math.max(0, tail.length - Math.max(0, (match[0].match(/\(/g)?.length ?? 0) - (match[0].slice(0, -tail.length).match(/\)/g)?.length ?? 0))), ")"));
    let key = candidate;
    if (candidate.length <= maxUrl) { try { key = new URL(candidate).href; } catch { /* retain literal */ } }
    const previous = seen.get(key);
    if (previous) { previous.occurrences++; continue; }
    if (urls.length >= maxResults) { truncated = true; continue; }
    const item = inspect(candidate); seen.set(key, item); urls.push(item);
  }
  return { urls, truncated };
}
