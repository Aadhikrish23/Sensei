import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import "./App.css";

import Login from "./pages/Login";
import Signup from "./pages/Signup";
import VerifyEmail from "./pages/VerifyEmail";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

import ProtectedRoute from "./routes/ProtectedRoute";
import DashboardLayout from "./layouts/DashboardLayout";
import SectionTabs from "./layouts/SectionTabs";
import { sharedRoutes } from "./appRoutes";
import PageHeader, { pageBody } from "./components/PageHeader";
import Skeleton from "./components/ui/Skeleton";
import NotFound from "./pages/NotFound";
import Jobs from "./pages/Jobs";
import Resumes from "./pages/Resumes";
import Account from "./pages/Account";

const CodingProblem = lazy(() => import("./pages/CodingProblem"));
const FrontendTask = lazy(() => import("./pages/FrontendTask"));

const PROFILE_TABS = [
  { to: "/profile", label: "Resume", end: true },
  { to: "/profile/jobs", label: "Job descriptions" },
  { to: "/profile/account", label: "Account" },
];

// While the code editor's own files arrive.
const loadingEditor = (title: string) => (
  <>
    <PageHeader title={title} back={{ to: "/mocks/coding", label: "All problems" }} />
    <div className={pageBody}>
      <Skeleton label="Loading editor..." lines={5} />
    </div>
  </>
);

function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<Login />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Protected Routes */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        {sharedRoutes}
        <Route
          path="coding/:problemId"
          element={
            <Suspense fallback={loadingEditor("Coding problem")}>
              <CodingProblem />
            </Suspense>
          }
        />
        <Route
          path="frontend/:taskId"
          element={
            <Suspense fallback={loadingEditor("React task")}>
              <FrontendTask />
            </Suspense>
          }
        />
        <Route
          path="profile"
          element={<SectionTabs label="Profile" tabs={PROFILE_TABS} />}
        >
          <Route index element={<Resumes />} />
          <Route path="jobs" element={<Jobs />} />
          <Route path="account" element={<Account />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

export default App;
