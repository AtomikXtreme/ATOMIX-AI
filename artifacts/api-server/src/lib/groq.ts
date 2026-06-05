import Groq from "groq-sdk";

let _groq: Groq | null = null;

export function getGroq(): Groq {
  if (!process.env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY is not set. Please add it in your environment secrets.");
  }
  if (!_groq) {
    _groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  }
  return _groq;
}

export const MODELS = {
  primary: "llama-3.3-70b-versatile",
  fallback1: "deepseek-r1-distill-llama-70b",
  fallback2: "mixtral-8x7b-32768",
} as const;

export type ModelKey = keyof typeof MODELS;

export const MODEL_LIST = [
  { id: "llama-3.3-70b-versatile", name: "Llama 3.3 70B", provider: "Meta" },
  { id: "deepseek-r1-distill-llama-70b", name: "DeepSeek R1 70B", provider: "DeepSeek" },
  { id: "mixtral-8x7b-32768", name: "Mixtral 8x7B", provider: "Mistral" },
];
