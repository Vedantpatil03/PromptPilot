import {
  NavLink,
  Link,
  useNavigate,
  useLocation,
} from "react-router-dom";

import {
  Bot,
  Plus,
  Sparkles,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";

// ========================================
// CONTEXT AND UTILITIES
// ========================================

import { useTaskContext } from "../../context/TaskContext";

import { APP_NAME, APP_VERSION } from "../../config/appConfig";

import {
  workspaceNavigation,
  secondaryNavigation,
} from "../../utils/navigation";

// ========================================
// REUSABLE SIDEBAR NAVIGATION ITEM
// ========================================

function SidebarNavItem({
  item,
  collapsed,
  onNavigate,
}) {
  const Icon = item.icon;

  return (
    <NavLink
      to={item.path}
      end={item.path === "/"}
      onClick={onNavigate}
      title={item.label}
      aria-label={item.label}
      className={({ isActive }) =>
        [
          "nav-item min-h-[44px] min-w-0",

          "focus-visible:ring-inset",

          isActive
            ? "nav-item-active font-semibold"
            : "",

          collapsed
            ? "justify-center !px-2"
            : "",
        ].join(" ")
      }
    >
      <Icon
        size={20}
        className="shrink-0"
        aria-hidden="true"
      />

      {!collapsed && (
        <span
          className="min-w-0 truncate
                     text-sm font-medium"
        >
          {item.label}
        </span>
      )}
    </NavLink>
  );
}

// ========================================
// MAIN SIDEBAR COMPONENT
// ========================================

export default function Sidebar({
  collapsed = false,
  mobile = false,
  onToggleCollapse,
  onClose,
  onNavigate,
}) {
  // ======================================
  // NAVIGATION AND TASK CONTEXT
  // ======================================

  const navigate = useNavigate();

  const location = useLocation();

  const {
    startNewTask,
    isExecuting,
  } = useTaskContext();

  // ======================================
  // SIDEBAR DERIVED STATE
  // ======================================

  const isCollapsed =
    mobile ? false : collapsed;

  const collapseLabel =
    isCollapsed
      ? "Expand sidebar"
      : "Collapse sidebar";

  // ======================================
  // HANDLE NEW TASK
  // ======================================

  function handleNewTask() {
    // TaskContext prevents resetting
    // an actively executing task.

    const wasStarted =
      startNewTask();

    // Do not navigate or close the mobile
    // drawer if the reset was rejected.

    if (!wasStarted) {
      return;
    }

    // Navigate only when necessary.
    //
    // If already on the Task Workspace,
    // centralized state has been reset.

    if (location.pathname !== "/tasks") {
      navigate("/tasks");
    }

    // Close mobile navigation after
    // successful workspace reset.

    if (typeof onNavigate === "function") {
      onNavigate();
    }
  }

  // ======================================
  // SIDEBAR INTERFACE
  // ======================================

  return (
    <aside
      id={
        mobile
          ? undefined
          : "desktop-sidebar"
      }
      aria-label="Application sidebar"
      className={[
        "flex h-full min-h-0 shrink-0 flex-col",

        "overflow-hidden border-r border-border",

        "bg-surface text-foreground",

        "transition-[width] duration-300",

        "motion-reduce:transition-none",

        mobile
          ? "w-full"
          : isCollapsed
          ? "w-20"
          : "w-64",
      ].join(" ")}
    >
      {/* ================================
          BRANDING SECTION
      ================================ */}

      <div
        className={[
          "flex min-h-[76px] shrink-0 items-center gap-2",

          "border-b border-border",

          isCollapsed
            ? "justify-center px-3"
            : mobile
            ? "px-3"
            : "px-5",
        ].join(" ")}
      >
        <Link
          to="/"
          onClick={onNavigate}
          aria-label={`${APP_NAME} Dashboard`}
          title={`${APP_NAME} Dashboard`}
          className="flex min-w-0
                     items-center gap-3
                     rounded-xl
                     focus-visible:ring-inset"
        >
          <div
            className="flex h-11 w-11 shrink-0
                       items-center justify-center
                       rounded-2xl bg-primary-600
                       text-white shadow-glow"
          >
            <Bot
              size={26}
              aria-hidden="true"
            />
          </div>

          {!isCollapsed && (
            <div className="min-w-0">
              <p
                className="truncate text-lg
                           font-bold tracking-tight"
              >
                {APP_NAME}
              </p>

              <p
                className="truncate text-[11px]
                           text-muted"
              >
                AI Agent Platform
              </p>
            </div>
          )}
        </Link>

        {/* Mobile Navigation Close Button */}

        {mobile && (
          <button
            type="button"
            onClick={onClose}
            className="btn-icon ml-auto
                       h-11 w-11 shrink-0
                       focus-visible:ring-inset"
            aria-label="Close navigation"
            title="Close navigation"
          >
            <X
              size={20}
              aria-hidden="true"
            />
          </button>
        )}
      </div>

      {/* ================================
          SCROLLABLE SIDEBAR BODY
      ================================ */}

      <div
        className="scroll-contained
                   flex min-h-0 min-w-0
                   flex-1 flex-col
                   overflow-y-auto
                   overflow-x-hidden"
      >
        {/* ==============================
            NEW TASK SHORTCUT
        ============================== */}

        <div className="shrink-0 px-3 py-4">
          <button
            type="button"
            onClick={handleNewTask}
            aria-label="Create new task"
            title={
              isExecuting
                ? "A task is currently executing"
                : "New Task"
            }
            className={[
              "btn-primary min-h-[44px] w-full",

              "focus-visible:ring-inset",

              isCollapsed
                ? "!px-2"
                : "",
            ].join(" ")}
          >
            <Plus
              size={20}
              className="shrink-0"
              aria-hidden="true"
            />

            {!isCollapsed && (
              <span>New Task</span>
            )}
          </button>

          {/* Active Execution Information */}

          {isExecuting && !isCollapsed && (
            <p
              role="status"
              className="mt-2 flex items-center
                         justify-center gap-2
                         text-xs text-muted"
            >
              <span
                className="h-2 w-2 shrink-0
                           animate-pulse rounded-full
                           bg-primary-500
                           motion-reduce:animate-none"
                aria-hidden="true"
              />

              Task execution in progress
            </p>
          )}
        </div>

        {/* ==============================
            MAIN NAVIGATION
        ============================== */}

        <nav
          aria-label="Workspace navigation"
          className="min-w-0 shrink-0
                     px-3 pb-4"
        >
          {!isCollapsed && (
            <p
              className="mb-3 px-3 text-[11px]
                         font-semibold uppercase
                         tracking-wider text-muted"
            >
              Workspace
            </p>
          )}

          <div className="space-y-1">
            {workspaceNavigation.map((item) => (
              <SidebarNavItem
                key={item.id}
                item={item}
                collapsed={isCollapsed}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        </nav>

        {/* ==============================
            FLEXIBLE SPACING
        ============================== */}

        <div
          className="min-h-2 flex-1"
          aria-hidden="true"
        />

        {/* ==============================
            BOTTOM NAVIGATION
        ============================== */}

        <div
          className="safe-bottom min-w-0
                     shrink-0 space-y-3
                     border-t border-border p-3"
        >
          {!isCollapsed && (
            <p
              className="px-3 text-[11px]
                         font-semibold uppercase
                         tracking-wider text-muted"
            >
              Preferences
            </p>
          )}

          <nav
            aria-label="Preferences navigation"
            className="space-y-1"
          >
            {secondaryNavigation.map((item) => (
              <SidebarNavItem
                key={item.id}
                item={item}
                collapsed={isCollapsed}
                onNavigate={onNavigate}
              />
            ))}
          </nav>

          {/* ============================
              DESKTOP COLLAPSE BUTTON
          ============================ */}

          {!mobile && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapseLabel}
              aria-expanded={!isCollapsed}
              aria-controls="desktop-sidebar"
              title={collapseLabel}
              className={[
                "nav-item min-h-[44px] w-full",

                "focus-visible:ring-inset",

                isCollapsed
                  ? "justify-center !px-2"
                  : "",
              ].join(" ")}
            >
              {isCollapsed ? (
                <PanelLeftOpen
                  size={20}
                  className="shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <PanelLeftClose
                  size={20}
                  className="shrink-0"
                  aria-hidden="true"
                />
              )}

              {!isCollapsed && (
                <span className="text-sm">
                  Collapse Sidebar
                </span>
              )}
            </button>
          )}

          {/* ============================
              APPLICATION INFORMATION
          ============================ */}

          {!isCollapsed && (
            <div
              className="rounded-xl border
                         border-border
                         bg-background p-3"
            >
              <div className="flex items-center gap-2">
                <Sparkles
                  size={17}
                  className="shrink-0
                             text-primary-500"
                  aria-hidden="true"
                />

                <p className="text-xs font-semibold">
                  {APP_NAME} v{APP_VERSION}
                </p>
              </div>

              <p
                className="mt-1 text-[11px]
                           text-muted"
              >
                AI-powered workspace
              </p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
