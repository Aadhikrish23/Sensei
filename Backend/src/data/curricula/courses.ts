import type { TopicCourse } from "./topic.js";
import { javascript } from "./javascript/index.js";
import { python } from "./python/index.js";
import { react } from "./react/index.js";
import { systemDesign } from "./system-design/index.js";
import { sql } from "./sql/index.js";

// Topic courses, registered in the order the new-course page lists them.
export const TOPIC_COURSES: TopicCourse[] = [javascript, python, react, systemDesign, sql];
