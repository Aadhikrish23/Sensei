import type { Request, Response } from "express";
import activityService from "../services/activity.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const MAX_LIMIT = 200;

const list = asyncHandler(async (req: Request, res: Response) => {
  const requested = Math.trunc(Number(req.query.limit)) || 50;
  const limit = Math.min(Math.max(requested, 1), MAX_LIMIT);

  const data = await activityService.listActivity(req.user!.id, limit);

  return res.json({ status: "SUCCESS", data });
});

export default { list };
