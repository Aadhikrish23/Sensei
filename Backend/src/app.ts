import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import speechRouter from "./routes/speech.routes.js";
import rateLimit from "express-rate-limit";

import authRouter from "./routes/auth.routes.js";
import resumeRoutes from "./routes/resume.routes.js";
import jdRouter from "./routes/jd.routes.js";
import aiRouter from "./routes/ai.routes.js";
import interviewRouter from "./routes/interview.routes.js";
import sessionSummaryRouter from "./routes/sessionSummary.routes.js";
import reportRouter from "./routes/finalReport.routes.js";
import activityRouter from "./routes/activity.routes.js";
import courseRouter from "./routes/course.routes.js";
import backlogRouter from "./routes/backlog.routes.js";
import problemRouter from "./routes/problem.routes.js";
import reviewRouter from "./routes/review.routes.js";
import frontendRoundRouter from "./routes/frontendRound.routes.js";
import languageRouter from "./routes/language.routes.js";

import { errorHandler, statusOf } from "./middlewares/errors.middleware.js";
import { onlyFrom } from "./middlewares/origin.middleware.js";

import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./docs/swagger.js";
import path from "path";
import { requestIdMiddleware } from "./middlewares/requestId.middleware.js";
import { requestLoggerMiddleware } from "./middlewares/requestLogger.middleware.js";

import { initSentry, Sentry } from "./lib/sentry.js";

const app = express();

initSentry();

/*
|--------------------------------------------------------------------------
| Trust Proxy (needed for Railway / Render / Vercel proxies)
|--------------------------------------------------------------------------
*/
app.set("trust proxy", 1);

/*
|--------------------------------------------------------------------------
| Security Middlewares
|--------------------------------------------------------------------------
*/
app.use(helmet());

/*
|--------------------------------------------------------------------------
| CORS Configuration
|--------------------------------------------------------------------------
*/
// The desktop and Android apps are always allowed. Websites cannot claim these:
// app:// belongs to the desktop app, and https://localhost to programs on the
// visitor's own device.
const APP_ORIGINS = [
  "app://sensei",
  "https://localhost",
  // A local Android build, used only while developing.
  ...(process.env.NODE_ENV === "production" ? [] : ["http://localhost"]),
];
const allowedOrigins = [
  ...(process.env.CORS_ALLOWED_ORIGIN?.split(",") ?? ["http://localhost:5173"]),
  ...APP_ORIGINS,
];

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);
/*
|--------------------------------------------------------------------------
| Parsers
|--------------------------------------------------------------------------
*/
// A whole curriculum file, lessons included, is the one large body.
app.use("/api/courses/import", express.json({ limit: "3mb" }));
app.use(express.json({ limit: "500kb" }));
app.use(cookieParser());
// A request without a body is then refused for what it lacks, field by field.
app.use((req, _res, next) => {
  req.body ??= {};
  next();
});

/*
|--------------------------------------------------------------------------
| Logging 
|--------------------------------------------------------------------------
*/
app.use(requestIdMiddleware);
app.use(requestLoggerMiddleware);


// Preflights never count; the test suite sends far more than the limits allow.
const skipLimit = (req: express.Request) =>
  req.method === "OPTIONS" || process.env.NODE_ENV === "test";

/*
|--------------------------------------------------------------------------
| Rate Limiter
|--------------------------------------------------------------------------
*/
// A flood guard per address, not a study limit: one page load is several
// requests. Sign-in and AI work have their own, tighter limits.
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  skip: skipLimit,

  handler: (req, res) => {
    req.logger?.warn({
      event: "RATE_LIMIT_HIT",
      type: "GLOBAL",
      requestId: req.requestId,
     method: req.method,
      userId: req.user?.id,
      url: req.originalUrl,
    });

    res.status(429).json({
      status: "FAIL",
      message: "Too many requests, please try again later.",
    });
  },
});

/*
|--------------------------------------------------------------------------
| Auth Rate Limiter 
|--------------------------------------------------------------------------
*/
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  skip: skipLimit,

  handler: (req, res) => {
    req.logger?.warn({
      event: "RATE_LIMIT_HIT",
      type: "AUTH",
      requestId: req.requestId,
      method: req.method,
      userId: req.user?.id,
      url: req.originalUrl,
    });

    res.status(429).json({
      status: "FAIL",
      message: "Too many authentication attempts. Try again later.",
    });
  },
});
/*
|--------------------------------------------------------------------------
| AI Rate Limiter 
|--------------------------------------------------------------------------
*/
const makeAiLimiter = (type: string) =>
  rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 10,
    // Only requests that do AI work count; loading a screen does not.
    skip: (req) => skipLimit(req) || req.method === "GET",

    handler: (req, res) => {
      req.logger?.warn({
        event: "RATE_LIMIT_HIT",
        type,
        requestId: req.requestId,
        method: req.method,
        userId: req.user?.id,
        url: req.originalUrl,
      });

      res.status(429).json({
        status: "FAIL",
        message: "Too many AI requests. Please slow down.",
      });
    },
  });

const aiLimiter = makeAiLimiter("AI");
const interviewLimiter = makeAiLimiter("INTERVIEW");
const reportLimiter = makeAiLimiter("REPORT");


app.use("/api/speech", speechRouter);

app.use(globalLimiter); 


/*
|--------------------------------------------------------------------------
| Routes
|--------------------------------------------------------------------------
*/
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/signup", authLimiter);
app.use("/api/auth/verify-email", authLimiter);
app.use("/api/auth/resend-verification", authLimiter);
app.use("/api/auth/forgot-password", authLimiter);
app.use("/api/auth/reset-password", authLimiter);

app.use("/api/auth", onlyFrom(allowedOrigins), authRouter);

app.use("/api/resumes", resumeRoutes);
app.use("/api/jd", jdRouter);
app.use("/api/ai", aiLimiter, aiRouter);
app.use("/api/interview", interviewLimiter, interviewRouter);
app.use("/api/session-summary", sessionSummaryRouter);
app.use("/api/report", reportLimiter, reportRouter);
app.use("/api/activity", activityRouter);
app.use("/api/courses", courseRouter);
app.use("/api/backlog", backlogRouter);
app.use("/api/problems", problemRouter);
app.use("/api/reviews", reviewRouter);
app.use("/api/frontend", frontendRoundRouter);
app.use("/api/language", languageRouter);

app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

/*
|--------------------------------------------------------------------------
| Health Check Route
|--------------------------------------------------------------------------
*/
app.get("/", (req, res) => {
  res.send("Sensei Backend Running 🔥");
});
app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

/*
|--------------------------------------------------------------------------
| Developer Tools: API Docs and a Test Error
|--------------------------------------------------------------------------
*/
if (process.env.NODE_ENV !== "production") {
  app.get("/test-error", () => {
    throw new Error("Sentry working 🚨");
  });
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}

/*
|--------------------------------------------------------------------------
| Global Error Handler
|--------------------------------------------------------------------------
*/
// A mistake in what was sent is answered, not reported.
Sentry.setupExpressErrorHandler(app, {
  shouldHandleError: (error) => statusOf(error) >= 500,
});
app.use(errorHandler);

export default app;
