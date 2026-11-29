import express, { type Request, type Response } from "express";
import authenticate from "../middlewares/auth.middleware.js";
import reviewService from "../services/review.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const reviewRouter = express.Router();

reviewRouter.get(
  "/",
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const timeZone =
      typeof req.query.timeZone === "string" ? req.query.timeZone : "UTC";
    const data = await reviewService.overview(req.user!.id, timeZone);
    res.json({ status: "SUCCESS", data });
  }),
);

export default reviewRouter;
