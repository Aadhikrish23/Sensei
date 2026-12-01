import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import "./App.css";

import Login from "./pages/Login";
import Signup from "./pages/Signup";
import VerifyEmail from "./pages/VerifyEmail";
import Dashboard from "./pages/Dashboard";

import ProtectedRoute from "./routes/ProtectedRoute";
import DashboardLayout from "./layouts/DashboardLayout";
import SectionTabs from "./layouts/SectionTabs";
import Padded from "./layouts/Padded";
import Interview from "./pages/Interview";
import Jobs from "./pages/Jobs";
import Reports from "./pages/Reports";
import Resumes from "./pages/Resumes";
import NotFound from "./pages/NotFound";
import InterviewSetup from "./pages/InterviewSetup";
import Courses from "./pages/Courses";
import Account from "./pages/Account";
import Course from "./pages/Course";
import Backlog from "./pages/Backlog";
import Coding from "./pages/Coding";
import Reviews from "./pages/Reviews";

const CodingProblem = lazy(() => import("./pages/CodingProblem"));
const FrontendTask = lazy(() => import("./pages/FrontendTask"));

const MOCK_TABS = [
  { to: "/mocks", label: "Interview", end: true },
  { to: "/mocks/coding", label: "Coding" },
  { to: "/mocks/reports", label: "Reports" },
];

const PROFILE_TABS = [
  { to: "/profile", label: "Resume", end: true },
  { to: "/profile/jobs", label: "Job descriptions" },
  { to: "/profile/account", label: "Account" },
];

function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<Login />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/verify-email" element={<VerifyEmail />} />

      {/* Protected Routes */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="interview/:sessionId" element={<Interview />} />

        <Route element={<Padded />}>
          <Route path="courses" element={<Courses />} />
          <Route path="courses/:courseId" element={<Course />} />
          <Route
            path="mocks"
            element={<SectionTabs label="Mock interviews" tabs={MOCK_TABS} />}
          >
            <Route index element={<InterviewSetup />} />
            <Route path="coding" element={<Coding />} />
            <Route path="reports" element={<Reports />} />
          </Route>
          <Route
            path="coding/:problemId"
            element={
              <Suspense fallback={<p role="status">Loading editor...</p>}>
                <CodingProblem />
              </Suspense>
            }
          />
          <Route
            path="frontend/:taskId"
            element={
              <Suspense fallback={<p role="status">Loading editor...</p>}>
                <FrontendTask />
              </Suspense>
            }
          />
          <Route path="backlog" element={<Backlog />} />
          <Route path="reviews" element={<Reviews />} />
          <Route
            path="profile"
            element={<SectionTabs label="Profile" tabs={PROFILE_TABS} />}
          >
            <Route index element={<Resumes />} />
            <Route path="jobs" element={<Jobs />} />
            <Route path="account" element={<Account />} />
          </Route>

          {/* Addresses used before the sidebar was reorganised */}
          <Route path="resumes" element={<Navigate to="/profile" replace />} />
          <Route path="jobs" element={<Navigate to="/profile/jobs" replace />} />
          <Route path="interviews" element={<Navigate to="/mocks" replace />} />
          <Route
            path="reports"
            element={<Navigate to="/mocks/reports" replace />}
          />

          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
