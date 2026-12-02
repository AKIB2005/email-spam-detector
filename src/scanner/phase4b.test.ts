import { describe, it, expect } from "vitest";
import { analyzeHeaders } from "./headerIntelligence";
import { analyzeSocial } from "./socialIntelligence";

describe("header intelligence", () => {
  it("handles ordinary body text and does not trust body header-like lines", () => {
    expect(analyzeHeaders("Hello team\nFrom: spoof@example.invalid").available).toBe(false);
  });
  it("unfolds headers and identifies mismatches and unverified authentication", () => {
    const result = analyzeHeaders('From: PayPal Support <notice@evil.invalid>\r\nReply-To: other@else.invalid\r\nReturn-Path: <bounce@third.invalid>\r\nAuthentication-Results: mx.invalid;\r\n spf=pass; dkim=fail; dmarc=none\r\n\r\nHello');
    expect(result.findings.map(f => f.code)).toEqual(expect.arrayContaining(["display-name", "reply-mismatch", "reply-domain-mismatch", "return-domain-mismatch", "authentication-reported"]));
    expect(result.findings.filter(f => f.code === "authentication-reported")).toHaveLength(3);
    expect(result.findings.find(f => f.code === "authentication-reported")?.limitation).toContain("did not independently verify");
  });
  it("reports malformed and duplicate addresses without asserting legitimate differences are malicious", () => {
    const malformed = analyzeHeaders('From: broken\nFrom: second@example.invalid\nReturn-Path: <>\n\nHi');
    expect(malformed.findings.map(f => f.code)).toEqual(expect.arrayContaining(["duplicate-header", "malformed-address"]));
    expect(analyzeHeaders('From: Team <a@example.invalid>\nReply-To: a@example.invalid\n\nHello').findings).toHaveLength(0);
  });
});
describe("social engineering intelligence", () => {
  it("finds varied pressure and sensitive requests", () => {
    const text = 'Urgent act now. Your account is suspended. Provide your password and share your OTP. Send payment by gift cards. You won a lottery winner prize. Microsoft support says keep this secret. Provide your bank account.';
    const findings = analyzeSocial('', text).findings.map(f => f.code);
    expect(findings).toEqual(expect.arrayContaining(["urgency", "threat", "credential", "payment", "reward", "authority", "secrecy", "sensitive"]));
  });
  it("handles benign, quoted and oversized text with explicit limits", () => {
    expect(analyzeSocial('Meeting', 'Please review our agenda tomorrow.').findings).toHaveLength(0);
    expect(analyzeSocial('', 'Security training: never share your password.').findings[0]?.limitation).toContain('legitimate');
    expect(analyzeSocial('', 'x'.repeat(100_001)).truncated).toBe(true);
  });
});
