import express from "express";
import authenticate from "../middlewares/auth.middleware.js";
import activityController from "../controllers/activity.controller.js";

const activityRouter = express.Router();

activityRouter.get("/", authenticate, activityController.list);

export default activityRouter;
