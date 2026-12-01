import { describe, expect, it } from "vitest";
import { analyzeUrls } from "./urlIntelligence";

const codes = (text: string) => analyzeUrls("", text).urls[0]?.findings.map(f => f.code) ?? [];
describe("local URL intelligence", () => {
  it("extracts and deduplicates normalized addresses", () => {
    const result = analyzeUrls("https://EXAMPLE.invalid/a", "https://example.invalid/a, https://example.invalid/b.");
    expect(result.urls).toHaveLength(2); expect(result.urls[0]?.occurrences).toBe(2);
  });
  it("identifies IP, userinfo, ports and unencrypted protocols", () => {
    expect(codes("http://user:password@192.0.2.1:8080/path")).toEqual(expect.arrayContaining(["http", "credentials", "ip", "port"]));
    expect(codes("ftp://example.invalid/a")).toContain("protocol");
    expect(codes("https://[2001:db8::1]/")).toContain("ip");
  });
  it("identifies domain indicators without asserting maliciousness", () => {
    expect(codes("https://раypal.example/")).toContain("idn");
    expect(codes("https://paypal.example.invalid/")).toContain("brand");
    expect(codes("https://paypa1.invalid/")).toContain("lookalike");
    expect(codes("https://bit.ly/example")).toContain("shortener");
    expect(codes("https://a.b.c.example.invalid/")).toContain("depth");
    expect(codes("https://example.invalid/%252f")).toContain("encoding");
    expect(codes("hxxps://example.invalid/")).toContain("obfuscation");
    expect(codes("https://paypal.com/")).not.toContain("brand");
    expect(analyzeUrls("", "https://example.invalid/").urls[0]?.severity).toBe("none");
  });
  it("bounds input and rejects malformed and oversized candidates", () => {
    expect(codes("https://[invalid]/")).toContain("invalid");
    expect(codes("https://example.invalid/" + "a".repeat(3000))).toContain("invalid");
    expect(analyzeUrls("", "x".repeat(100001)).truncated).toBe(true);
    expect(analyzeUrls("", Array.from({length: 120}, (_, i) => `https://x${i}.invalid/`).join(" ")).truncated).toBe(true);
    expect(analyzeUrls("", "no links").urls).toHaveLength(0);
  });
});
