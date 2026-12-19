import {
  Workflow,
  Layers,
  CheckCircle2,
  XCircle,
  Clock,
  Timer,
  Files,
  Info,
} from "lucide-react";

import Card from "../common/Card";
import StatusBadge from "../common/StatusBadge";


// ========================================
// SUMMARY STAT CARD
// ========================================

function SummaryStat({
  label,
  value,
  icon: Icon,
  color,
}) {

  return (
    <div
      className="min-w-0 rounded-xl
                 border border-border
                 bg-background p-4"
    >

      <div
        className="flex items-center
                   justify-between gap-2"
      >

        <p className="text-xs text-muted">
          {label}
        </p>

        <Icon
          size={19}
          className={`shrink-0 ${color}`}
          aria-hidden="true"
        />

      </div>

      <p
        className={`mt-3 text-2xl
                    font-bold tabular-nums
                    ${color}`}
      >

        {value.toLocaleString()}

      </p>

    </div>
  );
}


// ========================================
// WORKFLOW STATUS DESCRIPTIONS
// ========================================

const statusDescriptions = {

  completed:
    "All required workflow operations completed successfully.",

  partially_completed:
    "Some workflow steps remain pending. Available results are displayed below.",

  partially_failed:
    "Some workflow operations failed. Successfully generated outputs remain available.",

  failed:
    "The workflow could not complete the requested task. Review the execution errors.",

};


// ========================================
// TASK SUMMARY COMPONENT
// ========================================

export default function TaskSummary({
  result = null,
}) {

  if (!result?.execution_summary) {
    return null;
  }


  // ========================================
  // EXECUTION SUMMARY INFORMATION
  // ========================================

  const summary =
    result.execution_summary;

  const totalSteps =
    summary.total_steps ?? 0;

  const completedSteps =
    summary.completed_steps ?? 0;

  const failedSteps =
    summary.failed_steps ?? 0;

  const pendingSteps =
    summary.pending_steps ?? 0;


  // ========================================
  // COMPLETION PERCENTAGE
  // ========================================

  const completionPercentage =
    totalSteps > 0
      ? Math.round(
          (completedSteps / totalSteps) * 100
        )
      : 0;

  const completedPercentage =
    totalSteps > 0
      ? (completedSteps / totalSteps) * 100
      : 0;

  const failedPercentage =
    totalSteps > 0
      ? (failedSteps / totalSteps) * 100
      : 0;

  const pendingPercentage =
    totalSteps > 0
      ? (pendingSteps / totalSteps) * 100
      : 0;


  // ========================================
  // GENERATED FILES AND DURATION
  // ========================================

  const generatedFileCount =
    Array.isArray(result.generated_files)
      ? result.generated_files.length
      : 0;

  const executionDuration =
    Number.isFinite(
      result.execution_time_seconds
    )
      ? `${result.execution_time_seconds.toFixed(2)} seconds`
      : "Unavailable";


  // ========================================
  // SUMMARY STATISTICS
  // ========================================

  const statistics = [

    {
      label: "Total Steps",
      value: totalSteps,
      icon: Layers,
      color:
        "text-primary-600 dark:text-primary-400",
    },

    {
      label: "Completed",
      value: completedSteps,
      icon: CheckCircle2,
      color:
        "text-green-600 dark:text-green-400",
    },

    {
      label: "Failed",
      value: failedSteps,
      icon: XCircle,
      color:
        "text-red-600 dark:text-red-400",
    },

    {
      label: "Pending",
      value: pendingSteps,
      icon: Clock,
      color:
        "text-amber-600 dark:text-amber-400",
    },

  ];


  // ========================================
  // STATUS DESCRIPTION
  // ========================================

  const statusDescription =
    statusDescriptions[result.status] ||
    "Review the available workflow results.";


  // ========================================
  // TASK SUMMARY INTERFACE
  // ========================================

  return (
    <Card

      title="Execution Summary"

      description="Overview of the completed execution request."

      icon={Workflow}

      action={
        <StatusBadge
          status={result.status}
        />
      }

    >

      <div className="space-y-5">


        {/* ================================
            WORKFLOW STATUS INFORMATION
        ================================ */}

        <div
          className="flex items-start gap-2
                     rounded-xl
                     border border-border
                     bg-background p-3"
        >

          <Info

            size={18}

            className="mt-0.5 shrink-0
                       text-primary-500"

            aria-hidden="true"

          />

          <p
            className="text-sm
                       leading-relaxed
                       text-muted"
          >

            {statusDescription}

          </p>

        </div>


        {/* ================================
            SUMMARY STAT CARDS
        ================================ */}

        <div
          className="grid grid-cols-2
                     gap-3 lg:grid-cols-4"
        >

          {statistics.map((statistic) => (

            <SummaryStat

              key={statistic.label}

              {...statistic}

            />

          ))}

        </div>


        {/* ================================
            WORKFLOW COMPLETION
        ================================ */}

        <div className="space-y-3">

          <div
            className="flex flex-wrap
                       items-center
                       justify-between gap-2"
          >

            <h3
              className="text-sm
                         font-semibold
                         text-foreground"
            >

              Workflow Completion

            </h3>

            <span
              className="text-sm
                         font-semibold
                         tabular-nums
                         text-primary-600
                         dark:text-primary-400"
            >

              {totalSteps > 0
                ? `${completionPercentage}%`
                : "Not available"}

            </span>

          </div>


          {/* Segmented Completion Bar */}

          <div

            role="img"

            aria-label={
              `${completedSteps} completed, ` +
              `${failedSteps} failed, ` +
              `${pendingSteps} pending ` +
              `out of ${totalSteps} steps`
            }

            className="flex h-2.5 w-full
                       overflow-hidden
                       rounded-full
                       bg-surface-hover"

          >

            <div

              className="h-full bg-green-500"

              style={{
                width: `${completedPercentage}%`,
              }}

            />

            <div

              className="h-full bg-red-500"

              style={{
                width: `${failedPercentage}%`,
              }}

            />

            <div

              className="h-full bg-amber-500"

              style={{
                width: `${pendingPercentage}%`,
              }}

            />

          </div>


          {/* Completion Bar Legend */}

          <div
            className="flex flex-wrap
                       items-center gap-4"
          >

            <div
              className="flex items-center
                         gap-1.5"
            >

              <span
                className="h-2.5 w-2.5
                           rounded-full
                           bg-green-500"
              />

              <span className="text-xs text-muted">
                Completed
              </span>

            </div>


            <div
              className="flex items-center
                         gap-1.5"
            >

              <span
                className="h-2.5 w-2.5
                           rounded-full
                           bg-red-500"
              />

              <span className="text-xs text-muted">
                Failed
              </span>

            </div>


            <div
              className="flex items-center
                         gap-1.5"
            >

              <span
                className="h-2.5 w-2.5
                           rounded-full
                           bg-amber-500"
              />

              <span className="text-xs text-muted">
                Pending
              </span>

            </div>

          </div>


          <p
            className="text-xs
                       leading-relaxed
                       text-muted"
          >

            Completion is calculated from
            successfully completed workflow
            steps, not from estimated
            execution time.

          </p>

        </div>


        {/* ================================
            EXECUTION METADATA
        ================================ */}

        <div
          className="grid grid-cols-1
                     gap-3 sm:grid-cols-2"
        >

          {/* Execution Duration */}

          <div
            className="flex items-center
                       gap-3 rounded-xl
                       border border-border
                       bg-background p-4"
          >

            <div
              className="flex h-11 w-11
                         shrink-0 items-center
                         justify-center
                         rounded-xl
                         bg-blue-500/10
                         text-blue-500"
            >

              <Timer
                size={23}
                aria-hidden="true"
              />

            </div>

            <div className="min-w-0">

              <p className="text-xs text-muted">
                Execution Duration
              </p>

              <p
                className="mt-1 text-sm
                           font-semibold
                           text-foreground
                           tabular-nums"
              >

                {executionDuration}

              </p>

            </div>

          </div>


          {/* Generated File Count */}

          <div
            className="flex items-center
                       gap-3 rounded-xl
                       border border-border
                       bg-background p-4"
          >

            <div
              className="flex h-11 w-11
                         shrink-0 items-center
                         justify-center
                         rounded-xl
                         bg-purple-500/10
                         text-purple-500"
            >

              <Files
                size={23}
                aria-hidden="true"
              />

            </div>

            <div className="min-w-0">

              <p className="text-xs text-muted">
                Generated Files
              </p>

              <p
                className="mt-1 text-sm
                           font-semibold
                           text-foreground"
              >

                {generatedFileCount}

                {" "}

                {generatedFileCount === 1
                  ? "file"
                  : "files"}

              </p>

            </div>

          </div>

        </div>


        {/* ================================
            TASK IDENTIFIER
        ================================ */}

        {result.task_id && (

          <div
            className="rounded-xl
                       border border-border
                       bg-background
                       px-4 py-3"
          >

            <p
              className="text-xs
                         font-medium
                         text-muted"
            >

              Task ID

            </p>

            <p
              className="mt-1 break-all
                         font-mono text-xs
                         text-foreground"
            >

              {result.task_id}

            </p>

          </div>

        )}


      </div>

    </Card>
  );
}