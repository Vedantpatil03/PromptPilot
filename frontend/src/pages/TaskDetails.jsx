import { useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTaskContext } from "../context/TaskContext";

import {
  FileQuestion,
  AlertTriangle,
  CircleAlert,
  Info,
  RefreshCw,
} from "lucide-react";


// ========================================
// TASK DETAILS CUSTOM HOOK
// ========================================

import {
  useTaskDetails,
} from "../hooks/useTaskDetails";


// ========================================
// TASK DETAILS COMPONENTS
// ========================================

import TaskDetailsHeader
  from "../components/taskDetails/TaskDetailsHeader";

import TaskInformation
  from "../components/taskDetails/TaskInformation";

import TaskDetailsSummary
  from "../components/taskDetails/TaskDetailsSummary";

import TaskDetailsExecution
  from "../components/taskDetails/TaskDetailsExecution";

import TaskDetailsResults
  from "../components/taskDetails/TaskDetailsResults";

import TaskDetailsFiles
  from "../components/taskDetails/TaskDetailsFiles";

import TaskDetailsErrors
  from "../components/taskDetails/TaskDetailsErrors";

import TaskDetailsActions
  from "../components/taskDetails/TaskDetailsActions";


// ========================================
// REUSABLE COMMON COMPONENTS
// ========================================

import Card from "../components/common/Card";

import Button from "../components/common/Button";

import Loader from "../components/common/Loader";

import EmptyState from "../components/common/EmptyState";

import ErrorMessage from "../components/common/ErrorMessage";


// ========================================
// DEMONSTRATION MODE
// ========================================

import { DEMO_MODE, HISTORY_DEMO_MODE } from "../config/appConfig";
import { getTaskDetails } from "../services/taskService";
import { isDemoTaskId } from "../utils/taskDetailsUtils";


// ========================================
// TASK DETAILS LOADING STATE
// ========================================

function TaskDetailsLoading() {

  return (

    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="min-w-0 space-y-6"
    >

      {/* LOADING MESSAGE */}

      <Card>

        <div className="flex flex-col items-center gap-3 py-5">

          <Loader size="lg" />

          <h2 className="text-base font-semibold">
            Loading Task Details
          </h2>

          <p className="text-center text-sm text-muted">
            Retrieving historical task information...
          </p>

        </div>

      </Card>


      {/* TASK INFORMATION SKELETON */}

      <Card>

        <div
          aria-hidden="true"
          className="space-y-5 motion-safe:animate-pulse"
        >

          <div className="flex items-center gap-3">

            <div className="h-11 w-11 rounded-xl bg-surface-hover" />

            <div className="flex-1 space-y-2">

              <div className="h-4 w-40 max-w-full rounded bg-surface-hover" />

              <div className="h-3 w-56 max-w-full rounded bg-surface-hover" />

            </div>

          </div>

          <div
            className="
              space-y-3 rounded-xl
              border border-border
              bg-background p-4
            "
          >

            <div className="h-3 w-full rounded bg-surface-hover" />

            <div className="h-3 w-5/6 rounded bg-surface-hover" />

            <div className="h-3 w-2/3 rounded bg-surface-hover" />

          </div>

          <div
            className="
              grid grid-cols-1 gap-3
              sm:grid-cols-2
            "
          >

            {Array.from({ length: 4 }).map((_, index) => (

              <div
                key={index}
                className="
                  space-y-3 rounded-xl
                  border border-border
                  bg-background p-4
                "
              >

                <div className="h-3 w-24 rounded bg-surface-hover" />

                <div className="h-4 w-3/4 rounded bg-surface-hover" />

              </div>

            ))}

          </div>

        </div>

      </Card>


      {/* EXECUTION SUMMARY SKELETON */}

      <Card>

        <div
          aria-hidden="true"
          className="space-y-5 motion-safe:animate-pulse"
        >

          <div className="h-5 w-44 max-w-full rounded bg-surface-hover" />

          <div
            className="
              grid grid-cols-1 gap-3
              sm:grid-cols-2
              xl:grid-cols-4
            "
          >

            {Array.from({ length: 4 }).map((_, index) => (

              <div
                key={index}
                className="
                  space-y-3 rounded-xl
                  border border-border
                  bg-background p-4
                "
              >

                <div className="h-10 w-10 rounded-lg bg-surface-hover" />

                <div className="h-3 w-24 rounded bg-surface-hover" />

                <div className="h-7 w-12 rounded bg-surface-hover" />

              </div>

            ))}

          </div>

          <div className="h-3 w-full rounded-full bg-surface-hover" />

        </div>

      </Card>

    </div>

  );

}


// ========================================
// SUMMARY-ONLY RECORD NOTICE
// ========================================

function SummaryOnlyNotice() {

  return (

    <div
      className="
        flex items-start gap-3
        rounded-xl
        border border-primary-500/20
        bg-primary-500/5 p-4
      "
    >

      <Info
        size={21}
        className="
          mt-0.5 shrink-0
          text-primary-500
        "
      />

      <div className="min-w-0 space-y-1">

        <h2 className="text-sm font-semibold">
          Summary-Only Historical Record
        </h2>

        <p className="text-sm leading-relaxed text-muted">
          This record contains task metadata, execution
          statistics and generated file information.
          Individual agent outputs, the complete execution
          plan, final response and detailed error messages
          are unavailable.
        </p>

        <p className="text-xs text-muted">
          Full execution information is not present in this record.
        </p>

      </div>

    </div>

  );

}


// ========================================
// REFRESH ERROR NOTICE
// ========================================

function RefreshErrorNotice({
  message,
  canRetry = false,
  onRetry,
}) {

  return (

    <div
      role="alert"
      className="
        flex flex-col gap-4
        rounded-xl
        border border-amber-500/20
        bg-amber-500/10 p-4
        sm:flex-row sm:items-start
      "
    >

      <div className="flex min-w-0 flex-1 items-start gap-3">

        <AlertTriangle
          size={22}
          className="mt-0.5 shrink-0 text-amber-500"
        />

        <div className="min-w-0 space-y-2">

          <h2 className="text-sm font-semibold">
            Unable to Refresh Task Details
          </h2>

          <p
            className="
              break-words text-sm text-muted
              [overflow-wrap:anywhere]
            "
          >
            {message || "The refresh request failed."}
          </p>

          <p className="text-xs text-muted">
            Previously retrieved information is still
            displayed and may be outdated.
          </p>

        </div>

      </div>


      {canRetry && (

        <Button
          variant="secondary"
          size="sm"
          icon={RefreshCw}
          onClick={onRetry}
          className="w-full shrink-0 sm:w-auto"
        >
          Retry Refresh
        </Button>

      )}

    </div>

  );

}


// ========================================
// TASK DETAILS ERROR STATE
// ========================================

function TaskDetailsError({
  details,
  onBack,
}) {

  // Invalid route parameter.

  if (details.isInvalidTaskId) {

    return (

      <EmptyState
        icon={AlertTriangle}
        title="Invalid Task ID"
        description={
          details.errorMessage ||
          "The supplied task ID has an unsupported format."
        }
        actionLabel="Back to Task History"
        onAction={onBack}
      />

    );

  }


  // Valid task ID but no matching record.

  if (details.isNotFound) {

    return (

      <EmptyState
        icon={FileQuestion}
        title="Task Not Found"
        description={
          details.errorMessage ||
          "The requested historical task could not be found."
        }
        actionLabel="Back to Task History"
        onAction={onBack}
      />

    );

  }


  // Invalid response or retrieval failure.

  return (

    <div className="space-y-4">

      <ErrorMessage
        title={
          details.isInvalidResponse
            ? "Invalid Task Details Response"
            : "Unable to Load Task Details"
        }
        message={
          details.errorMessage ||
          "The requested task information could not be retrieved."
        }
        onRetry={
          details.canRetry
            ? details.retryDetails
            : undefined
        }
        retryLabel="Retry Request"
      />

      <Button
        variant="secondary"
        onClick={onBack}
        className="w-full sm:w-auto"
      >
        Back to Task History
      </Button>

    </div>

  );

}


// ========================================
// MAIN TASK DETAILS PAGE
// ========================================

export default function TaskDetails() {

  // ======================================
  // ROUTE PARAMETERS
  // ======================================

  const { taskId } = useParams();

  const navigate = useNavigate();
  const { taskDataRevision, lastRemovedTaskId } = useTaskContext();


  // ======================================
  // TASK DETAILS STATE MANAGEMENT
  // ======================================

  // During the staged migration, explicit demo IDs from other demo
  // pages remain accessible and are labeled as demo. A real task ID
  // never falls back to demonstration data if the backend fails.
  const demoMode =
    HISTORY_DEMO_MODE || (DEMO_MODE && isDemoTaskId(taskId));

  const details = useTaskDetails(taskId, {
    requestDetails: demoMode ? undefined : getTaskDetails,
  });

  // If navigation occurred while a deletion was pending, do not keep
  // presenting details and downloads for the now-unavailable task.
  const seenDeletionRevision = useRef(taskDataRevision);
  useEffect(() => {
    if (seenDeletionRevision.current === taskDataRevision) return;
    seenDeletionRevision.current = taskDataRevision;
    if (!demoMode && lastRemovedTaskId === taskId) {
      navigate("/history", { replace: true });
    }
  }, [taskDataRevision, lastRemovedTaskId, taskId, demoMode, navigate]);


  // ======================================
  // NAVIGATION
  // ======================================

  function handleBackToHistory() {

    navigate("/history");

  }


  // ======================================
  // RENDER PAGE
  // ======================================

  return (

    <section
      className="
        min-w-0 space-y-6
        animate-fade-in
      "
    >

      {/* ==================================
          PAGE HEADER
      ================================== */}

      <TaskDetailsHeader
        isLoading={details.isLoading}
        isRefreshing={details.isRefreshing}
        canRefresh={details.canRefresh}
        demoMode={demoMode}
        onRefresh={details.refreshDetails}
      />


      {/* ==================================
          INITIAL LOADING STATE
      ================================== */}

      {details.isLoading ? (

        <TaskDetailsLoading />

      ) : details.hasError && !details.hasTask ? (

        /* =================================
           RETRIEVAL ERROR STATE
        ================================= */

        <TaskDetailsError
          details={details}
          onBack={handleBackToHistory}
        />

      ) : details.hasTask ? (

        /* =================================
           SUCCESSFUL TASK RETRIEVAL
        ================================= */

        <div
          key={details.task.task_id}
          className="min-w-0 space-y-6"
          aria-busy={details.isRefreshing}
        >

          {/* REFRESH ERROR */}

          {details.hasRefreshError && (

            <RefreshErrorNotice
              message={details.errorMessage}
              canRetry={details.canRetry}
              onRetry={details.retryDetails}
            />

          )}


          {/* INFORMATION AVAILABILITY */}

          {details.isSummaryOnly && (

            <SummaryOnlyNotice />

          )}


          {/* ORIGINAL TASK INFORMATION */}

          <TaskInformation
            task={details.task}
            disabled={details.isBusy}
          />


          {/* EXECUTION SUMMARY */}

          <TaskDetailsSummary
            task={details.task}
          />


          {/* AGENT EXECUTION TIMELINE */}

          <TaskDetailsExecution
            task={details.task}
          />


          {/* FINAL RESPONSE AND RESULTS */}

          <TaskDetailsResults
            task={details.task}
            demoMode={demoMode}
          />


          {/* GENERATED FILE METADATA */}

          {!details.hasFullDetails && (

            <TaskDetailsFiles
              task={details.task}
              demoMode={demoMode}
            />

          )}


          {/* HISTORICAL ERROR INFORMATION */}

          {!details.hasFullDetails && (

            <TaskDetailsErrors
              task={details.task}
            />

          )}


          {/* TASK ACTIONS */}

          <TaskDetailsActions
            task={details.task}
            disabled={details.isBusy}
          />

        </div>

      ) : (

        /* =================================
           UNEXPECTED EMPTY STATE
        ================================= */

        <EmptyState
          icon={CircleAlert}
          title="Task Information Unavailable"
          description="
            No valid historical task information
            is available to display.
          "
          actionLabel="Back to Task History"
          onAction={handleBackToHistory}
        />

      )}

    </section>

  );

}
