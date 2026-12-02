import type { ScanState } from "./useScanner";
import { IntelligenceSection } from "./IntelligenceSection";
import { UrlIntelligence } from "./UrlFindings";

export function ContentPanels({ content }: { content: NonNullable<ScanState["content"]> }) {
  return <div className="phase4c-results">
    <IntelligenceSection title="HTML Intelligence" analysis={content.html} empty="No listed HTML indicators found. This is not a safety verdict." description="Markup is inspected as inert text, never rendered or executed. CSS, MIME and browser behavior are not fully evaluated." />
    {(content.html.urls.urls.length > 0 || content.html.urls.truncated) && <section aria-label="HTML destinations"><h4>HTML destinations</h4><UrlIntelligence analysis={content.html.urls} /></section>}
    <IntelligenceSection title="Attachment Metadata" analysis={content.attachments} empty={content.files.length ? "No listed metadata indicators found. Contents were not inspected." : "No attachment metadata selected."} description="Only selected filenames, sizes and declared types are inspected; files are never opened or executed." />
    {content.files.length > 0 && <ul className="attachment-names">{content.files.map((file, i) => <li key={i}><bdi>{file.name.slice(0, 512)}</bdi> — {file.size.toLocaleString()} bytes; {file.type || "type unspecified"}</li>)}</ul>}
    <section className="phase4b-intelligence" aria-label="QR Intelligence"><h3>QR Intelligence</h3><p>Decoded text is untrusted. Destinations are never opened; absence of findings does not establish safety.</p>
      {content.qr ? <><details><summary>Decoded QR text</summary><p><bdi>{content.qr}</bdi></p></details><UrlIntelligence analysis={content.qrUrls} /></> : <p>No decoded QR text supplied.</p>}
    </section>
  </div>;
}
