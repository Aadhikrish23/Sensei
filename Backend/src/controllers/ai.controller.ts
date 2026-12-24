import { Request, Response } from "express";
import aiService from "../services/ai.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as schema from "../validations/ai.validation.js";
 const parseJDController =asyncHandler( async (req: Request, res: Response) => {

    const { jdId } = schema.jdSchema.parse(req.body);
    const userId = req.user!.id;

    const parsedJD = await aiService.parseJobDescription(jdId, userId, req.requestId);

    res.json(parsedJD);

});

 const parseResumeController =asyncHandler( async (req: Request, res: Response) => {

    const { resumeId } = schema.resumeSchema.parse(req.body);
    const userId = req.user!.id;

    const parsedJD = await aiService.parseResume(resumeId, userId, req.requestId);

    res.json(parsedJD);

});


 const matchJDResumeController = asyncHandler(async (req: Request, res: Response) => {

  const { resumeId, jdId } = schema.matchSchema.parse(req.body);
  const userId = req.user!.id;
    const matchedresult = await aiService.match_jd_resume(resumeId, jdId,userId, req.requestId);

    res.json(matchedresult);

});

export default {parseJDController,parseResumeController,matchJDResumeController}