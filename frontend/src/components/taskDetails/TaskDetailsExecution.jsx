
import {
  Workflow,
  Info,
  CircleAlert,
  ListChecks,
  Layers,
  Clock,
} from "lucide-react";


// ========================================
// REUSABLE COMPONENTS
// ========================================

import Card from "../common/Card";

import ExecutionTimeline from "../tasks/ExecutionTimeline";


// ========================================
// UTILITIES
// ========================================

import {
  isValidTaskDetails,
  getTaskDetailsAvailability,
} from "../../utils/taskDetailsUtils";


// ========================================
// EXECUTION INFORMATION UNAVAILABLE
// ========================================

function ExecutionUnavailable({
  task,
}) {

  const summary =
    task.execution_summary;

  return (

    <Card>

      <section className="space-y-5">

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

            <Workflow size={22} />

          </div>

          <div className="min-w-0">

            <h2 className="text-lg font-semibold">

              Agent Execution Timeline

            </h2>

            <p className="text-xs text-muted">

              Historical agent execution information

            </p>

          </div>

        </div>


        {/* UNAVAILABLE DETAILS NOTICE */}

        <div
          className="
            flex flex-col items-center
            gap-4 rounded-xl
            border border-dashed border-border
            bg-background
            px-4 py-8
            text-center
          "
        >

          <div
            className="
              flex h-14 w-14
              items-center justify-center
              rounded-2xl
              bg-primary-500/10
              text-primary-500
            "
          >

            <ListChecks size={28} />

          </div>


          <div className="max-w-lg space-y-2">

            <h3 className="font-semibold">

              Detailed Execution Information Unavailable

            </h3>

            <p className="text-sm leading-relaxed text-muted">

              This historical record contains execution
              summary information only. Individual
              agent assignments, execution steps and
              agent-generated outputs are not available.

            </p>

          </div>

        </div>


        {/* AVAILABLE SUMMARY INFORMATION */}

        <div
          className="
            grid grid-cols-1
            gap-3
            sm:grid-cols-2
          "
        >

          <div
            className="
              flex items-center gap-3
              rounded-xl
              border border-border
              bg-background p-4
            "
          >

            <Layers
              size={22}
              className="shrink-0 text-primary-500"
            />

            <div>

              <p className="text-xs text-muted">

                Recorded Total Steps

              </p>

              <p className="text-lg font-semibold">

                {summary.total_steps}

              </p>

            </div>

          </div>


          <div
            className="
              flex items-center gap-3
              rounded-xl
              border border-border
              bg-background p-4
            "
          >

            <Clock
              size={22}
              className="
                shrink-0
                text-amber-500
              "
            />

            <div>

              <p className="text-xs text-muted">

                Recorded Pending Steps

              </p>

              <p className="text-lg font-semibold">

                {summary.pending_steps}

              </p>

            </div>

          </div>

        </div>


        {/* INFORMATION NOTICE */}

        <div
          className="
            flex items-start gap-2
            rounded-lg
            bg-primary-500/5
            p-3
          "
        >

          <Info
            size={17}
            className="
              mt-0.5 shrink-0
              text-primary-500
            "
          />

          <p className="text-xs leading-relaxed text-muted">

            A detailed timeline can be displayed when
            a complete execution record is supplied.
            Missing agent information is not reconstructed
            from summary statistics.

          </p>

        </div>

      </section>

    </Card>

  );

}


// ========================================
// NO EXECUTION PLAN RECORDED
// ========================================

function EmptyExecutionPlan() {

  return (

    <Card>

      <section className="space-y-4">

        <div className="flex items-center gap-3">

          <Workflow
            size={23}
            className="text-primary-500"
          />

          <h2 className="text-lg font-semibold">

            Agent Execution Timeline

          </h2>

        </div>


        <div
          className="
            flex items-start gap-3
            rounded-xl
            border border-border
            bg-background p-4
          "
        >

          <Info
            size={20}
            className="shrink-0 text-muted"
          />

          <div className="space-y-1">

            <h3 className="text-sm font-medium">

              No Execution Plan Recorded

            </h3>

            <p className="text-sm text-muted">

              The complete historical record contains
              no planned agent execution steps.

            </p>

          </div>

        </div>

      </section>

    </Card>

  );

}


// ========================================
// TASK DETAILS EXECUTION COMPONENT
// ========================================

export default function TaskDetailsExecution({
  task = null,
  className = "",
}) {

  // ======================================
  // VALIDATE HISTORICAL TASK
  // ======================================

  if (!isValidTaskDetails(task)) {

    return (

      <Card className={className}>

        <div
          role="status"
          className="flex items-start gap-3"
        >

          <CircleAlert
            size={22}
            className="shrink-0 text-amber-500"
          />

          <div className="space-y-1">

            <h2 className="font-semibold">

              Execution Information Unavailable

            </h2>

            <p className="text-sm text-muted">

              Valid historical execution information
              could not be retrieved.

            </p>

          </div>

        </div>

      </Card>

    );

  }


  // ======================================
  // CHECK DETAILS AVAILABILITY
  // ======================================

  const availability =
    getTaskDetailsAvailability(task);


  // ======================================
  // SUMMARY-ONLY RECORD
  // ======================================

  if (!availability.hasFullDetails) {

    return (

      <div className={`min-w-0 ${className}`}>

        <ExecutionUnavailable task={task} />

      </div>

    );

  }


  // ======================================
  // EMPTY EXECUTION PLAN
  // ======================================

  if (!availability.hasExecutionPlan) {

    return (

      <div className={`min-w-0 ${className}`}>

        <EmptyExecutionPlan />

      </div>

    );

  }


  // ======================================
  // FULL EXECUTION TIMELINE
  // ======================================

  return (

    <section
      className={`min-w-0 space-y-4 ${className}`}
      aria-label="Historical agent execution"
    >

      {/* HISTORICAL EXECUTION NOTICE */}

      <div
        className="
          flex items-start gap-3
          rounded-xl
          border border-border
          bg-surface
          p-4
        "
      >

        <Info
          size={20}
          className="
            mt-0.5 shrink-0
            text-primary-500
          "
        />

        <div className="space-y-1">

          <h3 className="text-sm font-medium">

            Recorded Agent Execution

          </h3>

          <p className="text-xs leading-relaxed text-muted">

            The timeline below represents previously
            recorded execution outcomes. Pending
            steps are unfinished historical steps,
            not currently running agents.

          </p>

        </div>

      </div>


      {/* REUSE EXISTING EXECUTION TIMELINE */}

      <ExecutionTimeline
        result={task}
        showPlanningPhase={true}
      />

    </section>

  );

}
