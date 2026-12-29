// Everything language-specific lives here. Adding a language is a new entry
// in content/languages.json, not new code.
export type Language = {
  code: string;
  name: string;
  script: string;
  // Lowest first.
  levels: string[];
  cardKinds: { id: string; label: string }[];
  readingLabel: string;
  // For the browser's speech synthesis.
  speechLocale: string;
  // Told to the AI when drafting roadmaps, cards and conversation.
  guidance: string;
};

export const LANGUAGES: Language[] = [];

export const findLanguage = (code: string | null | undefined) =>
  LANGUAGES.find((language) => language.code === code);
