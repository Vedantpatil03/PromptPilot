import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";


// ========================================
// APPLICATION LAYOUT
// ========================================

import { GuestRoute, ProtectedRoute } from "./components/auth/AuthRoutes";


// ========================================
// LAZY-LOADED APPLICATION PAGES
// ========================================

const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Chat = lazy(() => import("./pages/Chat"));
const Agents = lazy(() => import("./pages/Agents"));
const Tasks = lazy(() => import("./pages/Tasks"));
const Files = lazy(() => import("./pages/Files"));
const History = lazy(() => import("./pages/History"));
const Settings = lazy(() => import("./pages/Settings"));
const TaskDetails = lazy(() => import("./pages/TaskDetails"));
const NotFound = lazy(() => import("./pages/NotFound"));


// ========================================
// PAGE LOADING STATE
// ========================================

function PageLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[50vh] flex-col items-center justify-center gap-4"
    >
      <div
        aria-hidden="true"
        className="h-9 w-9 animate-spin rounded-full border-4 border-border border-t-primary-500"
      />

      <p className="text-sm text-muted">
        Loading page...
      </p>
    </div>
  );
}


// ========================================
// PAGE SUSPENSE WRAPPER
// ========================================

function LazyPage({ children }) {
  return (
    <Suspense fallback={<PageLoading />}>
      {children}
    </Suspense>
  );
}


// ========================================
// APPLICATION ROUTING
// ========================================

export default function App() {
  return (
    <Routes>

      <Route element={<GuestRoute />}>
        <Route path="/login" element={<LazyPage><Login /></LazyPage>} />
        <Route path="/register" element={<LazyPage><Register /></LazyPage>} />
      </Route>

      <Route element={<ProtectedRoute />}>

        <Route
          index
          element={
            <LazyPage>
              <Dashboard />
            </LazyPage>
          }
        />

        <Route
          path="chat"
          element={
            <LazyPage>
              <Chat />
            </LazyPage>
          }
        />

        <Route
          path="tasks"
          element={
            <LazyPage>
              <Tasks />
            </LazyPage>
          }
        />

        <Route
          path="agents"
          element={
            <LazyPage>
              <Agents />
            </LazyPage>
          }
        />

        <Route
          path="history"
          element={
            <LazyPage>
              <History />
            </LazyPage>
          }
        />

        <Route
          path="history/:taskId"
          element={
            <LazyPage>
              <TaskDetails />
            </LazyPage>
          }
        />

        <Route
          path="files"
          element={
            <LazyPage>
              <Files />
            </LazyPage>
          }
        />

        <Route
          path="settings"
          element={
            <LazyPage>
              <Settings />
            </LazyPage>
          }
        />

        <Route
          path="*"
          element={
            <LazyPage>
              <NotFound />
            </LazyPage>
          }
        />

      </Route>

    </Routes>
  );
}
