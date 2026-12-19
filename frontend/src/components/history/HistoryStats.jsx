
import {
  Layers,
  CheckCircle2,
  Clock,
  XCircle,
  FileOutput,
  Info,
  CircleAlert,
  RefreshCw,
} from "lucide-react";

import Card from "../common/Card";
import Button from "../common/Button";


// ========================================
// FORMAT STATISTIC VALUE
// ========================================

function formatStatistic(value) {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0
  ) {
    return "—";
  }

  return value.toLocaleString("en-IN");
}


// ========================================
// INDIVIDUAL STATISTICS CARD
// ========================================

function StatisticCard({
  title,
  value,
  description,
  icon: Icon,
  iconColor,
  iconBackground,
  loading = false,
}) {
  return (
    <Card className="h-full min-w-0">

      <div className="flex flex-col gap-4">

        {/* Statistic icon */}

        <div
          className={`
            flex h-11 w-11 shrink-0
            items-center justify-center
            rounded-xl
            ${iconBackground}
          `}
        >
          <Icon
            size={22}
            className={iconColor}
            aria-hidden="true"
          />
        </div>


        {/* Statistic information */}

        <div className="min-w-0 space-y-2">

          <p className="text-sm font-medium text-muted">
            {title}
          </p>

          {loading ? (

            <div
              className="
                h-9 w-20 rounded-lg
                bg-surface-hover
                motion-safe:animate-pulse
              "
              aria-hidden="true"
            />

          ) : (

            <p
              className="
                break-words text-3xl
                font-bold tabular-nums
                text-foreground
              "
            >
              {formatStatistic(value)}
            </p>

          )}

          {loading ? (

            <div
              className="
                h-4 w-full max-w-36
                rounded bg-surface-hover
                motion-safe:animate-pulse
              "
              aria-hidden="true"
            />

          ) : (

            <p className="text-xs leading-relaxed text-muted">
              {description}
            </p>

          )}

        </div>

      </div>

    </Card>
  );
}


// ========================================
// STATISTICS ERROR STATE
// ========================================

function StatisticsError({
  error,
  onRetry,
}) {
  return (
    <Card>

      <div
        role="alert"
        className="
          flex flex-col gap-4
          sm:flex-row sm:items-center
          sm:justify-between
        "
      >

        <div className="flex min-w-0 items-start gap-3">

          <div
            className="
              flex h-10 w-10 shrink-0
              items-center justify-center
              rounded-xl bg-red-500/10
              text-red-500
            "
          >
            <CircleAlert size={20} />
          </div>

          <div className="min-w-0 space-y-1">

            <h3 className="font-semibold text-foreground">
              Unable to Load History Statistics
            </h3>

            <p className="break-words text-sm text-muted">
              {error}
            </p>

            <p className="text-xs text-muted">
              Task records may still be available below.
            </p>

          </div>

        </div>

        {typeof onRetry === "function" && (

          <Button
            variant="secondary"
            size="sm"
            icon={RefreshCw}
            onClick={onRetry}
            className="shrink-0"
          >
            Retry
          </Button>

        )}

      </div>

    </Card>
  );
}


// ========================================
// STATISTICS UNAVAILABLE STATE
// ========================================

function StatisticsUnavailable() {
  return (
    <Card>

      <div className="flex items-start gap-3">

        <Info
          size={20}
          className="mt-0.5 shrink-0 text-muted"
        />

        <div className="min-w-0 space-y-1">

          <h3 className="font-semibold text-foreground">
            History Statistics Unavailable
          </h3>

          <p className="text-sm leading-relaxed text-muted">
            Overall task statistics are not currently
            available. This does not mean that there
            are no task records.
          </p>

        </div>

      </div>

    </Card>
  );
}


// ========================================
// MAIN HISTORY STATISTICS COMPONENT
// ========================================

export default function HistoryStats({
  statistics = null,
  loading = false,
  error = null,
  onRetry,
  demoMode = true,
  className = "",
}) {

  // Show statistics errors independently
  // from task history errors.

  if (!loading && error) {
    return (
      <StatisticsError
        error={error}
        onRetry={onRetry}
      />
    );
  }


  // Do not display misleading zero values
  // when statistics have not been retrieved.

  if (!loading && !statistics) {
    return <StatisticsUnavailable />;
  }


  // ======================================
  // PREPARE STATISTICS
  // ======================================

  const totalTasks =
    statistics?.totalTasks;

  const completedTasks =
    statistics?.completedTasks;

  const partialTasks =
    statistics?.partialTasks;

  const failedTasks =
    statistics?.failedTasks;

  const partiallyCompletedTasks =
    statistics?.partiallyCompletedTasks;

  const partiallyFailedTasks =
    statistics?.partiallyFailedTasks;

  const unknownTasks =
    statistics?.unknownTasks;

  const generatedFiles =
    statistics?.generatedFiles;

  const successRate =
    statistics?.successRate;


  const hasValidSuccessRate =
    typeof successRate === "number" &&
    Number.isFinite(successRate) &&
    successRate >= 0 &&
    successRate <= 100;


  const statisticsCards = [
    {
      id: "total",

      title: "Total Tasks",

      value: totalTasks,

      description: "All task history records",

      icon: Layers,

      iconColor:
        "text-indigo-600 dark:text-indigo-400",

      iconBackground:
        "bg-indigo-500/10",
    },

    {
      id: "completed",

      title: "Completed",

      value: completedTasks,

      description: hasValidSuccessRate
        ? `${successRate}% fully completed`
        : "Fully completed workflows",

      icon: CheckCircle2,

      iconColor:
        "text-green-600 dark:text-green-400",

      iconBackground:
        "bg-green-500/10",
    },

    {
      id: "partial",

      title: "Partial Outcomes",

      value: partialTasks,

      description:
        `${formatStatistic(
          partiallyCompletedTasks
        )} incomplete · ${formatStatistic(
          partiallyFailedTasks
        )} partially failed`,

      icon: Clock,

      iconColor:
        "text-amber-600 dark:text-amber-400",

      iconBackground:
        "bg-amber-500/10",
    },

    {
      id: "failed",

      title: "Failed",

      value: failedTasks,

      description: "Failed workflows",

      icon: XCircle,

      iconColor:
        "text-red-600 dark:text-red-400",

      iconBackground:
        "bg-red-500/10",
    },
  ];


  // ======================================
  // RENDER COMPONENT
  // ======================================

  return (
    <section
      aria-label="Overall task history statistics"
      aria-busy={loading}
      className={`min-w-0 space-y-3 ${className}`}
    >

      {loading && (

        <span
          role="status"
          className="sr-only"
        >
          Loading history statistics.
        </span>

      )}


      {/* Main statistics cards */}

      <div
        className="
          grid grid-cols-1 gap-4
          sm:grid-cols-2
          xl:grid-cols-4
        "
      >

        {statisticsCards.map((item) => (

          <StatisticCard
            key={item.id}
            title={item.title}
            value={item.value}
            description={item.description}
            icon={item.icon}
            iconColor={item.iconColor}
            iconBackground={item.iconBackground}
            loading={loading}
          />

        ))}

      </div>


      {/* Additional statistics information */}

      {!loading && statistics && (

        <div
          className="
            flex flex-col gap-3
            rounded-xl border border-border
            bg-surface px-4 py-3
            sm:flex-row sm:flex-wrap
            sm:items-center
            sm:justify-between
          "
        >

          <div className="flex min-w-0 items-center gap-2">

            <FileOutput
              size={17}
              className="shrink-0 text-primary-500"
              aria-hidden="true"
            />

            <span className="text-sm text-muted">

              Generated file records:

              <span className="ml-1 font-semibold text-foreground">
                {formatStatistic(generatedFiles)}
              </span>

            </span>

          </div>

          <div className="flex items-start gap-2">

            <Info
              size={15}
              className="mt-0.5 shrink-0 text-muted"
              aria-hidden="true"
            />

            <p className="text-xs leading-relaxed text-muted">

              {demoMode
                ? "Statistics cover all demonstration records."
                : "Statistics cover the overall history dataset."}

              {" "}Search and filters affect the task list only.

            </p>

          </div>

        </div>

      )}


      {/* Unknown execution outcomes */}

      {!loading && unknownTasks > 0 && (

        <div
          className="
            flex items-start gap-2
            rounded-xl border
            border-amber-500/20
            bg-amber-500/10 p-3
            text-amber-700
            dark:text-amber-300
          "
        >

          <CircleAlert
            size={17}
            className="mt-0.5 shrink-0"
          />

          <p className="text-xs leading-relaxed">

            {formatStatistic(unknownTasks)} task
            record(s) have an unknown execution status.

          </p>

        </div>

      )}

    </section>
  );
}
