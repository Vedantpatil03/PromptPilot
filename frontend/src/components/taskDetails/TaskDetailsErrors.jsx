
import {
  CircleAlert,
  AlertTriangle,
  Info,
} from "lucide-react";


// ========================================
// REUSABLE COMPONENTS
// ========================================

import Card from "../common/Card";


// ========================================
// UTILITIES
// ========================================

import {
  isValidTaskDetails,
  getTaskDetailsAvailability,
} from "../../utils/taskDetailsUtils";


// ========================================
// HISTORICAL ERROR INFORMATION
// ========================================

export default function TaskDetailsErrors({
  task = null,
  className = "",
}) {

  // ======================================
  // VALIDATE TASK INFORMATION
  // ======================================

  if (!isValidTaskDetails(task)) {

    return (

      <Card className={className}>

        <div
          role="status"
          className="
            flex items-start gap-3
            text-sm text-muted
          "
        >

          <CircleAlert
            size={20}
            className="shrink-0 text-amber-500"
          />

          Historical error information
          could not be retrieved.

        </div>

      </Card>

    );

  }


  // ======================================
  // CHECK DETAILS AVAILABILITY
  // ======================================

  const availability =
    getTaskDetailsAvailability(task);


  // Complete execution records already
  // display recorded errors in ResultViewer.

  if (availability.hasFullDetails) {

    return null;

  }


  // ======================================
  // RECORDED EXECUTION SUMMARY
  // ======================================

  const summary =
    task.execution_summary;


  const failedSteps =
    summary.failed_steps;


  const pendingSteps =
    summary.pending_steps;


  const hasFailedSteps =
    failedSteps > 0;


  const hasPendingSteps =
    pendingSteps > 0;


  const hasFailureStatus =

    task.status === "failed" ||

    task.status === "partially_failed";


  const hasFailureOutcome =

    hasFailedSteps ||

    hasFailureStatus;


  const OutcomeIcon = hasFailureOutcome

    ? AlertTriangle

    : Info;


  return (

    <Card className={className}>

      <section className="min-w-0 space-y-5">

        {/* SECTION HEADING */}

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

            <CircleAlert size={22} />

          </div>


          <div className="min-w-0">

            <h2 className="text-lg font-semibold">

              Historical Error Information

            </h2>

            <p className="text-xs text-muted">

              Recorded execution issues and
              information availability

            </p>

          </div>

        </div>


        {/* RECORDED OUTCOME */}

        <div
          className={`
            flex items-start gap-3
            rounded-xl border p-4

            ${hasFailureOutcome

              ? "border-red-500/20 bg-red-500/5"

              : "border-border bg-background"}

          `}
        >

          <OutcomeIcon
            size={22}
            className={`
              mt-0.5 shrink-0

              ${hasFailureOutcome

                ? "text-red-500"

                : "text-primary-500"}

            `}
          />


          <div className="min-w-0 space-y-2">

            <h3 className="text-sm font-semibold">

              {hasFailureOutcome

                ? "Execution Failure Recorded"

                : "Detailed Error Information Unavailable"}

            </h3>


            <p className="text-sm leading-relaxed text-muted">

              {hasFailedSteps

                ? `${failedSteps} execution ${failedSteps === 1 ? "step was" : "steps were"} recorded as failed. Individual error messages are unavailable in this summary-only record.`

                : hasFailureStatus

                  ? "The historical task has a failure status, but detailed failure information is unavailable."

                  : "This summary-only historical record does not contain individual execution error messages."}

            </p>

          </div>

        </div>


        {/* RECORDED FAILURE STATISTICS */}

        <div
          className="
            grid grid-cols-1
            gap-3
            sm:grid-cols-2
          "
        >

          <div
            className="
              rounded-xl
              border border-border
              bg-background p-4
            "
          >

            <p className="text-xs text-muted">

              Recorded Failed Steps

            </p>

            <p
              className={`
                mt-2 text-2xl font-semibold

                ${hasFailedSteps

                  ? "text-red-500"

                  : "text-foreground"}

              `}
            >

              {failedSteps}

            </p>

          </div>


          <div
            className="
              rounded-xl
              border border-border
              bg-background p-4
            "
          >

            <p className="text-xs text-muted">

              Recorded Pending Steps

            </p>

            <p
              className={`
                mt-2 text-2xl font-semibold

                ${hasPendingSteps

                  ? "text-amber-500"

                  : "text-foreground"}

              `}
            >

              {pendingSteps}

            </p>

          </div>

        </div>


        {/* PENDING STEP INFORMATION */}

        {hasPendingSteps && (

          <div
            className="
              flex items-start gap-2
              rounded-lg
              bg-amber-500/10 p-3
            "
          >

            <Info
              size={17}
              className="mt-0.5 shrink-0 text-amber-500"
            />

            <p className="text-xs leading-relaxed text-muted">

              Pending steps represent unfinished
              historical execution steps. They
              do not indicate a currently running
              task or necessarily a failed step.

            </p>

          </div>

        )}


        {/* INFORMATION AVAILABILITY */}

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

            Missing error messages do not establish
            that the original execution encountered
            no errors. Detailed error information
            requires a complete execution record.

          </p>

        </div>

      </section>

    </Card>

  );

}
