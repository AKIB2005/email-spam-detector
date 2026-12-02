import type { IntelligenceFinding } from "./headerIntelligence";
export interface SocialAnalysis { findings: IntelligenceFinding[]; truncated: boolean; unavailable?: boolean }
const rules: Array<[string, RegExp, string, IntelligenceFinding["severity"]]> = [
  ["urgency", /\b(?:act now|immediately|urgent(?:ly)?|within\s+\d+\s*(?:hours?|minutes?|days?)|expires?\s+(?:today|tonight))\b/i, "Urgency or a deadline may pressure a quick response.", "notice"],
  ["threat", /\b(?:account (?:will be |has been |is )?(?:suspended|closed|locked|disabled)|(?:suspend|terminate|close) your account)\b/i, "The message mentions an account restriction or threat.", "notice"],
  ["credential", /\b(?:send|share|provide|enter|verify|confirm|submit|give)\b[^\n.!?]{0,60}\b(?:password|passcode|otp|one[- ]time (?:code|password)|verification code|security code)\b/i, "The text requests a password or verification code.", "attention"],
  ["payment", /\b(?:wire transfer|send (?:a )?payment|pay (?:the |a )?(?:fee|invoice|tax)|gift cards?|bank transfer|cryptocurrency)\b/i, "The text contains a payment-related request or mechanism.", "notice"],
  ["reward", /\b(?:you (?:have )?won|lottery winner|claim your (?:prize|reward)|unclaimed (?:prize|reward))\b/i, "The text claims a reward or lottery win.", "notice"],
  ["authority", /\b(?:ceo|tax authority|police|bank security|microsoft support|apple support|paypal support)\b/i, "The message invokes an authority or brand.", "notice"],
  ["secrecy", /\b(?:keep (?:this|it) (?:secret|confidential)|do not tell anyone|don't tell anyone|between us|do not share this with anyone)\b/i, "The text asks for secrecy or limits consultation.", "attention"],
  ["sensitive", /\b(?:send|share|provide|enter|submit|confirm)\b[^\n.!?]{0,60}\b(?:social security number|credit card|bank account|passport|identity document|personal information)\b/i, "The text requests sensitive information.", "attention"],
];
export function analyzeSocial(subject: string, body: string): SocialAnalysis {
  const all = subject + "\n" + body, text = all.slice(0, 100_000);
  const findings: IntelligenceFinding[] = [];
  for (const [code, rule, explanation, severity] of rules) {
    const match = rule.exec(text);
    if (match) findings.push({ code, severity, evidence: match[0].slice(0, 160), explanation, limitation: "Keyword patterns can match legitimate, quoted, or educational messages and do not establish intent." });
  }
  return { findings, truncated: all.length > 100_000 };
}
