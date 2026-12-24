import express, { type Request, type Response } from "express";
import { z } from "zod";
import authenticate from "../middlewares/auth.middleware.js";
import { paidAi } from "../middlewares/aiLimit.middleware.js";
import frontendRoundService from "../services/frontendRound.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const submitSchema = z.object({
  mode: z.enum(["PRACTICE", "INTERVIEW"]),
  code: z.string().trim().min(1).max(20000),
  timeTakenSeconds: z.number().int().min(0).max(86400),
});

const router = express.Router();
router.use(authenticate);

router.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const data = await frontendRoundService.list(req.user!.id);
    res.json({ status: "SUCCESS", data });
  }),
);
router.get(
  "/:id",
  asyncHandler(async (req: Request, res: Response) => {
    const data = await frontendRoundService.detail(
      req.user!.id,
      req.params.id as string,
    );
    res.json({ status: "SUCCESS", data });
  }),
);
router.post(
  "/:id/submissions",
  paidAi,
  asyncHandler(async (req: Request, res: Response) => {
    const data = await frontendRoundService.submit(
      req.user!.id,
      req.params.id as string,
      submitSchema.parse(req.body),
      req.requestId,
    );
    res.status(201).json({ status: "SUCCESS", data });
  }),
);

export default router;
