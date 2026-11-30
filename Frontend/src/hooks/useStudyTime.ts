import { useEffect } from "react";
import courseApi from "../api/course.api";
import tokenServices from "../utils/tokenServices";

const TICK_SECONDS = 15;
// No input for this long means nobody is there.
const IDLE_MS = 2 * 60 * 1000;
const INPUTS = ["pointerdown", "pointermove", "keydown", "scroll", "wheel"];

// Counts the time a course page is visible and in use, sent a minute at a time.
export default function useStudyTime(courseId: string) {
  useEffect(() => {
    let pending = 0;
    let lastInput = Date.now();
    const touched = () => {
      lastInput = Date.now();
    };
    const send = () => {
      // Signed out: there is no one to record it for.
      if (!pending || !tokenServices.getToken()) return;
      courseApi.recordTime(courseId, pending).catch(() => {});
      pending = 0;
    };
    const timer = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastInput > IDLE_MS) return;
      pending += TICK_SECONDS;
      if (pending >= 60) send();
    }, TICK_SECONDS * 1000);
    INPUTS.forEach((name) =>
      window.addEventListener(name, touched, { capture: true, passive: true }),
    );
    return () => {
      clearInterval(timer);
      INPUTS.forEach((name) =>
        window.removeEventListener(name, touched, { capture: true }),
      );
      send();
    };
  }, [courseId]);
}
