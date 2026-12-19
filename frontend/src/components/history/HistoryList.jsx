import {
  History,
  SearchX,
  Workflow,
  Info,
} from "lucide-react";

import HistoryCard from "./HistoryCard";

import EmptyState from "../common/EmptyState";
import ErrorMessage from "../common/ErrorMessage";


// ========================================
// HISTORY CARD LOADING PLACEHOLDER
// ========================================

function HistoryCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="
        app-card min-w-0 space-y-5
        motion-safe:animate-pulse
      "
    >

      {/* Header placeholder */}

      <div className="flex items-start gap-3">

        <div
          className="
            h-11 w-11 shrink-0
            rounded-xl bg-surface-hover
          "
        />

        <div className="min-w-0 flex-1 space-y-2">

          <div
            className="
              h-4 w-full
              rounded bg-surface-hover
            "
          />

          <div
            className="
              h-4 w-4/5
              rounded bg-surface-hover
            "
          />

          <div
            className="
              h-3 w-1/2
              rounded bg-surface-hover
            "
          />

        </div>

      </div>


      {/* Status and date placeholder */}

      <div className="flex justify-between gap-3">

        <div
          className="
            h-6 w-24
            rounded-lg bg-surface-hover
          "
        />

        <div
          className="
            h-5 w-28
            rounded bg-surface-hover
          "
        />

      </div>


      {/* Execution metrics placeholder */}

      <div
        className="
          grid grid-cols-1 gap-2
          border-t border-border
          pt-4 sm:grid-cols-3
        "
      >

        {Array.from(
          { length: 3 },
          (_, index) => (

            <div
              key={index}
              className="
                min-w-0 space-y-3
                rounded-xl border
                border-border p-3
              "
            >

              <div
                className="
                  h-3 w-full
                  rounded bg-surface-hover
                "
              />

              <div
                className="
                  h-6 w-12
                  rounded bg-surface-hover
                "
              />

            </div>

          )
        )}

      </div>


      {/* Progress placeholder */}

      <div className="space-y-2">

        <div
          className="
            h-3 w-32
            rounded bg-surface-hover
          "
        />

        <div
          className="
            h-2 w-full rounded-full
            bg-surface-hover
          "
        />

        <div
          className="
            h-3 w-3/4
            rounded bg-surface-hover
          "
        />

      </div>


      {/* Attachment placeholder */}

      <div
        className="
          h-16 w-full rounded-xl
          bg-surface-hover
        "
      />


      {/* Actions placeholder */}

      <div className="space-y-2">

        <div
          className="
            h-10 w-full rounded-xl
            bg-surface-hover
          "
        />

        <div className="grid grid-cols-2 gap-2">

          <div
            className="
              h-9 rounded-xl
              bg-surface-hover
            "
          />

          <div
            className="
              h-9 rounded-xl
              bg-surface-hover
            "
          />

        </div>

      </div>

    </div>
  );
}


// ========================================
// HISTORY LOADING STATE
// ========================================

function HistoryLoading({
  isSearching = false,
  pageSize = 6,
}) {

  // Limit placeholders to six cards
  // to avoid excessive layout movement.

  const skeletonCount =
    Number.isInteger(pageSize) &&
    pageSize > 0
      ? Math.min(pageSize, 6)
      : 6;


  return (
    <div
      aria-busy="true"
      className="min-w-0 space-y-4"
    >

      <p
        role="status"
        className="text-sm text-muted"
      >
        {isSearching
          ? "Searching task history..."
          : "Loading task history..."}
      </p>

      <div
        className="
          grid min-w-0 grid-cols-1
          gap-4 xl:grid-cols-2
        "
      >

        {Array.from(
          { length: skeletonCount },
          (_, index) => (

            <HistoryCardSkeleton
              key={index}
            />

          )
        )}

      </div>

    </div>
  );
}


// ========================================
// HISTORY RESULTS HEADER
// ========================================

function HistoryResultsHeader({
  recordCount = 0,
  pagination = null,
  hasFilters = false,
}) {

  const hasValidPagination =
    pagination &&
    Number.isInteger(
      pagination.totalTasks
    ) &&
    pagination.totalTasks >= recordCount &&
    Number.isInteger(
      pagination.startIndex
    ) &&
    Number.isInteger(
      pagination.endIndex
    ) &&
    pagination.startIndex >= 1 &&
    pagination.endIndex >=
      pagination.startIndex &&
    pagination.endIndex <=
      pagination.totalTasks &&
    pagination.endIndex -
      pagination.startIndex + 1 ===
      recordCount;


  const resultDescription =
    hasValidPagination
      ? `Showing ${pagination.startIndex}–` +
        `${pagination.endIndex} of ` +
        `${pagination.totalTasks} ` +
        `${hasFilters ? "matching tasks" : "tasks"}`
      : `Showing ${recordCount} ` +
        `${recordCount === 1 ? "task" : "tasks"}`;


  return (
    <div
      className="
        flex min-w-0 flex-col gap-3
        sm:flex-row sm:flex-wrap
        sm:items-center
        sm:justify-between
      "
    >

      <div className="flex min-w-0 items-center gap-3">

        <div
          className="
            flex h-10 w-10 shrink-0
            items-center justify-center
            rounded-xl bg-primary-500/10
            text-primary-500
          "
        >

          <History
            size={21}
            aria-hidden="true"
          />

        </div>

        <div className="min-w-0 space-y-1">

          <h2 className="text-lg font-semibold text-foreground">
            Previous Task Executions
          </h2>

          <p
            role="status"
            aria-live="polite"
            className="text-xs text-muted"
          >
            {resultDescription}
          </p>

        </div>

      </div>

      {hasFilters && (

        <span
          className="
            inline-flex w-fit items-center
            gap-1.5 rounded-lg
            border border-primary-500/20
            bg-primary-500/10 px-3 py-1.5
            text-xs font-medium
            text-primary-700
            dark:text-primary-300
          "
        >

          <Info
            size={14}
            aria-hidden="true"
          />

          Filtered Results

        </span>

      )}

    </div>
  );
}


// ========================================
// MAIN HISTORY LIST COMPONENT
// ========================================

export default function HistoryList({
  tasks = [],

  pagination = null,

  loading = false,

  isSearching = false,

  error = null,

  hasFilters = false,

  onRetry,

  onClearFilters,

  onCreateTask,

  onViewDetails,

  onReusePrompt,

  onDeleteTask,
  deleteDisabled = false,

  disabled = false,

  className = "",
}) {

  const records =
    Array.isArray(tasks)
      ? tasks
      : [];


  // ======================================
  // LOADING STATE
  // ======================================

  if (loading || isSearching) {
    return (
      <section
        aria-label="Task history records"
        className={`min-w-0 ${className}`}
      >

        <HistoryLoading
          isSearching={isSearching}
          pageSize={
            pagination?.pageSize || 6
          }
        />

      </section>
    );
  }


  // ======================================
  // ERROR STATE
  // ======================================

  if (error) {
    return (
      <section
        aria-label="Task history records"
        className={`min-w-0 ${className}`}
      >

        <ErrorMessage
          title="Unable to Load Task History"
          message={error}
          onRetry={
            !disabled &&
            typeof onRetry === "function"
              ? onRetry
              : undefined
          }
          retryLabel="Retry History"
        />

      </section>
    );
  }


  // ======================================
  // EMPTY HISTORY STATES
  // ======================================

  if (records.length === 0) {

    // A nonzero total with an empty page
    // is different from an empty dataset.

    if (pagination?.totalTasks > 0) {
      return (
        <section
          aria-label="Task history records"
          className={`min-w-0 ${className}`}
        >

          <EmptyState
            icon={History}
            title="No Tasks on This Page"
            description="This page does not contain any task records. Refresh the history to retrieve the latest available records."
            actionLabel={
              !disabled &&
              typeof onRetry === "function"
                ? "Refresh History"
                : undefined
            }
            onAction={
              !disabled
                ? onRetry
                : undefined
            }
          />

        </section>
      );
    }


    // No records matching current filters.

    if (hasFilters) {
      return (
        <section
          aria-label="Task history records"
          className={`min-w-0 ${className}`}
        >

          <EmptyState
            icon={SearchX}
            title="No Matching Tasks"
            description="No task records match your current search or execution status. Try another keyword or clear your filters."
            actionLabel={
              !disabled &&
              typeof onClearFilters === "function"
                ? "Clear Filters"
                : undefined
            }
            onAction={
              !disabled
                ? onClearFilters
                : undefined
            }
          />

        </section>
      );
    }


    // No history records available.

    return (
      <section
        aria-label="Task history records"
        className={`min-w-0 ${className}`}
      >

        <EmptyState
          icon={Workflow}
          title="No Task History Available"
          description="There are no task records to display. Visit the Task Workspace to prepare a new task."
          actionLabel={
            !disabled &&
            typeof onCreateTask === "function"
              ? "Go to Task Workspace"
              : undefined
          }
          onAction={
            !disabled
              ? onCreateTask
              : undefined
          }
        />

      </section>
    );

  }


  // ======================================
  // SUCCESSFUL HISTORY RESPONSE
  // ======================================

  return (
    <section
      aria-label="Task history records"
      aria-busy="false"
      className={`min-w-0 space-y-4 ${className}`}
    >

      <HistoryResultsHeader
        recordCount={records.length}
        pagination={pagination}
        hasFilters={hasFilters}
      />


      {/* Responsive history card grid */}

      <div
        role="list"
        aria-label="Previous task executions"
        className="
          grid min-w-0 grid-cols-1
          gap-4 xl:grid-cols-2
        "
      >

        {records.map((task) => (

          <div
            key={task.task_id}
            role="listitem"
            className="h-full min-w-0"
          >

            <HistoryCard
              task={task}
              onViewDetails={onViewDetails}
              onReusePrompt={onReusePrompt}
              onDeleteTask={onDeleteTask}
              deleteDisabled={deleteDisabled}
              disabled={disabled}
            />

          </div>

        ))}

      </div>


      {/* Historical outcome clarification */}

      <p
        className="
          text-center text-xs
          leading-relaxed text-muted
        "
      >
        Execution statuses describe recorded task
        outcomes and do not represent live agent
        activity.
      </p>

    </section>
  );
}
