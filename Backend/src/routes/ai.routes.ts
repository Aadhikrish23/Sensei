import express from "express";
import authenticate from "../middlewares/auth.middleware.js";
import { aiDailyLimit } from "../middlewares/aiLimit.middleware.js";
import aiController from "../controllers/ai.controller.js";
const aiRouter = express.Router();

aiRouter.post(
    "/parse-jd",
    authenticate,
    aiDailyLimit,
    aiController.parseJDController

);
aiRouter.post(
    "/parse-resume",
    authenticate,
    aiDailyLimit,
    aiController.parseResumeController

);

aiRouter.post(
    "/match-resume-jd",
    authenticate,
    aiDailyLimit,
    aiController.matchJDResumeController

);
export default aiRouter;