import type { AnswerRecord, Evaluation } from "../types/interview.types";

export const DIMENSIONS = [
  { key: "technical", label: "Technical" },
  { key: "depth", label: "Depth" },
  { key: "communication", label: "Communication" },
  { key: "relevance", label: "Relevance" },
] as const;

export const mean = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

// One answer, out of 10.
export const answerScore = (record: Evaluation) =>
  mean(DIMENSIONS.map(({ key }) => record[key]));

// An interview so far, out of 100.
export const soFar = (records: AnswerRecord[]) =>
  Math.round(mean(records.map(answerScore)) * 10);
