import { Link } from "react-router-dom";

import {
  History,
  ArrowRight,
  ChevronRight,
  Clock3,
  FolderOpen,
  CalendarDays,
  FileText,
  Workflow,
  Paperclip,
  Plus,
  Info,
} from "lucide-react";

import Card from "../common/Card";
import StatusBadge from "../common/StatusBadge";
import EmptyState from "../common/EmptyState";
import ErrorMessage from "../common/ErrorMessage";


// ========================================
// CONFIGURATION
// ========================================

const MAX_RECENT_TASKS = 5;


// ========================================
// DATE FORMATTER
// ========================================

function formatTaskDate(value) {
  if (!value) {
    return "Date unavailable";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}


// ========================================
// EXECUTION DURATION FORMATTER
// ========================================

function formatDuration(seconds) {
  if (
    typeof seconds !== "number" ||
    !Number.isFinite(seconds) ||
    seconds < 0
  ) {
    return "Duration unavailable";
  }

  if (seconds < 60) {
    return `${seconds.toFixed(2)} sec`;
  }

  const minutes = Math.floor(seconds / 60);

  const remainingSeconds = Math.floor(
    seconds % 60
  );

  return `${minutes}m ${remainingSeconds}s`;
}


// ========================================
// TASK METADATA COMPONENT
// ========================================

function TaskMetadata({
  icon: Icon,
  children,
}) {
  return (
    <span
      className="inline-flex items-center
                 gap-1.5 text-xs text-muted"
    >

      <Icon
        size={14}
        className="shrink-0"
        aria-hidden="true"
      />

      <span>{children}</span>

    </span>
  );
}


// ========================================
// INDIVIDUAL RECENT TASK ITEM
// ========================================

function RecentTaskItem({ task }) {

  const generatedFileCount =
    Array.isArray(task.generated_files)
      ? task.generated_files.length
      : 0;

  const totalSteps =
    task.execution_summary?.total_steps ?? 0;

  const completedSteps =
    task.execution_summary?.completed_steps ?? 0;


  return (
    <Link
      to={`/history/${encodeURIComponent(task.task_id)}`}
      className="group flex items-start gap-3
                 rounded-xl border border-transparent
                 p-3 transition-colors
                 hover:border-primary-500/20
                 hover:bg-surface-hover
                 focus-visible:outline-none
                 focus-visible:ring-2
                 focus-visible:ring-primary-500
                 sm:gap-4 sm:p-4"
    >

      {/* Task Icon */}

      <div
        className="flex h-11 w-11 shrink-0
                   items-center justify-center
                   rounded-xl bg-primary-500/10
                   text-primary-500"
      >
        <FileText
          size={21}
          aria-hidden="true"
        />
      </div>


      {/* Task Information */}

      <div className="min-w-0 flex-1">

        <div
          className="flex flex-col gap-2
                     sm:flex-row sm:items-start
                     sm:justify-between"
        >

          {/* Task Prompt */}

          <h3
            className="line-clamp-2 break-words
                       text-sm font-semibold
                       leading-relaxed text-foreground
                       transition-colors
                       group-hover:text-primary-600
                       dark:group-hover:text-primary-400"
          >
            {task.prompt || "Untitled Task"}
          </h3>


          {/* Task Status */}

          <div className="shrink-0 self-start">

            <StatusBadge
              status={task.status || "unknown"}
            />

          </div>

        </div>


        {/* Execution Metadata */}

        <div
          className="mt-3 flex flex-wrap
                     items-center gap-x-4 gap-y-2"
        >

          <TaskMetadata icon={Clock3}>

            {formatDuration(
              task.execution_time_seconds
            )}

          </TaskMetadata>


          <TaskMetadata icon={Workflow}>

            {completedSteps}/{totalSteps} steps

          </TaskMetadata>


          <TaskMetadata icon={FolderOpen}>

            {generatedFileCount}{" "}
            {generatedFileCount === 1
              ? "file"
              : "files"}

          </TaskMetadata>

        </div>


        {/* Uploaded File */}

        {task.uploaded_file && (

          <div
            className="mt-2 flex min-w-0
                       items-center gap-1.5
                       text-xs text-muted"
          >

            <Paperclip
              size={14}
              className="shrink-0"
              aria-hidden="true"
            />

            <span
              className="truncate"
              title={task.uploaded_file}
            >
              {task.uploaded_file}
            </span>

          </div>

        )}


        {/* Task Creation Date */}

        <div className="mt-2">

          <TaskMetadata icon={CalendarDays}>

            {formatTaskDate(task.created_at)}

          </TaskMetadata>

        </div>

      </div>


      {/* Navigation Arrow */}

      <ChevronRight
        size={19}
        aria-hidden="true"
        className="mt-1 hidden shrink-0
                   text-muted transition-transform
                   group-hover:translate-x-1
                   group-hover:text-primary-500
                   sm:block"
      />

    </Link>
  );
}


// ========================================
// RECENT TASKS LOADING SKELETON
// ========================================

function RecentTasksSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading recent tasks"
      className="space-y-4"
    >

      {Array.from({ length: 3 }).map((_, index) => (

        <div
          key={index}
          className="flex animate-pulse
                     items-start gap-3 p-3"
        >

          <div
            className="h-11 w-11 shrink-0
                       rounded-xl bg-surface-hover"
          />

          <div className="flex-1 space-y-3">

            <div
              className="h-4 w-3/4 rounded
                         bg-surface-hover"
            />

            <div
              className="h-3 w-1/2 rounded
                         bg-surface-hover"
            />

            <div
              className="h-3 w-1/3 rounded
                         bg-surface-hover"
            />

          </div>

        </div>

      ))}

    </div>
  );
}


// ========================================
// RECENT TASKS SECTION
// ========================================

export default function RecentTasks({
  tasks = null,
  loading = false,
  error = null,
  onRetry,
}) {

  const recentTasks = Array.isArray(tasks)
    ? tasks.slice(0, MAX_RECENT_TASKS)
    : [];


  return (
    <Card
      title="Recent Tasks"
      description="Your latest AI-powered task executions."
      icon={History}
      action={
        <Link
          to="/history"
          className="inline-flex items-center
                     gap-1.5 whitespace-nowrap
                     rounded-lg px-2 py-1
                     text-sm font-medium
                     text-primary-600
                     hover:bg-primary-500/10
                     dark:text-primary-400
                     focus-visible:outline-none
                     focus-visible:ring-2
                     focus-visible:ring-primary-500"
        >
          View All

          <ArrowRight
            size={16}
            aria-hidden="true"
          />

        </Link>
      }
    >

      {/* Loading State */}

      {loading ? (

        <RecentTasksSkeleton />

      ) : error ? (

        /* Error State */

        <ErrorMessage
          title="Unable to load recent tasks"
          message={
            typeof error === "string"
              ? error
              : error.message ||
                "Task history is currently unavailable."
          }
          onRetry={onRetry}
        />

      ) : tasks === null ? (

        /* Backend Not Connected */

        <div
          className="flex flex-col items-center
                     justify-center gap-3
                     rounded-xl border border-dashed
                     border-border bg-background
                     px-4 py-10 text-center"
        >

          <Info
            size={30}
            className="text-primary-500"
          />

          <h3
            className="text-sm font-semibold
                       text-foreground"
          >
            Task history not connected
          </h3>

          <p
            className="max-w-sm text-sm
                       leading-relaxed text-muted"
          >
            Your recent task executions will appear
            here once the backend data is connected.
          </p>

        </div>

      ) : recentTasks.length === 0 ? (

        /* Empty State */

        <div className="space-y-4">

          <EmptyState
            icon={History}
            title="No recent tasks"
            description="Create your first task and let PromptPilot coordinate the AI agents for you."
          />

          <div className="flex justify-center">

            <Link
              to="/tasks"
              className="btn-primary"
            >
              <Plus size={18} />

              Create New Task

            </Link>

          </div>

        </div>

      ) : (

        /* Recent Task Records */

        <div className="divide-y divide-border">

          {recentTasks.map((task) => (

            <RecentTaskItem
              key={task.task_id}
              task={task}
            />

          ))}

        </div>

      )}

    </Card>
  );
}