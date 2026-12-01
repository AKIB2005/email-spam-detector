import { useCallback, useEffect, useRef, useState } from "react";
import type { Classifier, Prediction } from "../types";
import { loadClassifier } from "./engine";
import { motionScope } from "../ui/motion";
import { analyzeUrls, type UrlAnalysis } from "./urlIntelligence";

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
  phase: "idle" | "scanning" | "result";
  message: string;
  error: string;
  reset: boolean;
  result: Prediction | null;
  snapshot: [string, string];
  sequence: number;
  urlAnalysis: UrlAnalysis | null;
}
const idle: ScanState = {
  phase: "idle",
  message: "The result will appear here.",
  error: "",
  reset: false,
  result: null,
  snapshot: ["", ""],
  sequence: 0,
  urlAnalysis: null,
};
export function useScanner(
  reduced: boolean,
  classifier: Classifier | null = loadClassifier(),
) {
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
      if (busy.current) return;
      clearWork();
      let urlAnalysis: UrlAnalysis;
      try { urlAnalysis = analyzeUrls(s, b); }
      catch { urlAnalysis = { urls: [], truncated: false, unavailable: true }; }
      const hide = (error = "", message = idle.message) =>
        setState((prev) => ({
          ...idle,
          reset: true,
          error,
          message,
          urlAnalysis: s.trim() || b.trim() ? urlAnalysis : null,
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
        return hide(
          "The scan could not be completed. Please check the model and input.",
        );
      }
      if (!result) return hide("Enter a subject or some email text first.");
      if (result.label === "inconclusive")
        return hide("", "Inconclusive — " + result.reason);
      const show = () =>
        setState((prev) => ({
          ...prev,
          phase: "result",
          result,
          snapshot: [s, b],
          urlAnalysis,
          error: "",
          sequence: prev.sequence + 1,
        }));
      if (reduced) return show();
      busy.current = true;
      setState((prev) => ({
        ...prev,
        phase: "scanning",
        urlAnalysis: null,
        error: "",
        message: "Cleaning the text...",
      }));
      [
        "Cleaning the text...",
        "Extracting words and phrases...",
        "Scoring the email...",
      ].forEach((message, i) => {
        scope.current.later(
          () => setState((prev) => ({ ...prev, message })),
          (i * 2000) / 3,
        );
      });
      scope.current.later(() => {
        busy.current = false;
        show();
      }, 2000);
    },
    [body, subject, classifier, reduced, clearWork],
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
  };
}
