import type { IntelligenceFinding } from "./headerIntelligence";
import { analyzeUrls, type UrlAnalysis } from "./urlIntelligence";

export interface ContentAnalysis { findings: IntelligenceFinding[]; truncated: boolean; unavailable?: boolean; urls: UrlAnalysis }
export interface AttachmentMetadata { name: string; size: number; type: string }
const limitation = "Local heuristic only; this does not establish maliciousness or safety.";
export function analyzeHtml(body: string): ContentAnalysis {
  const findings: IntelligenceFinding[] = [], destinations: string[] = [];
  let truncated = body.length > 100_000, count = 0;
  const add = (code: string, evidence: string, explanation: string) => {
    if (findings.length >= 50) { truncated = true; return; }
    findings.push({ code, evidence: evidence.slice(0, 512), explanation, severity: "notice", limitation });
  };
  // Template contents are inert: never insert them into the live DOM or use a preview.
  const template = document.createElement("template");
  template.innerHTML = body.slice(0, 100_000);
  for (const el of template.content.querySelectorAll("*")) {
    if (++count > 2000) { truncated = true; break; }
    const tag = el.localName;
    if (["script", "iframe", "object", "embed", "base", "meta"].includes(tag)) add("active", tag, "Potentially active or navigation-related HTML is present; it was not executed.");
    if (el.getAttributeNames().some(name => /^on/i.test(name))) add("handler", tag, "An HTML event handler is present; it was not executed.");
    if (el.hasAttribute("hidden") || /(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0(?:\.0+)?|font-size\s*:\s*0(?:\.0+)?(?:px|em|rem|%)?)\s*(?:!important\s*)?(?:;|$)/i.test(el.getAttribute("style") ?? "")) add("hidden", tag, "Inline markup may hide content. External styles and computed visibility are not evaluated.");
    if (tag === "form" || (tag === "input" && /password/i.test(el.getAttribute("type") ?? ""))) add("form", tag, "A form or password field is present. No form was submitted.");
    for (const attr of ["href", "src", "action"]) {
      const value = el.getAttribute(attr)?.trim();
      if (!value) continue;
      if (/^(?:javascript|data|vbscript):/i.test(value.replace(/[\x00-\x20]/g, ""))) add("scheme", value, "An active or embedded-data scheme is present; it was not opened.");
      const candidate = value.startsWith("//") ? "https:" + value : value;
      if (/^https?:\/\//i.test(candidate)) destinations.push(candidate.slice(0, 2049));
    }
    if (tag === "img" && /^(?:https?:)?\/\//i.test(el.getAttribute("src") ?? "")) add("remote-image", el.getAttribute("src") ?? "", "A remote image may disclose a view if loaded by an email client. HAMMER did not load it.");
    if (tag === "a") {
      try {
        const visible = (el.textContent ?? "").trim(), href = el.getAttribute("href") ?? "";
        if (/^https?:\/\//i.test(visible) && new URL(visible).hostname !== new URL(href).hostname) add("link-mismatch", visible + " → " + href, "The displayed URL and destination have different hosts.");
      } catch { /* Relative and malformed URLs cannot establish a host mismatch. */ }
    }
  }
  return { findings, truncated, urls: analyzeUrls("", destinations.join("\n")) };
}

export function analyzeAttachments(files: AttachmentMetadata[]): ContentAnalysis {
  const findings: IntelligenceFinding[] = [];
  const add = (code: string, file: AttachmentMetadata, explanation: string) => findings.push({ code, evidence: `${file.name.slice(0, 512)} (${file.size} bytes; ${file.type || "type unspecified"})`, explanation, severity: "notice" as const, limitation: "Filename, size and declared MIME type only. File contents, signatures, macros and malware were not inspected." });
  for (const file of files.slice(0, 20)) {
    const name = file.name.toLowerCase();
    if (/\.(?:exe|com|scr|bat|cmd|ps1|js|jse|vbs|vbe|msi|hta|lnk|iso|img|docm|xlsm|pptm)\s*$/.test(name)) add("active-file", file, "The filename has an executable, script, disk image or macro-capable extension.");
    if (/\.[a-z0-9]{1,8}\.[a-z0-9]{1,8}\s*$/i.test(name)) add("double-extension", file, "Multiple filename extensions may obscure the actual file type.");
    if (/[\u202a-\u202e\u2066-\u2069]/u.test(name)) add("bidi", file, "Direction-control characters may disguise the filename.");
    if (/\.(zip|rar|7z|gz)$/i.test(name)) add("archive", file, "Archive contents and encryption were not inspected.");
    if ((/\.pdf$/i.test(name) && file.type && file.type !== "application/pdf") || (/\.png$/i.test(name) && file.type && file.type !== "image/png")) add("mime", file, "The declared MIME type differs from the filename extension. Both can be forged.");
    if (file.size === 0 || file.size > 25_000_000) add("size", file, "The attachment is empty or larger than 25 MB.");
  }
  return { findings, truncated: files.length > 20, urls: { urls: [], truncated: false } };
}
