// Long text is spoken a piece at a time: the first words start sooner, and the
// model cuts off input that is too long.
const MAX_PIECE = 240;

const forSpeech = (value: string) =>
  value
    .replace(/[`*#_]+/g, " ")
    // "O(n log n)" would otherwise be read without the "of".
    .replace(/\bO\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g, "O of $1")
    .replace(/\s+/g, " ")
    .trim();

const shorten = (sentence: string): string[] => {
  if (sentence.length <= MAX_PIECE) return [sentence];

  const head = sentence.slice(0, MAX_PIECE);
  // Break after a comma or similar, failing that between words.
  const pause = Math.max(...[",", ";", ":"].map((c) => head.lastIndexOf(c)));
  const space = head.lastIndexOf(" ");
  const cut =
    pause > MAX_PIECE / 3 ? pause + 1 : space > 0 ? space : MAX_PIECE;

  return [
    sentence.slice(0, cut).trim(),
    ...shorten(sentence.slice(cut).trim()),
  ];
};

export const speechPieces = (value: string): string[] =>
  Array.from(
    new Intl.Segmenter("en", { granularity: "sentence" }).segment(
      forSpeech(value),
    ),
    ({ segment }) => segment.trim(),
  )
    .filter(Boolean)
    .flatMap(shorten);
