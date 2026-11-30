import type { Classifier, Model } from "../types";

// The production asset and inference implementation remain byte-identical to Phase 1.
export const model: Partial<Model> =
  typeof SPAM_MODEL !== "undefined" ? (SPAM_MODEL ?? {}) : {};
export function loadClassifier(): Classifier | null {
  try {
    if (
      !window.SpamDetector ||
      typeof SPAM_MODEL === "undefined" ||
      !SPAM_MODEL
    )
      return null;
    return window.SpamDetector.create(SPAM_MODEL);
  } catch {
    return null;
  }
}
