import { AsyncResource } from "node:async_hooks";
import express, { type RequestHandler } from "express";
import multer from "../lib/multer.js";
import resumeController from "../controllers/resume.controller.js";
import authenticate from "../middlewares/auth.middleware.js";
import { perUserLimiter } from "../middlewares/aiLimit.middleware.js";

const resumeRouter = express.Router();

// The upload parser finishes from a stream's callback, which would forget whose
// request this is (the workspace of new rows).
const upload: RequestHandler = (req, res, next) =>
  multer(req, res, AsyncResource.bind(next));

const uploadLimiter = perUserLimiter("RESUME_UPLOAD", {
  max: 10,
  minutes: 10,
  message: "Too many uploads. Wait a few minutes and try again.",
});

resumeRouter.post(
  "/upload",
  authenticate,
  uploadLimiter,
  upload,
  resumeController.uploadResume,
);
resumeRouter.delete(
  "/:id",
  authenticate,
  resumeController.deleteResume,
);
resumeRouter.get(
  "/",
  authenticate,
  resumeController.getResumes
);
resumeRouter.get(
  "/:id",
  authenticate,
  resumeController.getResumeById
);
resumeRouter.patch(
  "/:id",
  authenticate,
  resumeController.renameResume
);
resumeRouter.get(
  "/:id/download",
  authenticate,
  resumeController.getResumeDownloadUrl
);

export default resumeRouter;
