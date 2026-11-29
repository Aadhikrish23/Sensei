import express, { type Request, type Response } from "express";
import { z } from "zod";
import authenticate from "../middlewares/auth.middleware.js";
import { aiPerUserLimiter } from "../middlewares/aiLimit.middleware.js";
import { LANGUAGES } from "../data/languages.js";
import languageService from "../services/language.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const text = (max: number) => z.string().trim().min(1).max(max);
// Which kinds exist depends on the language; the service checks.
const kind = text(30);

const cardSchema = z.object({
  kind,
  front: text(300),
  back: text(300),
  reading: z.string().trim().max(300).optional(),
});
const generateSchema = z.object({ kind, topic: text(120) });
const gradeSchema = z.object({
  grade: z.enum(["again", "hard", "good", "easy"]),
});
const quizSchema = z.object({
  answers: z
    .array(z.object({ cardId: text(60), choice: z.string().max(300) }))
    .min(1)
    .max(20),
});
const placementSchema = z.object({
  answers: z.array(z.number().int()).max(40),
});
const converseSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "partner"]), text: text(1000) }))
    .min(1)
    .max(20),
});

const router = express.Router();
router.use(authenticate);

const handle = (
  work: (req: Request, userId: string, id: string) => unknown,
  status = 200,
) =>
  asyncHandler(async (req: Request, res: Response) => {
    const data = await work(req, req.user!.id, req.params.id as string);
    res.status(status).json({ status: "SUCCESS", data: data ?? null });
  });

router.get("/", handle(() => LANGUAGES));

router.get("/courses/:id/cards", handle((_r, user, id) => languageService.cards(user, id)));
router.post(
  "/courses/:id/cards",
  handle((req, user, id) => languageService.addCard(user, id, cardSchema.parse(req.body)), 201),
);
router.post(
  "/courses/:id/cards/generate",
  aiPerUserLimiter,
  handle(
    (req, user, id) =>
      languageService.generateCards(user, id, generateSchema.parse(req.body), req.requestId),
    201,
  ),
);
router.post(
  "/cards/:id/review",
  handle((req, user, id) => languageService.review(user, id, gradeSchema.parse(req.body).grade)),
);
router.delete("/cards/:id", handle((_r, user, id) => languageService.removeCard(user, id)));

router.get("/courses/:id/quiz", handle((_r, user, id) => languageService.quiz(user, id)));
router.post(
  "/courses/:id/quiz",
  handle((req, user, id) => languageService.gradeQuiz(user, id, quizSchema.parse(req.body).answers)),
);

router.post(
  "/courses/:id/placement",
  aiPerUserLimiter,
  handle((req, user, id) => languageService.startPlacement(user, id, req.requestId)),
);
router.post(
  "/courses/:id/placement/answers",
  handle((req, user, id) =>
    languageService.finishPlacement(user, id, placementSchema.parse(req.body).answers),
  ),
);

router.post(
  "/courses/:id/converse",
  aiPerUserLimiter,
  handle((req, user, id) =>
    languageService.converse(user, id, converseSchema.parse(req.body).messages, req.requestId),
  ),
);

export default router;
