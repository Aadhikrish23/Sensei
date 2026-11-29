import type { Request, Response } from "express";
import activityService from "../services/activity.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const MAX_LIMIT = 200;

const list = asyncHandler(async (req: Request, res: Response) => {
  const requested = Math.trunc(Number(req.query.limit)) || 50;
  const limit = Math.min(Math.max(requested, 1), MAX_LIMIT);

  const before =
    typeof req.query.before === "string" ? req.query.before : undefined;

  const data = await activityService.listActivity(req.user!.id, limit, before);

  return res.json({ status: "SUCCESS", data });
});

export default { list };
