import { useCallback, useEffect, useRef, useState } from "react";
import type { Classifier, Prediction } from "../types";
import { loadClassifier } from "./engine";
import { motionScope } from "../ui/motion";
import { analyzeUrls, type UrlAnalysis } from "./urlIntelligence";
import { analyzeHeaders, type HeaderAnalysis } from "./headerIntelligence";
import { analyzeSocial, type SocialAnalysis } from "./socialIntelligence";
import { analyzeHtml, analyzeAttachments, type ContentAnalysis, type AttachmentMetadata } from "./contentIntelligence";
import { assessThreat, type ThreatAssessment } from "./threatAssessment";
import { useLocalEvidence } from "./useLocalEvidence";

export const EXAMPLES = {
  "ex-spam": [
    "You won $1,000,000!!!",
    "Congratulations! Click http://claim-prize.xyz now to receive your FREE reward. Limited time offer, act now!",
  ],
  "ex-phish": [
    "Your account is suspended",
    "Dear customer, we detected unusual sign-in activity. Verify your password within 24 hours at http://secure-login.example.com or your account will be closed.",
  ],
  "ex-ham": [
    "DSA assignment deadline",
    "Hi everyone, please submit the linked list assignment by Friday. Reach out if you have any doubts.",
  ],
} satisfies Record<string, [string, string]>;
export interface ScanState {
  assessment: ThreatAssessment | null;
  phase: "idle" | "scanning" | "result";
  message: string;
  error: string;
  reset: boolean;
  result: Prediction | null;
  snapshot: [string, string];
  sequence: number;
  urlAnalysis: UrlAnalysis | null;
  headerAnalysis: HeaderAnalysis | null;
  socialAnalysis: SocialAnalysis | null;
  content: { html: ContentAnalysis; attachments: ContentAnalysis; files: AttachmentMetadata[]; qr: string; qrUrls: UrlAnalysis } | null;
}
const idle: ScanState = {
  assessment: null,
  phase: "idle",
  message: "The result will appear here.",
  error: "",
  reset: false,
  result: null,
  snapshot: ["", ""],
  sequence: 0,
  urlAnalysis: null,
  headerAnalysis: null,
  socialAnalysis: null,
  content: null,
};
export function useScanner(
  reduced: boolean,
  classifier: Classifier | null = loadClassifier(),
) {
  const evidence = useLocalEvidence();
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [state, setState] = useState<ScanState>(idle);
  const busy = useRef(false);
  const scope = useRef(motionScope());
  const clearWork = useCallback(() => {
    scope.current.dispose();
    scope.current = motionScope();
  }, []);
  useEffect(
    () => () => {
      scope.current.dispose();
      busy.current = false;
    },
    [],
  );
  const check = useCallback(
    (s = subject, b = body) => {
      if (busy.current || evidence.decoding) return;
      clearWork();
      let urlAnalysis: UrlAnalysis;
      try { urlAnalysis = analyzeUrls(s, b); }
      catch { urlAnalysis = { urls: [], truncated: false, unavailable: true }; }
      let headerAnalysis: HeaderAnalysis, socialAnalysis: SocialAnalysis;
      try { headerAnalysis = analyzeHeaders(b); } catch { headerAnalysis = { available: false, findings: [], truncated: false, unavailable: true }; }
      try { socialAnalysis = analyzeSocial(s, b); } catch { socialAnalysis = { findings: [], truncated: false, unavailable: true }; }
      let html: ContentAnalysis;
      try { html = analyzeHtml(b); } catch { html = { findings: [], truncated: false, unavailable: true, urls: { urls: [], truncated: false, unavailable: true } }; }
      const content = { html, attachments: analyzeAttachments(evidence.files), files: evidence.files.slice(0, 20), qr: evidence.qr, qrUrls: analyzeUrls("", evidence.qr) };
      const hasEvidence = !!(s.trim() || b.trim() || evidence.files.length || evidence.qr);
      let modelFailed = !classifier;
      const assessment = (prediction: Prediction | null) => assessThreat({ prediction, hasText:!!(s.trim() || b.trim()), modelUnavailable:modelFailed, urls:urlAnalysis, headers:headerAnalysis, social:socialAnalysis, html, attachments:content.attachments, fileCount:evidence.files.length, qr:evidence.qr, qrUrls:content.qrUrls, qrFailed:!evidence.qr && !!evidence.status });
      const hide = (error = "", message = idle.message) =>
        setState((prev) => ({
          ...idle,
          reset: true,
          assessment: hasEvidence ? assessment(null) : null,
          error,
          message,
          urlAnalysis: s.trim() || b.trim() ? urlAnalysis : null,
          headerAnalysis: s.trim() || b.trim() ? headerAnalysis : null,
          socialAnalysis: s.trim() || b.trim() ? socialAnalysis : null,
          content: hasEvidence ? content : null,
          sequence: prev.sequence + 1,
        }));
      if (!classifier)
        return hide(
          "The model could not be loaded. Keep model.js and spam.js in the same folder as this page.",
        );
      let result;
      try {
        result = classifier.predict(s, b);
      } catch {
        modelFailed = true;
        return hide(
          "The scan could not be completed. Please check the model and input.",
        );
      }
      if (!result) return evidence.files.length || evidence.qr ? hide("", "Classifier inconclusive — no email text supplied. Local evidence is shown separately.") : hide("Enter a subject or some email text first.");
      if (result.label === "inconclusive")
        return hide("", "Inconclusive — " + result.reason);
      const show = () =>
        setState((prev) => ({
          ...prev,
          phase: "result",
          assessment: assessment(result),
          result,
          snapshot: [s, b],
          urlAnalysis,
          headerAnalysis,
          socialAnalysis,
          content,
          error: "",
          sequence: prev.sequence + 1,
        }));
      if (reduced) return show();
      busy.current = true;
      setState((prev) => ({
        ...prev,
        phase: "scanning",
        assessment: null,
        urlAnalysis: null,
        headerAnalysis: null,
        socialAnalysis: null,
        content: null,
        error: "",
        message: "Preparing local results...",
      }));
      scope.current.later(() => {
        busy.current = false;
        show();
      }, 2000);
    },
    [body, subject, classifier, reduced, clearWork, evidence.decoding, evidence.files, evidence.qr, evidence.status],
  );
  const latest = useRef(check);
  latest.current = check;
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") latest.current();
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);
  const clear = useCallback(() => {
    if (busy.current) return;
    clearWork();
    evidence.clearEvidence();
    setSubject("");
    setBody("");
    setState((prev) => ({ ...idle, reset: true, sequence: prev.sequence + 1 }));
    document.getElementById("subject")?.focus();
  }, [clearWork]);
  const example = (id: keyof typeof EXAMPLES) => {
    const [s, b] = EXAMPLES[id];
    setSubject(s);
    setBody(b);
    check(s, b);
  };
  return {
    subject,
    body,
    setSubject,
    setBody,
    state,
    check,
    clear,
    example,
    reduced,
    evidence,
  };
}
