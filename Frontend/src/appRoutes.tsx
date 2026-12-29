// The pages Sensei has both on its own and inside Hina.
import { Navigate, Route } from "react-router-dom";
import SectionTabs from "./layouts/SectionTabs";
import Dashboard from "./pages/Dashboard";
import Interview from "./pages/Interview";
import Jobs from "./pages/Jobs";
import Attempt from "./pages/Attempt";
import Reports from "./pages/Reports";
import Resumes from "./pages/Resumes";
import InterviewSetup from "./pages/InterviewSetup";
import Courses from "./pages/Courses";
import Course from "./pages/Course";
import Group from "./pages/Group";
import ImportCourse from "./pages/ImportCourse";
import NewCourse from "./pages/NewCourse";
import CourseEditor from "./pages/CourseEditor";
import Backlog from "./pages/Backlog";
import Coding from "./pages/Coding";
import Reviews from "./pages/Reviews";

const MOCK_TABS = [
  { to: "/mocks", label: "Interview", end: true },
  { to: "/mocks/coding", label: "Coding" },
  { to: "/mocks/reports", label: "Reports" },
];

export const sharedRoutes = (
  <>
    <Route path="dashboard" element={<Dashboard />} />
    <Route path="interview/:sessionId" element={<Interview />} />
    <Route path="courses" element={<Courses />} />
    <Route path="courses/import" element={<ImportCourse />} />
    <Route path="courses/new" element={<NewCourse />} />
    <Route path="courses/:courseId/edit" element={<CourseEditor />} />
    <Route path="courses/:courseId" element={<Course />} />
    <Route path="courses/:courseId/groups/:moduleId" element={<Group />} />
    <Route
      path="mocks"
      element={<SectionTabs label="Mock interviews" tabs={MOCK_TABS} />}
    >
      <Route index element={<InterviewSetup />} />
      <Route path="coding" element={<Coding />} />
      <Route path="reports" element={<Reports />} />
    </Route>
    <Route path="attempts/:attemptId" element={<Attempt />} />
    <Route path="backlog" element={<Backlog />} />
    <Route path="reviews" element={<Reviews />} />
    {/* Addresses used before the sidebar was reorganised */}
    <Route path="resumes" element={<Navigate to="/profile" replace />} />
    <Route path="jobs" element={<Navigate to="/profile/jobs" replace />} />
    <Route path="interviews" element={<Navigate to="/mocks" replace />} />
    <Route
      path="reports"
      element={<Navigate to="/mocks/reports" replace />}
    />
  </>
);
