import express, { type Request, type Response } from "express";
import authenticate from "../middlewares/auth.middleware.js";
import { aiPerUserLimiter, paidAi } from "../middlewares/aiLimit.middleware.js";
import courseService from "../services/course.service.js";
import curriculumService from "../services/curriculum.service.js";
import courseImportService from "../services/courseImport.service.js";
import courseEditService from "../services/courseEdit.service.js";
import { curriculumFileSchema, describeIssues } from "../validations/curriculumFile.validation.js";
import studyTimeService from "../services/studyTime.service.js";
import revisionService from "../services/revision.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as schema from "../validations/course.validation.js";

const courseRouter = express.Router();
courseRouter.use(authenticate);

const handle = (
  work: (req: Request, userId: string, id: string) => Promise<unknown>,
  status = 200,
) =>
  asyncHandler(async (req: Request, res: Response) => {
    const data = await work(req, req.user!.id, req.params.id as string);
    res.status(status).json({ status: "SUCCESS", data: data ?? null });
  });

courseRouter.get("/", handle((_req, userId) => courseService.listCourses(userId)));
courseRouter.post(
  "/",
  handle((req, userId) => {
    const ready = schema.startCurriculumSchema.safeParse(req.body);
    if (ready.success) return curriculumService.start(userId, ready.data.curriculum);
    return courseService.createCourse(
      userId,
      schema.createCourseSchema.parse(req.body),
    );
  }, 201),
);

courseRouter.get(
  "/curricula",
  handle(async () => curriculumService.catalog()),
);
// A curriculum file, already turned into JSON by the page if it was a sheet.
courseRouter.post(
  "/import",
  // The page sends course files under their own type, so that Hina's JSON
  // parser, which stops at 1 MB, leaves them to this one.
  express.json({ type: "application/vnd.sensei.course+json", limit: "3mb" }),
  asyncHandler(async (req: Request, res: Response) => {
    const file = curriculumFileSchema.safeParse(req.body);
    if (!file.success) {
      res.status(400).json({ status: "FAIL", errors: describeIssues(file.error, req.body) });
      return;
    }
    const data = await courseImportService.importCourse(req.user!.id, file.data);
    res.status(201).json({ status: "SUCCESS", data });
  }),
);
courseRouter.get(
  "/items/:id/lesson",
  handle((_req, userId, id) => courseImportService.lessonFor(userId, id)),
);
courseRouter.get(
  "/lessons/:id",
  handle(async (_req, _userId, id) => curriculumService.getLesson(id)),
);
courseRouter.post(
  "/items/:id/quiz",
  handle((req, userId, id) =>
    curriculumService.gradeQuiz(userId, id, schema.quizSchema.parse(req.body).answers),
  ),
);

courseRouter.patch(
  "/modules/:id",
  handle((req, userId, id) =>
    courseService.updateModule(userId, id, schema.updateModuleSchema.parse(req.body)),
  ),
);
courseRouter.delete(
  "/modules/:id",
  handle((_req, userId, id) => courseService.deleteModule(userId, id)),
);
courseRouter.post(
  "/modules/:id/regenerate",
  paidAi,
  handle((req, userId, id) =>
    courseService.regenerateModule(userId, id, req.requestId),
  ),
);
courseRouter.post(
  "/modules/:id/items",
  handle(
    (req, userId, id) =>
      courseEditService.addItem(userId, id, schema.newItemSchema.parse(req.body)),
    201,
  ),
);
courseRouter.patch(
  "/modules/:id/group",
  handle((req, userId, id) =>
    courseEditService.updateGroup(userId, id, schema.groupSchema.parse(req.body)),
  ),
);
courseRouter.put(
  "/modules/:id/items/order",
  handle((req, userId, id) =>
    courseEditService.reorderItems(userId, id, schema.orderSchema.parse(req.body).ids),
  ),
);
courseRouter.get(
  "/items/:id/content",
  handle((_req, userId, id) => courseEditService.getContent(userId, id)),
);
courseRouter.post(
  "/items/:id/draft",
  paidAi,
  handle((req, userId, id) => courseEditService.draftContent(userId, id, req.requestId)),
);
courseRouter.put(
  "/items/:id/content",
  handle((req, userId, id) =>
    courseEditService.updateContent(userId, id, schema.contentSchema.parse(req.body)),
  ),
);

courseRouter.patch(
  "/items/:id",
  handle((req, userId, id) =>
    courseService.updateItem(userId, id, schema.updateItemSchema.parse(req.body)),
  ),
);
courseRouter.delete(
  "/items/:id",
  handle((_req, userId, id) => courseService.deleteItem(userId, id)),
);
courseRouter.post(
  "/items/:id/check-link",
  aiPerUserLimiter,
  handle((_req, userId, id) => courseService.checkItemLink(userId, id)),
);
courseRouter.post(
  "/items/:id/review",
  handle((req, userId, id) =>
    revisionService.mark(userId, id, schema.reviewSchema.parse(req.body).result),
  ),
);
courseRouter.post(
  "/items/:id/flag",
  handle((_req, userId, id) => courseService.flagItem(userId, id), 201),
);

courseRouter.get(
  "/:id",
  handle((_req, userId, id) => courseService.getCourse(userId, id)),
);
courseRouter.post(
  "/:id/own",
  handle((_req, userId, id) => courseEditService.makeOwn(userId, id)),
);
courseRouter.put(
  "/:id/modules/order",
  handle((req, userId, id) =>
    courseEditService.reorderModules(userId, id, schema.orderSchema.parse(req.body).ids),
  ),
);
courseRouter.get(
  "/:id/export",
  handle((_req, userId, id) => courseImportService.exportCourse(userId, id)),
);
courseRouter.patch(
  "/:id",
  handle((req, userId, id) =>
    courseService.updateCourse(userId, id, schema.updateCourseSchema.parse(req.body)),
  ),
);
courseRouter.delete(
  "/:id",
  handle((_req, userId, id) => courseService.deleteCourse(userId, id)),
);
courseRouter.post(
  "/:id/roadmap",
  paidAi,
  handle(
    (req, userId, id) =>
      courseService.generateRoadmap(userId, id, req.requestId),
    201,
  ),
);
courseRouter.post(
  "/:id/time",
  handle((req, userId, id) =>
    studyTimeService.record(userId, id, schema.studyTimeSchema.parse(req.body).seconds),
  ),
);
courseRouter.post(
  "/:id/modules",
  handle(
    (req, userId, id) =>
      courseService.addModule(
        userId,
        id,
        schema.createModuleSchema.parse(req.body).title,
      ),
    201,
  ),
);

export default courseRouter;
