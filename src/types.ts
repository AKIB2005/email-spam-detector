export interface Contribution {
  term: string;
  value: number;
}
export interface Prediction {
  label: "spam" | "ham";
  spamProbability: number;
  spamWords: Contribution[];
  hamWords: Contribution[];
  contributions: Contribution[];
  featuresFound: number;
  cleaned: string;
  replaced: {
    links: number;
    emails: number;
    numbers: number;
    htmlTags: number;
  };
  tokens: number;
  vocabSize: number;
  bias: number;
  score: number;
}
export interface Inconclusive {
  label: "inconclusive";
  reason: string;
  spamProbability: null;
  featuresFound?: number;
}
export interface Model {
  model_name?: string;
  n_emails?: number;
  metrics?: {
    accuracy?: number;
    false_positives?: number;
    false_negatives?: number;
  };
  terms: string[];
  idf: number[];
  weights: number[];
  stop_words: string[];
  bias: number;
}
export interface Classifier {
  predict(subject: string, body: string): Prediction | Inconclusive | null;
}
declare global {
  const SPAM_MODEL: Model | undefined;
  interface Window {
    SpamDetector?: {
      create(model: Model): Classifier;
      prepareEmail(raw: string): string;
    };
  }
}
