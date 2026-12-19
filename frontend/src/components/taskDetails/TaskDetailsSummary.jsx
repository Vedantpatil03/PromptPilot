
import {
  Layers,
  CheckCircle2,
  XCircle,
  Clock,
  Timer,
  FileOutput,
  ChartNoAxesCombined,
  Info,
  CircleAlert,
} from "lucide-react";


// ========================================
// REUSABLE COMPONENTS
// ========================================

import Card from "../common/Card";


// ========================================
// UTILITIES
// ========================================

import {
  getTaskDetailsStatistics,
} from "../../utils/taskDetailsUtils";

import {
  formatDuration,
  formatNumber,
} from "../../utils/formatters";


// ========================================
// EXECUTION STATISTIC CARD
// ========================================

function ExecutionStatistic({
  label,
  value,
  icon: Icon,
  iconColor,
  iconBackground,
}) {

  return (

    <div
      className="
        min-w-0 space-y-3
        rounded-xl
        border border-border
        bg-background
        p-4
      "
    >

      <div
        className={`
          flex h-10 w-10
          items-center justify-center
          rounded-lg
          ${iconBackground}
          ${iconColor}
        `}
      >

        <Icon size={20} />

      </div>


      <div className="space-y-1">

        <p className="text-sm text-muted">

          {label}

        </p>


        <p
          className={`
            break-words
            text-2xl font-bold
            tabular-nums
            ${iconColor}
          `}
        >

          {formatNumber(value)}

        </p>

      </div>

    </div>

  );

}


// ========================================
// PROGRESS LEGEND ITEM
// ========================================

function ProgressLegend({
  label,
  count,
  color,
}) {

  return (

    <div
      className="
        flex items-center gap-2
        text-xs text-muted
      "
    >

      <span
        aria-hidden="true"
        className={`
          h-2.5 w-2.5
          shrink-0 rounded-full
          ${color}
        `}
      />

      <span>

        {formatNumber(count)} {label}

      </span>

    </div>

  );

}


// ========================================
// HISTORICAL EXECUTION PROGRESS
// ========================================

function ExecutionProgress({
  statistics,
}) {

  const {

    totalSteps,

    completedSteps,

    failedSteps,

    pendingSteps,

    completionPercentage,

  } = statistics;


  // ======================================
  // NO PLANNED EXECUTION STEPS
  // ======================================

  if (totalSteps === 0) {

    return (

      <div
        className="
          flex items-start gap-3
          rounded-xl
          border border-border
          bg-background
          p-4
        "
      >

        <Info
          size={20}
          className="shrink-0 text-muted"
        />

        <div className="space-y-1">

          <h3 className="text-sm font-medium">

            No Execution Steps Recorded

          </h3>

          <p className="text-xs text-muted">

            A completion percentage cannot
            be calculated because this record
            contains no planned execution steps.

          </p>

        </div>

      </div>

    );

  }


  // ======================================
  // PROGRESS SEGMENTS
  // ======================================

  const segments = [

    {
      label: "Completed",
      count: completedSteps,
      color: "bg-green-500",
    },

    {
      label: "Failed",
      count: failedSteps,
      color: "bg-red-500",
    },

    {
      label: "Pending",
      count: pendingSteps,
      color: "bg-amber-500",
    },

  ];


  return (

    <div
      className="
        space-y-4
        rounded-xl
        border border-border
        bg-background
        p-4
        sm:p-5
      "
    >

      {/* PROGRESS HEADING */}

      <div
        className="
          flex flex-wrap
          items-center
          justify-between
          gap-2
        "
      >

        <div className="space-y-1">

          <h3 className="text-sm font-medium">

            Step Completion

          </h3>

          <p className="text-xs text-muted">

            {completedSteps} of {totalSteps}
            {" "}planned steps completed

          </p>

        </div>


        <p
          className="
            text-2xl font-bold
            tabular-nums
            text-primary-600
            dark:text-primary-400
          "
        >

          {completionPercentage === null

            ? "N/A"

            : `${completionPercentage}%`}

        </p>

      </div>


      {/* SEGMENTED PROGRESS BAR */}

      <div
        role="img"
        aria-label={
          `Execution outcomes: ${completedSteps} completed, ` +
          `${failedSteps} failed, ${pendingSteps} pending, ` +
          `out of ${totalSteps} planned steps.`
        }
        className="
          flex h-3 w-full
          overflow-hidden
          rounded-full
          bg-surface-hover
        "
      >

        {segments.map((segment) => (

          segment.count > 0 && (

            <div
              key={segment.label}
              title={
                `${segment.label}: ${segment.count}`
              }
              className={`
                h-full shrink-0
                ${segment.color}
              `}
              style={{
                width:
                  `${(segment.count / totalSteps) * 100}%`,
              }}
            />

          )

        ))}

      </div>


      {/* PROGRESS LEGEND */}

      <div className="flex flex-wrap gap-x-5 gap-y-2">

        {segments.map((segment) => (

          <ProgressLegend
            key={segment.label}
            label={segment.label}
            count={segment.count}
            color={segment.color}
          />

        ))}

      </div>


      {/* HISTORICAL PENDING STEPS NOTICE */}

      {pendingSteps > 0 && (

        <div
          className="
            flex items-start gap-2
            rounded-lg
            bg-amber-500/10
            p-3
          "
        >

          <Info
            size={16}
            className="
              mt-0.5 shrink-0
              text-amber-600
              dark:text-amber-400
            "
          />

          <p className="text-xs text-muted">

            Pending steps represent unfinished
            steps in this historical execution
            record. They do not indicate that
            the task is currently running.

          </p>

        </div>

      )}

    </div>

  );

}


// ========================================
// ADDITIONAL EXECUTION METRIC
// ========================================

function AdditionalMetric({
  label,
  value,
  icon: Icon,
}) {

  return (

    <div
      className="
        flex min-w-0
        items-start gap-3
        rounded-xl
        border border-border
        bg-background
        p-4
      "
    >

      <div
        className="
          flex h-10 w-10 shrink-0
          items-center justify-center
          rounded-lg
          bg-primary-500/10
          text-primary-500
        "
      >

        <Icon size={20} />

      </div>


      <div className="min-w-0 space-y-1">

        <p className="text-xs text-muted">

          {label}

        </p>


        <p
          className="
            break-words
            text-lg font-semibold
            tabular-nums
          "
        >

          {value}

        </p>

      </div>

    </div>

  );

}


// ========================================
// TASK DETAILS SUMMARY COMPONENT
// ========================================

export default function TaskDetailsSummary({
  task = null,
  className = "",
}) {

  // ======================================
  // DERIVE EXECUTION STATISTICS
  // ======================================

  const statistics =
    getTaskDetailsStatistics(task);


  // ======================================
  // HANDLE UNAVAILABLE SUMMARY
  // ======================================

  if (!statistics) {

    return (

      <Card className={className}>

        <div
          role="status"
          className="flex items-start gap-3"
        >

          <CircleAlert
            size={22}
            className="
              shrink-0
              text-amber-500
            "
          />

          <div className="space-y-1">

            <h2 className="font-semibold">

              Execution Summary Unavailable

            </h2>

            <p className="text-sm text-muted">

              Valid execution statistics could
              not be retrieved for this task.

            </p>

          </div>

        </div>

      </Card>

    );

  }


  // ======================================
  // STATISTIC CONFIGURATION
  // ======================================

  const statisticCards = [

    {
      label: "Total Steps",
      value: statistics.totalSteps,
      icon: Layers,
      iconColor:
        "text-primary-600 dark:text-primary-400",
      iconBackground:
        "bg-primary-500/10",
    },

    {
      label: "Completed Steps",
      value: statistics.completedSteps,
      icon: CheckCircle2,
      iconColor:
        "text-green-600 dark:text-green-400",
      iconBackground:
        "bg-green-500/10",
    },

    {
      label: "Failed Steps",
      value: statistics.failedSteps,
      icon: XCircle,
      iconColor:
        "text-red-600 dark:text-red-400",
      iconBackground:
        "bg-red-500/10",
    },

    {
      label: "Pending Steps",
      value: statistics.pendingSteps,
      icon: Clock,
      iconColor:
        "text-amber-600 dark:text-amber-400",
      iconBackground:
        "bg-amber-500/10",
    },

  ];


  // ======================================
  // RENDER EXECUTION SUMMARY
  // ======================================

  return (

    <Card className={className}>

      <section className="min-w-0 space-y-6">

        {/* ================================
            SECTION HEADING
        ================================ */}

        <div className="flex items-center gap-3">

          <div
            className="
              flex h-11 w-11 shrink-0
              items-center justify-center
              rounded-xl
              bg-primary-500/10
              text-primary-500
            "
          >

            <ChartNoAxesCombined size={22} />

          </div>


          <div className="min-w-0">

            <h2 className="text-lg font-semibold">

              Execution Summary

            </h2>

            <p className="text-xs text-muted">

              Recorded workflow execution outcomes

            </p>

          </div>

        </div>


        {/* ================================
            EXECUTION STATISTICS
        ================================ */}

        <div
          className="
            grid grid-cols-1
            gap-3
            sm:grid-cols-2
            xl:grid-cols-4
          "
        >

          {statisticCards.map((statistic) => (

            <ExecutionStatistic
              key={statistic.label}
              {...statistic}
            />

          ))}

        </div>


        {/* ================================
            EXECUTION PROGRESS
        ================================ */}

        <ExecutionProgress
          statistics={statistics}
        />


        {/* ================================
            ADDITIONAL EXECUTION METRICS
        ================================ */}

        <div
          className="
            grid grid-cols-1
            gap-3
            sm:grid-cols-2
          "
        >

          <AdditionalMetric
            label="Execution Duration"
            value={formatDuration(
              statistics.executionTimeSeconds
            )}
            icon={Timer}
          />


          <AdditionalMetric
            label="Generated File Records"
            value={formatNumber(
              statistics.generatedFileCount
            )}
            icon={FileOutput}
          />

        </div>


        {/* ================================
            HISTORICAL RECORD NOTICE
        ================================ */}

        <div
          className="
            flex items-start gap-2
            text-xs text-muted
          "
        >

          <Info
            size={15}
            className="mt-0.5 shrink-0"
          />

          <p>

            These statistics describe the
            recorded outcome of this task,
            rather than live execution progress.

          </p>

        </div>

      </section>

    </Card>

  );

}
