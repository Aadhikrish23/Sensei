import express, { type Request, type Response } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import aiClient from "../lib/aiClient.js";
import authenticate from "../middlewares/auth.middleware.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const speechSchema = z.object({
  text: z.string().trim().min(1).max(400),
  voice: z.enum([
    "af_heart",
    "af_bella",
    "am_michael",
    "am_fenrir",
    "bf_emma",
    "bm_george",
  ]),
  speed: z.number().min(0.7).max(1.5),
});

const speechRouter = express.Router();
speechRouter.use(authenticate);
// A question takes several sentences, so this is counted apart from other
// requests. It costs server time, not money.
speechRouter.use(
  rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    keyGenerator: (req) => req.user!.id,
    skip: () => process.env.NODE_ENV === "test",
    message: { status: "FAIL", message: "Too much reading. Wait a minute." },
  }),
);

speechRouter.post(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const body = speechSchema.parse(req.body);
    const response = await aiClient
      .post("/speech", body, {
        headers: { "x-request-id": req.requestId, "x-ai-type": "other" },
        responseType: "arraybuffer",
      })
      .catch(() => {
        throw new AppError(
          "The voice is not available right now.",
          503,
          "VOICE_UNAVAILABLE",
        );
      });

    res
      .set("Content-Type", "audio/wav")
      .set("Cache-Control", "private, max-age=3600")
      .send(Buffer.from(response.data));
  }),
);

export default speechRouter;
