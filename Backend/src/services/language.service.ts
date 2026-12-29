import { randomUUID } from "node:crypto";
import type { Prisma } from "../generated/prisma/client.js";
import { z } from "zod";
import aiClient from "../lib/aiClient.js";
import prisma from "../lib/prisma.js";
import { findLanguage } from "../data/languages.js";
import { AppError } from "../utils/AppError.js";
import activityService from "./activity.service.js";
import backlogService from "./backlog.service.js";
import { schedule, type Grade } from "./srs.js";

const QUIZ_SIZE = 10;
const MIN_QUIZ_CARDS = 4;
const CARD_BATCH = 10;

const line = z.string().trim().min(1).max(300);

const cardSchema = z.object({
  front: line,
  back: line,
  reading: z.string().trim().max(300).nullish(),
});

const placementSchema = z.object({
  questions: z
    .array(
      z.object({
        level: line,
        question: line,
        choices: z.array(line).min(2).max(5),
        answer: z.coerce.number().int().min(0),
      }),
    )
    .min(1),
});

const replySchema = z.object({
  reply: z.string().min(1).max(2000),
  translation: z.string().max(2000).catch(""),
  correction: z.string().max(2000).catch(""),
});

type PlacementQuestion = z.infer<typeof placementSchema>["questions"][number];

// Someone else's course looks exactly like a missing one.
const languageCourse = async (userId: string, courseId: string) => {
  const course = await prisma.course.findFirst({
    where: { id: courseId, userId },
  });
  if (!course) throw new AppError("Course not found", 404, "NOT_FOUND");

  const language = findLanguage(course.language);
  if (!language) {
    throw new AppError("This is not a language course", 400, "NOT_LANGUAGE");
  }
  return { course, language };
};

async function ask<T>(
  path: string,
  payload: object,
  shape: z.ZodType<T>,
  requestId: string,
): Promise<T> {
  const failed = new AppError(
    "The tutor did not respond. Please try again.",
    502,
    "AI_FAILED",
  );
  const response = await aiClient
    .post(path, payload, {
      headers: { "x-request-id": requestId, "x-ai-type": "other" },
    })
    .catch(() => {
      throw failed;
    });
  const parsed = shape.safeParse(response.data);
  if (!parsed.success) throw failed;
  return parsed.data;
}

const cards = async (userId: string, courseId: string) => {
  await languageCourse(userId, courseId);
  const list = await prisma.flashcard.findMany({
    where: { courseId, userId },
    orderBy: { dueAt: "asc" },
  });
  const now = new Date();
  return { cards: list, due: list.filter((c) => c.dueAt <= now).length };
};

const checkKind = (language: { cardKinds: { id: string }[] }, kind: string) => {
  if (!language.cardKinds.some((k) => k.id === kind)) {
    throw new AppError("Unknown kind of card", 400, "BAD_KIND");
  }
};

const addCard = async (
  userId: string,
  courseId: string,
  card: { kind: string; front: string; back: string; reading?: string },
) => {
  const { language } = await languageCourse(userId, courseId);
  checkKind(language, card.kind);
  await prisma.flashcard.createMany({
    data: [{ ...card, userId, courseId }],
    skipDuplicates: true,
  });
};

const generateCards = async (
  userId: string,
  courseId: string,
  { topic, kind }: { topic: string; kind: string },
  requestId: string,
) => {
  const { course, language } = await languageCourse(userId, courseId);
  checkKind(language, kind);
  const existing = await prisma.flashcard.findMany({
    where: { courseId, kind },
    select: { front: true },
  });

  const { cards: drafted } = await ask(
    "/language/cards",
    {
      guidance: language.guidance,
      level: course.level,
      topic,
      kind,
      count: CARD_BATCH,
      exclude: existing.map((c) => c.front).slice(-200),
    },
    z.object({ cards: z.array(z.unknown()) }),
    requestId,
  );

  // One bad card should not lose the others.
  const good = drafted
    .map((card) => cardSchema.safeParse(card))
    .flatMap((result) => (result.success ? [result.data] : []))
    .slice(0, CARD_BATCH);
  if (!good.length) {
    throw new AppError("No cards could be made. Try another topic.", 502, "AI_FAILED");
  }

  const { count } = await prisma.flashcard.createMany({
    data: good.map((card) => ({ ...card, kind, userId, courseId })),
    skipDuplicates: true,
  });
  return { added: count };
};

const ownedCard = async (userId: string, cardId: string) => {
  const card = await prisma.flashcard.findFirst({
    where: { id: cardId, userId },
  });
  if (!card) throw new AppError("Card not found", 404, "NOT_FOUND");
  return card;
};

const review = async (userId: string, cardId: string, grade: Grade) => {
  const card = await ownedCard(userId, cardId);
  const next = schedule(card, grade);
  await prisma.flashcard.update({ where: { id: cardId }, data: next });
  await activityService.recordActivity(
    userId,
    "CARDS_REVIEWED",
    // One entry per course per day.
    `${card.courseId}:${new Date().toISOString().slice(0, 10)}`,
    { title: "Flashcards" },
    card.courseId,
  );
  return { intervalDays: next.intervalDays, dueAt: next.dueAt };
};

const removeCard = async (userId: string, cardId: string) => {
  await ownedCard(userId, cardId);
  await prisma.flashcard.delete({ where: { id: cardId } });
};

const shuffle = <T>(list: T[]) =>
  list
    .map((value) => ({ value, key: Math.random() }))
    .sort((a, b) => a.key - b.key)
    .map((x) => x.value);

// Multiple choice built from the learner's own cards; no AI needed.
const quiz = async (userId: string, courseId: string) => {
  await languageCourse(userId, courseId);
  const all = await prisma.flashcard.findMany({ where: { courseId, userId } });
  // Only what has been studied is tested.
  // A new card is due the moment it is made; any review moves that date.
  const studied = all.filter(
    (c) => c.dueAt.getTime() - c.createdAt.getTime() > 60000,
  );

  if (studied.length < 1 || new Set(all.map((c) => c.back)).size < MIN_QUIZ_CARDS) {
    throw new AppError(
      `Add at least ${MIN_QUIZ_CARDS} cards and review one to take a quiz`,
      400,
      "NOTHING_STUDIED",
    );
  }

  return {
    questions: shuffle(studied)
      .slice(0, QUIZ_SIZE)
      .map((card) => {
        const others = shuffle([
          ...new Set(all.map((c) => c.back).filter((back) => back !== card.back)),
        ]).slice(0, 3);
        return {
          cardId: card.id,
          front: card.front,
          choices: shuffle([card.back, ...others]),
        };
      }),
  };
};

const gradeQuiz = async (
  userId: string,
  courseId: string,
  answers: { cardId: string; choice: string }[],
) => {
  const { course } = await languageCourse(userId, courseId);
  const found = await prisma.flashcard.findMany({
    where: { courseId, userId, id: { in: answers.map((a) => a.cardId) } },
  });

  const results = [];
  for (const { cardId, choice } of answers) {
    const card = found.find((c) => c.id === cardId);
    if (!card) continue;
    const correct = card.back === choice;
    results.push({ cardId, front: card.front, answer: card.back, correct });

    if (!correct) {
      // A miss comes back soon and is listed to revisit.
      await prisma.flashcard.update({
        where: { id: card.id },
        data: schedule(card, "again"),
      });
      await backlogService.add(userId, {
        source: "PRACTICE",
        courseId,
        topic: course.name,
        question: `${card.front} (${card.back})`,
        sourceRef: `card:${card.id}`,
      });
    }
  }

  if (!results.length) {
    throw new AppError("No answers to grade", 400, "EMPTY");
  }

  const score = Math.round(
    (results.filter((r) => r.correct).length / results.length) * 100,
  );
  await activityService.recordActivity(
    userId,
    "QUIZ_COMPLETED",
    randomUUID(),
    { title: `Quiz: ${course.name}`, score },
    courseId,
  );
  return { score, results };
};

const startPlacement = async (
  userId: string,
  courseId: string,
  requestId: string,
) => {
  const { language } = await languageCourse(userId, courseId);
  const { questions } = await ask(
    "/language/placement",
    { guidance: language.guidance, levels: language.levels.slice(1) },
    placementSchema,
    requestId,
  );

  const usable = questions.filter(
    (q) => q.answer < q.choices.length && language.levels.includes(q.level),
  );
  if (!usable.length) {
    throw new AppError("The check could not be made. Please try again.", 502, "AI_FAILED");
  }

  await prisma.course.update({
    where: { id: courseId },
    data: { placement: usable as unknown as Prisma.InputJsonValue },
  });
  // Answers stay on the server.
  return {
    questions: usable.map(({ level, question, choices }) => ({
      level,
      question,
      choices,
    })),
  };
};

// The highest level passed in an unbroken run from the bottom.
export const estimateLevel = (
  levels: string[],
  results: { level: string; correct: boolean }[],
) => {
  let estimate = levels[0];
  for (const level of levels.slice(1)) {
    const mine = results.filter((r) => r.level === level);
    if (!mine.length) continue;
    if (mine.filter((r) => r.correct).length * 2 <= mine.length) break;
    estimate = level;
  }
  return estimate;
};

const finishPlacement = async (
  userId: string,
  courseId: string,
  answers: number[],
) => {
  const { course, language } = await languageCourse(userId, courseId);
  const questions = course.placement as PlacementQuestion[] | null;
  if (!questions?.length) {
    throw new AppError("Start the placement check first", 400, "NO_PLACEMENT");
  }

  const results = questions.map((q, i) => ({
    level: q.level,
    correct: answers[i] === q.answer,
  }));
  const level = estimateLevel(language.levels, results);

  await prisma.course.update({
    where: { id: courseId },
    data: { level, placement: [] },
  });
  return {
    level,
    correct: results.filter((r) => r.correct).length,
    total: results.length,
  };
};

const converse = async (
  userId: string,
  courseId: string,
  messages: { role: "user" | "partner"; text: string }[],
  requestId: string,
) => {
  const { course, language } = await languageCourse(userId, courseId);
  const reply = await ask(
    "/language/converse",
    { guidance: language.guidance, level: course.level, messages },
    replySchema,
    requestId,
  );
  await activityService.recordActivity(
    userId,
    "CONVERSATION",
    `${courseId}:${new Date().toISOString().slice(0, 10)}`,
    { title: `Conversation practice` },
    courseId,
  );
  return reply;
};

// Words and kanji count as known once they survive a week between reviews.
const KNOWN_AFTER_DAYS = 6;

const progress = async (userId: string) => {
  const [known, due] = await Promise.all([
    prisma.flashcard.groupBy({
      by: ["kind"],
      where: { userId, intervalDays: { gte: KNOWN_AFTER_DAYS } },
      _count: { _all: true },
    }),
    prisma.flashcard.groupBy({
      by: ["courseId"],
      where: { userId, dueAt: { lte: new Date() } },
      _count: { _all: true },
    }),
  ]);
  const count = (kind: string) =>
    known.find((k) => k.kind === kind)?._count._all ?? 0;

  return {
    wordsKnown: count("vocab"),
    kanjiKnown: count("kanji"),
    due: due.map((d) => ({ courseId: d.courseId, cards: d._count._all })),
  };
};

export default {
  cards,
  addCard,
  generateCards,
  review,
  removeCard,
  quiz,
  gradeQuiz,
  startPlacement,
  finishPlacement,
  converse,
  progress,
};
