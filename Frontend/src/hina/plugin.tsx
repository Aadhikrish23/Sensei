// Sensei's screens as Hina loads them: the same pages, inside Hina's window.
import "@fontsource-variable/geist";
import "../index.css";
import "./reset.css";
import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { loader } from "@monaco-editor/react";
import { sharedRoutes } from "../appRoutes";
import { hostedBy } from "../api/axios";
import AppToaster from "../components/AppToaster";
import { pageBody } from "../components/PageHeader";
import Skeleton from "../components/ui/Skeleton";
import SectionTabs from "../layouts/SectionTabs";
import Jobs from "../pages/Jobs";
import { setSizeLimit } from "../lib/curriculumFile";
import { setEditorWorkers, setSandbox } from "../lib/sandbox/place";
import CodingProblem from "../pages/CodingProblem";
import FrontendTask from "../pages/FrontendTask";
import NotFound from "../pages/NotFound";
import Resumes from "../pages/Resumes";
import { setOwner } from "../utils/saved";
import { hinaAdapter, type HostFetch } from "./adapter";
import HinaLayout from "./HinaLayout";
import { setBase } from "./paths";

type Api = { baseUrl: string; fetch: HostFetch };

const nav = [
  { label: "Dashboard", path: "/dashboard" },
  { label: "Courses", path: "/courses" },
  { label: "Mock interviews", path: "/mocks" },
  { label: "Reviews", path: "/reviews" },
  { label: "Backlog", path: "/backlog" },
  { label: "Profile", path: "/profile" },
];

const PROFILE_TABS = [
  { to: "/profile", label: "Resume", end: true },
  { to: "/profile/jobs", label: "Job descriptions" },
];

function Sensei({ api, basePath }: { api: Api; basePath: string }) {
  setBase(basePath);
  // Saved drafts are kept per account, so no page shows before we know whose.
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  useEffect(() => {
    let left = false;
    api
      .fetch(`${api.baseUrl}/me`)
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const { userId } = (await response.json()) as { userId: string };
        if (left) return;
        setOwner(userId);
        setState("ready");
      })
      .catch(() => !left && setState("failed"));
    return () => {
      left = true;
      setOwner(null);
    };
  }, [api]);

  return (
    <div id="sensei-root">
      <div className="min-h-screen bg-page font-sans text-fg">
        {state === "loading" && (
          <div className={pageBody}>
            <Skeleton label="Opening Sensei..." />
          </div>
        )}
        {state === "failed" && (
          <p role="alert" className={pageBody}>
            Sensei could not be opened. Reload the page to try again.
          </p>
        )}
        {state === "ready" && (
          <Routes>
            <Route element={<HinaLayout nav={nav} />}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              {sharedRoutes}
              <Route path="coding/:problemId" element={<CodingProblem />} />
              <Route path="frontend/:taskId" element={<FrontendTask />} />
              <Route path="profile" element={<SectionTabs label="Profile" tabs={PROFILE_TABS} />}>
                <Route index element={<Resumes />} />
                <Route path="jobs" element={<Jobs />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        )}
        <AppToaster />
      </div>
    </div>
  );
}

const plugin = {
  nav,
  routes: [
    { path: "/", Component: Sensei },
    { path: "*", Component: Sensei },
  ],
  createApiClient(baseUrl: string, fetcher: HostFetch): Api {
    hostedBy(baseUrl, hinaAdapter(fetcher));
    // Hina allows scripts only from itself, so the editor and runner ship with Sensei.
    loader.config({ paths: { vs: `${baseUrl}/_web/monaco/vs` } });
    setSandbox(`${baseUrl}/_web/sandbox/`);
    setEditorWorkers(`${baseUrl}/_web/monaco/workers/`);
    setSizeLimit(1024 * 1024);
    return { baseUrl, fetch: fetcher };
  },
};

const host = window as unknown as { __hinaPlugins?: Record<string, unknown> };
(host.__hinaPlugins ??= {}).sensei = plugin;
