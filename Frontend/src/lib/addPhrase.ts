// Adds a spoken phrase to what is already typed.
export const addPhrase = (answer: string, phrase: string, limit: number) =>
  `${answer}${answer && !/\s$/.test(answer) ? " " : ""}${phrase}`.slice(0, limit);
