
import {
  Loader2,
  Timer,
  Workflow,
  Layers,
  CheckCircle2,
  XCircle,
  Clock,
  Info,
  CircleAlert,
} from "lucide-react";


// ========================================
// COMMON COMPONENTS
// ========================================

import Card from "../common/Card";

import StatusBadge from "../common/StatusBadge";


// ========================================
// FORMATTING UTILITIES
// ========================================

import {
  formatElapsedTime,
  formatDuration,
  formatPercentage,
} from "../../utils/formatters";


// ========================================
// VALIDATE EXECUTION SUMMARY
// ========================================

function validateExecutionSummary(summary) {

  if (
    !summary ||
    typeof summary !== "object" ||
    Array.isArray(summary)
  ) {
    return false;
  }

  const counts = [

    summary.total_steps,

    summary.completed_steps,

    summary.failed_steps,

    summary.pending_steps,

  ];

  const validCounts = counts.every(
    (value) =>
      Number.isInteger(value) &&
      value >= 0
  );

  if (!validCounts) {
    return false;
  }

  return (

    summary.completed_steps +

    summary.failed_steps +

    summary.pending_steps

    === summary.total_steps

  );

}


// ========================================
// PROGRESS STATISTIC COMPONENT
// ========================================

function ProgressStat({

  label,

  value,

  icon: Icon,

  color = "text-foreground",

}) {

  return (

    <div
      className="min-w-0 rounded-xl
                 border border-border
                 bg-background/50 p-3"
    >

      <div className="flex items-center gap-2">

        <Icon

          size={16}

          className={`shrink-0 ${color}`}

          aria-hidden="true"

        />

        <p
          className="break-words text-xs
                     font-medium text-muted"
        >

          {label}

        </p>

      </div>

      <p
        className={`mt-2 text-xl font-bold
                    tabular-nums ${color}`}
      >

        {value}

      </p>

    </div>

  );

}


// ========================================
// RUNNING EXECUTION STATE
// ========================================

function RunningProgress({

  elapsedSeconds = 0,

  demoMode = true,

  className = "",

}) {

  return (

    <Card

      title="Executing Your Task"

      description={
        demoMode

          ? "Waiting for the demonstration workflow response."

          : "Waiting for the AI workflow response."
      }

      icon={Workflow}

      action={
        <StatusBadge status="running" />
      }

      className={`min-w-0 ${className}`}

    >

      <div className="min-w-0 space-y-5">


        {/* Execution Waiting Indicator */}

        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap
                     items-center gap-4
                     rounded-xl border
                     border-primary-500/20
                     bg-primary-500/5 p-4"
        >

          <div
            className="flex h-14 w-14
                       shrink-0 items-center
                       justify-center rounded-xl
                       bg-primary-500/10"
          >

            <Loader2

              size={28}

              className="animate-spin
                         text-primary-500
                         motion-reduce:animate-none"

              aria-hidden="true"

            />

          </div>

          <div className="min-w-0 flex-1">

            <h3
              className="text-sm font-semibold
                         text-foreground"
            >

              Processing Task Request

            </h3>

            <p
              className="mt-1 text-xs
                         leading-relaxed text-muted"
            >

              {demoMode

                ? "The frontend demonstration is preparing a simulated workflow response."

                : "Your request is being processed. Agent execution details will appear when the workflow response is received."}

            </p>

          </div>

        </div>


        {/* Indeterminate Progress Indicator */}

        <div className="space-y-2">

          <div
            className="flex items-center
                       justify-between gap-3"
          >

            <p
              className="text-xs font-medium
                         text-muted"
            >

              Execution in progress

            </p>

            <span
              className="text-xs
                         text-primary-500"
            >

              Please wait

            </span>

          </div>

          <div

            role="progressbar"

            aria-label="Task execution in progress"

            className="relative h-2
                       overflow-hidden
                       rounded-full
                       bg-surface-hover"

          >

            <div
              className="absolute inset-y-0
                         left-0 w-full
                         animate-pulse
                         rounded-full
                         bg-primary-500/60
                         motion-reduce:animate-none"
            />

          </div>

        </div>


        {/* Elapsed Execution Timer */}

        <div
          className="flex flex-wrap
                     items-center
                     justify-between gap-3
                     rounded-xl border
                     border-border
                     bg-background/50 p-4"
        >

          <div className="flex items-center gap-3">

            <Timer

              size={22}

              className="shrink-0
                         text-primary-500"

              aria-hidden="true"

            />

            <div>

              <p
                className="text-sm font-medium
                           text-foreground"
              >

                Elapsed Time

              </p>

              <p
                className="mt-1 text-xs
                           text-muted"
              >

                Time since request started

              </p>

            </div>

          </div>

          <span
            className="font-mono text-2xl
                       font-bold tabular-nums
                       text-foreground"
          >

            {formatElapsedTime(elapsedSeconds)}

          </span>

        </div>


        {/* Execution Information */}

        <div
          className="flex items-start
                     gap-2 border-t
                     border-border pt-4"
        >

          <Info

            size={16}

            className="mt-0.5 shrink-0
                       text-primary-500"

            aria-hidden="true"

          />

          <p
            className="text-xs leading-relaxed
                       text-muted"
          >

            {demoMode

              ? "Demonstration mode does not execute actual AI agents or upload files."

              : "Execution time depends on task complexity and external service response times."}

            {" "}

            The waiting indicator does not
            represent a measured completion
            percentage.

          </p>

        </div>

      </div>

    </Card>

  );

}


// ========================================
// INVALID SUMMARY STATE
// ========================================

function InvalidSummary({

  status,

  className = "",

}) {

  return (

    <Card

      title="Workflow Progress"

      icon={Workflow}

      action={
        <StatusBadge status={status} />
      }

      className={`min-w-0 ${className}`}

    >

      <div
        className="flex items-start
                   gap-3 rounded-xl border
                   border-amber-500/20
                   bg-amber-500/5 p-4"
      >

        <CircleAlert

          size={20}

          className="mt-0.5 shrink-0
                     text-amber-500"

          aria-hidden="true"

        />

        <div className="min-w-0 flex-1">

          <p
            className="text-sm font-semibold
                       text-foreground"
          >

            Execution Statistics Unavailable

          </p>

          <p
            className="mt-1 text-xs
                       leading-relaxed text-muted"
          >

            The returned execution summary is
            missing or contains inconsistent
            step counts. A reliable completion
            percentage cannot be calculated.

          </p>

        </div>

      </div>

    </Card>

  );

}


// ========================================
// RETURNED WORKFLOW PROGRESS
// ========================================

function CompletedProgress({

  result,

  className = "",

}) {

  const summary =
    result.execution_summary;


  if (!validateExecutionSummary(summary)) {

    return (

      <InvalidSummary

        status={result.status}

        className={className}

      />

    );

  }


  // ========================================
  // EXECUTION STATISTICS
  // ========================================

  const total =
    summary.total_steps;

  const completed =
    summary.completed_steps;

  const failed =
    summary.failed_steps;

  const pending =
    summary.pending_steps;


  const completedPercentage =
    total > 0

      ? (completed / total) * 100

      : 0;


  const failedPercentage =
    total > 0

      ? (failed / total) * 100

      : 0;


  const pendingPercentage =
    total > 0

      ? (pending / total) * 100

      : 0;


  const progressSegments = [

    {

      key: "completed",

      label: "Completed",

      value: completed,

      percentage: completedPercentage,

      background: "bg-green-500",

    },

    {

      key: "failed",

      label: "Failed",

      value: failed,

      percentage: failedPercentage,

      background: "bg-red-500",

    },

    {

      key: "pending",

      label: "Pending",

      value: pending,

      percentage: pendingPercentage,

      background: "bg-amber-500",

    },

  ];


  // ========================================
  // RETURNED WORKFLOW INTERFACE
  // ========================================

  return (

    <Card

      title="Workflow Progress"

      description="Completion statistics from the returned workflow response."

      icon={Workflow}

      action={
        <StatusBadge status={result.status} />
      }

      className={`min-w-0 ${className}`}

    >

      <div className="min-w-0 space-y-5">


        {/* Completion Percentage */}

        <div
          className="flex flex-wrap
                     items-center
                     justify-between gap-3"
        >

          <div>

            <p
              className="text-sm font-semibold
                         text-foreground"
            >

              Workflow Completion

            </p>

            <p
              className="mt-1 text-xs
                         text-muted"
            >

              {completed} of {total} planned
              steps completed

            </p>

          </div>

          <p
            className="text-3xl font-bold
                       tabular-nums
                       text-foreground"
          >

            {total > 0

              ? formatPercentage(
                  completedPercentage
                )

              : "N/A"}

          </p>

        </div>


        {/* Segmented Workflow Progress Bar */}

        <div

          role="img"

          aria-label={
            total > 0

              ? `${completed} completed, ${failed} failed, ${pending} pending out of ${total} planned steps.`

              : "No planned execution steps."
          }

          className="flex h-3 w-full
                     overflow-hidden
                     rounded-full
                     bg-surface-hover"

        >

          {progressSegments.map(
            (segment) => (

              segment.percentage > 0 && (

                <div

                  key={segment.key}

                  className={
                    segment.background
                  }

                  style={{

                    width:
                      `${segment.percentage}%`,

                  }}

                />

              )

            )
          )}

        </div>


        {/* Progress Legend */}

        <div
          className="flex flex-wrap
                     items-center gap-x-4
                     gap-y-2"
        >

          {progressSegments.map(
            (segment) => (

              <div

                key={segment.key}

                className="flex items-center
                           gap-2"

              >

                <span

                  aria-hidden="true"

                  className={`h-2.5 w-2.5
                              rounded-full
                              ${segment.background}`}

                />

                <span
                  className="text-xs text-muted"
                >

                  {segment.label}:{" "}
                  {segment.value}

                </span>

              </div>

            )
          )}

        </div>


        {/* Execution Statistic Cards */}

        <div
          className="grid grid-cols-2
                     gap-3 lg:grid-cols-4"
        >

          <ProgressStat

            label="Total Steps"

            value={total}

            icon={Layers}

            color="text-primary-500"

          />

          <ProgressStat

            label="Completed"

            value={completed}

            icon={CheckCircle2}

            color="text-green-500"

          />

          <ProgressStat

            label="Failed"

            value={failed}

            icon={XCircle}

            color="text-red-500"

          />

          <ProgressStat

            label="Pending"

            value={pending}

            icon={Clock}

            color="text-amber-500"

          />

        </div>


        {/* Execution Duration */}

        <div
          className="flex flex-wrap
                     items-center
                     justify-between gap-3
                     rounded-xl border
                     border-border
                     bg-background/50 p-3"
        >

          <div className="flex items-center gap-2">

            <Timer

              size={18}

              className="text-primary-500"

              aria-hidden="true"

            />

            <span
              className="text-sm text-muted"
            >

              Reported Execution Duration

            </span>

          </div>

          <span
            className="text-sm font-semibold
                       tabular-nums
                       text-foreground"
          >

            {formatDuration(
              result.execution_time_seconds
            )}

          </span>

        </div>


        {/* Completion Information */}

        <div
          className="flex items-start
                     gap-2 border-t
                     border-border pt-4"
        >

          <Info

            size={16}

            className="mt-0.5 shrink-0
                       text-primary-500"

            aria-hidden="true"

          />

          <p
            className="text-xs leading-relaxed
                       text-muted"
          >

            Completion is calculated using
            successfully completed planned
            steps. It does not represent
            elapsed execution time or guarantee
            that all requested deliverables
            were generated.

            {pending > 0 && (

              <>

                {" "}

                Pending steps in a returned
                response are not necessarily
                still running.

              </>

            )}

          </p>

        </div>

      </div>

    </Card>

  );

}


// ========================================
// MAIN TASK PROGRESS COMPONENT
// ========================================

export default function TaskProgress({

  isExecuting = false,

  elapsedSeconds = 0,

  result = null,

  demoMode = true,

  className = "",

}) {


  // Show the waiting state while
  // an execution request is active.

  if (isExecuting) {

    return (

      <RunningProgress

        elapsedSeconds={elapsedSeconds}

        demoMode={demoMode}

        className={className}

      />

    );

  }


  // Show returned execution statistics
  // after receiving a workflow response.

  if (result) {

    return (

      <CompletedProgress

        result={result}

        className={className}

      />

    );

  }


  // No active request or workflow result.

  return null;

}
