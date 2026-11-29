// Everything language-specific lives here. Adding a language is a new entry,
// not new code.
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

export const LANGUAGES: Language[] = [
  {
    code: "ja",
    name: "Japanese",
    script: "Hiragana, katakana and kanji",
    levels: ["Beginner", "N5", "N4", "N3", "N2", "N1"],
    cardKinds: [
      { id: "vocab", label: "Vocabulary" },
      { id: "kanji", label: "Kanji" },
      { id: "grammar", label: "Grammar" },
    ],
    readingLabel: "Reading in kana",
    speechLocale: "ja-JP",
    guidance:
      "Japanese. Cover the script (hiragana, katakana, then kanji), vocabulary, grammar and listening, in JLPT level order. Write Japanese in Japanese script and give readings in kana.",
  },
  {
    code: "fr",
    name: "French",
    script: "Latin alphabet with accents",
    levels: ["Beginner", "A1", "A2", "B1", "B2", "C1", "C2"],
    cardKinds: [
      { id: "vocab", label: "Vocabulary" },
      { id: "grammar", label: "Grammar" },
    ],
    readingLabel: "Pronunciation",
    speechLocale: "fr-FR",
    guidance:
      "French. Cover spelling and pronunciation (including accents and silent letters), vocabulary, grammar and listening, in CEFR level order. Give nouns with their article. For a reading, give a simple pronunciation guide in IPA.",
  },
];

export const findLanguage = (code: string | null | undefined) =>
  LANGUAGES.find((language) => language.code === code);
