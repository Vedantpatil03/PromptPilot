
import { useMemo } from "react";

import {
  Workflow,
  Layers,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  CircleHelp,
  CircleAlert,
  Info,
  ListChecks,
} from "lucide-react";


// ========================================
// COMMON COMPONENTS
// ========================================

import Card from "../common/Card";
import StatusBadge from "../common/StatusBadge";
import EmptyState from "../common/EmptyState";


// ========================================
// TASK COMPONENTS
// ========================================

import TaskCard from "./TaskCard";


// ========================================
// VISUALIZATION UTILITIES
// ========================================

import {
  getAgentConfig,
  normalizeAgentId,
} from "../../utils/agentConfig";

import {
  buildExecutionTimeline,
  getTimelineStatistics,
} from "../../utils/executionUtils";


// ========================================
// TIMELINE STATUS CONFIGURATION
// ========================================

const TIMELINE_STATUS_CONFIG = {

  completed: {
    icon: CheckCircle2,
    color: "text-green-500",
    background: "bg-green-500/10",
    border: "border-green-500/30",
  },

  failed: {
    icon: XCircle,
    color: "text-red-500",
    background: "bg-red-500/10",
    border: "border-red-500/30",
  },

  pending: {
    icon: Clock,
    color: "text-amber-500",
    background: "bg-amber-500/10",
    border: "border-amber-500/30",
  },

  unknown: {
    icon: CircleHelp,
    color: "text-muted",
    background: "bg-surface-hover",
    border: "border-border",
  },

};


// ========================================
// TIMELINE STATISTIC CARD
// ========================================

function TimelineStat({
  label,
  value,
  icon: Icon,
  color = "text-primary-500",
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
        className={`mt-2 text-xl
                    font-bold tabular-nums
                    ${color}`}
      >
        {value}
      </p>

    </div>

  );

}


// ========================================
// AGENT CHIP COMPONENT
// ========================================

function AgentChip({ agent }) {

  const config = getAgentConfig(agent);

  const AgentIcon = config.icon;

  return (

    <span
      className={`inline-flex max-w-full
                  items-center gap-1.5
                  rounded-lg border
                  px-2.5 py-1.5
                  ${config.background}
                  ${config.border}
                  ${config.color}`}
    >

      <AgentIcon
        size={14}
        className="shrink-0"
        aria-hidden="true"
      />

      <span
        className="break-words text-xs
                   font-medium"
      >
        {config.shortName}
      </span>

    </span>

  );

}


// ========================================
// PLANNING PHASE COMPONENT
// ========================================

function PlanningPhase({
  timeline,
  agents,
}) {

  const config = getAgentConfig("planning");

  const PlanningIcon = config.icon;

  return (

    <div
      className={`min-w-0 space-y-4
                  rounded-xl border
                  bg-surface p-4 sm:p-5
                  ${config.border}`}
    >

      {/* Planning Agent Header */}

      <div
        className="flex flex-wrap
                   items-start
                   justify-between gap-3"
      >

        <div
          className="flex min-w-0
                     flex-1 items-center gap-3"
        >

          <div
            className={`flex h-12 w-12
                        shrink-0 items-center
                        justify-center
                        rounded-xl border
                        ${config.background}
                        ${config.border}
                        ${config.color}`}
          >

            <PlanningIcon
              size={25}
              aria-hidden="true"
            />

          </div>

          <div className="min-w-0">

            <p
              className="text-xs
                         font-medium
                         text-muted"
            >
              Planning Phase
            </p>

            <h3
              className="mt-0.5 text-base
                         font-semibold
                         text-foreground"
            >
              Planning Agent
            </h3>

          </div>

        </div>

        <span
          className="inline-flex items-center
                     gap-1.5 rounded-lg
                     border border-purple-500/20
                     bg-purple-500/10
                     px-2.5 py-1.5
                     text-xs font-medium
                     text-purple-600
                     dark:text-purple-400"
        >

          <ListChecks
            size={14}
            aria-hidden="true"
          />

          Plan Available

        </span>

      </div>


      {/* Planning Description */}

      <p
        className="text-sm leading-relaxed
                   text-muted"
      >

        The returned execution plan contains{" "}

        <span
          className="font-semibold
                     text-foreground"
        >

          {timeline.length} planned{" "}

          {timeline.length === 1
            ? "operation"
            : "operations"}

        </span>

        {" "}to address the task instructions.

      </p>


      {/* Selected Agents */}

      <div
        className="min-w-0 space-y-2
                   rounded-lg border
                   border-border
                   bg-background/50 p-3"
      >

        <p
          className="text-xs font-semibold
                     text-muted"
        >
          Agents Included in the Plan
        </p>

        <div className="flex flex-wrap gap-2">

          {agents.map((agent) => (

            <AgentChip
              key={agent}
              agent={agent}
            />

          ))}

        </div>

      </div>


      {/* Planning Information */}

      <div className="flex items-start gap-2">

        <Info
          size={15}
          className="mt-0.5 shrink-0
                     text-purple-500"
          aria-hidden="true"
        />

        <p
          className="text-xs leading-relaxed
                     text-muted"
        >

          The planning phase is displayed
          separately and is not included
          in the numbered execution-step
          completion count.

        </p>

      </div>

    </div>

  );

}


// ========================================
// TIMELINE NODE
// ========================================

function TimelineNode({
  children,
  marker,
  markerClassName = "",
  isLast = false,
}) {

  return (

    <li
      className="relative grid min-w-0
                 grid-cols-[32px_minmax(0,1fr)]
                 gap-2 sm:grid-cols-[42px_minmax(0,1fr)]
                 sm:gap-4"
    >

      {/* Vertical Timeline Connector */}

      {!isLast && (

        <div
          aria-hidden="true"
          className="absolute bottom-[-24px]
                     left-[15px] top-8
                     w-0.5 bg-border
                     sm:left-5 sm:top-10"
        />

      )}


      {/* Timeline Marker */}

      <div
        aria-hidden="true"
        className={`relative z-10
                    flex h-8 w-8
                    shrink-0 items-center
                    justify-center
                    rounded-full border
                    sm:h-10 sm:w-10
                    ${markerClassName}`}
      >

        {marker}

      </div>


      {/* Timeline Content */}

      <div className="min-w-0">

        {children}

      </div>

    </li>

  );

}


// ========================================
// EXECUTION STEP MARKER
// ========================================

function ExecutionStepMarker({ step }) {

  const statusConfig =
    TIMELINE_STATUS_CONFIG[step.status] ||
    TIMELINE_STATUS_CONFIG.unknown;

  const StatusIcon = statusConfig.icon;

  return (

    <StatusIcon
      size={18}
      className={statusConfig.color}
      aria-hidden="true"
    />

  );

}


// ========================================
// TIMELINE DATA VALIDATION
// ========================================

function getTimelineWarnings(
  plan,
  results,
  timeline,
  summary
) {

  const warnings = [];


  // Detect invalid or unplanned results.

  const unexpectedResults = results.filter(
    (result) => (

      !result ||

      !Number.isInteger(result.step_number) ||

      result.step_number < 1 ||

      result.step_number > plan.length

    )
  ).length;


  if (unexpectedResults > 0) {

    warnings.push(
      `${unexpectedResults} execution result ` +
      `${unexpectedResults === 1
        ? "entry does"
        : "entries do"} not match a valid planned step.`
    );

  }


  // Detect ambiguous or invalid steps.

  const unknownSteps = timeline.filter(
    (step) => step.status === "unknown"
  ).length;


  if (unknownSteps > 0) {

    warnings.push(
      `${unknownSteps} planned ` +
      `${unknownSteps === 1
        ? "step could"
        : "steps could"} not be fully verified. ` +
      "Review the individual execution details."
    );

  }


  // Compare timeline statistics with
  // the backend-provided summary.

  if (
    summary &&
    typeof summary === "object"
  ) {

    const statistics =
      getTimelineStatistics(timeline);

    const comparisons = [

      [
        summary.total_steps,
        statistics.total,
      ],

      [
        summary.completed_steps,
        statistics.completed,
      ],

      [
        summary.failed_steps,
        statistics.failed,
      ],

      [
        summary.pending_steps,
        statistics.pending,
      ],

    ];


    const summaryMismatch =
      comparisons.some(
        ([reported, calculated]) => (

          !Number.isInteger(reported) ||

          reported !== calculated

        )
      );


    if (summaryMismatch) {

      warnings.push(
        "The returned execution summary differs " +
        "from the normalized timeline. " +
        "The original workflow summary has not been modified."
      );

    }

  }

  return warnings;

}


// ========================================
// TIMELINE WARNING COMPONENT
// ========================================

function TimelineWarnings({
  warnings = [],
}) {

  if (warnings.length === 0) {
    return null;
  }

  return (

    <div
      className="flex min-w-0
                 items-start gap-3
                 rounded-xl border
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
                     text-amber-600
                     dark:text-amber-400"
        >
          Execution Data Notice
        </p>

        <ul
          className="mt-2 list-disc
                     space-y-1 pl-4"
        >

          {warnings.map((warning, index) => (

            <li
              key={index}
              className="break-words
                         text-xs leading-relaxed
                         text-muted"
            >
              {warning}
            </li>

          ))}

        </ul>

      </div>

    </div>

  );

}


// ========================================
// WORKFLOW OUTCOME COMPONENT
// ========================================

function WorkflowOutcome({
  status,
  statistics,
}) {

  let Icon = Info;

  let color = "text-muted";

  let message =
    "Review the returned workflow status " +
    "and individual execution results.";


  if (status === "completed") {

    if (
      statistics.total > 0 &&
      statistics.completed === statistics.total
    ) {

      Icon = CheckCircle2;

      color = "text-green-500";

      message =
        "All planned execution steps completed successfully.";

    } else {

      Icon = CircleAlert;

      color = "text-amber-500";

      message =
        "The workflow reports completion, but " +
        "the timeline does not confirm every planned step.";

    }

  } else if (status === "partially_completed") {

    Icon = Clock;

    color = "text-amber-500";

    message =
      "The workflow returned incomplete operations. " +
      "Pending steps are not necessarily still running.";

  } else if (status === "partially_failed") {

    Icon = CircleAlert;

    color = "text-amber-500";

    message =
      "The workflow reports partial failure. " +
      "Review individual results and execution errors.";

  } else if (status === "failed") {

    Icon = XCircle;

    color = "text-red-500";

    message =
      "The workflow reports failure. " +
      "Review the available execution details.";

  }


  return (

    <div
      className="flex min-w-0 flex-wrap
                 items-start gap-3
                 rounded-xl border
                 border-border
                 bg-background/50 p-4"
    >

      <Icon
        size={20}
        className={`mt-0.5 shrink-0 ${color}`}
        aria-hidden="true"
      />

      <div className="min-w-0 flex-1">

        <p
          className="text-sm font-semibold
                     text-foreground"
        >
          Workflow Outcome
        </p>

        <p
          className="mt-1 break-words
                     text-xs leading-relaxed
                     text-muted"
        >
          {message}
        </p>

      </div>

      <StatusBadge status={status} />

    </div>

  );

}


// ========================================
// MAIN EXECUTION TIMELINE COMPONENT
// ========================================

export default function ExecutionTimeline({

  result = null,

  showPlanningPhase = true,

  className = "",

}) {


  // ========================================
  // NORMALIZE EXECUTION DATA
  // ========================================

  const {

    timeline,

    statistics,

    uniqueAgents,

    warnings,

  } = useMemo(() => {


    const plan =
      Array.isArray(result?.execution_plan)

        ? result.execution_plan

        : [];


    const results =
      Array.isArray(result?.execution_results)

        ? result.execution_results

        : [];


    const normalizedTimeline =
      buildExecutionTimeline(
        plan,
        results
      );


    const timelineStatistics =
      getTimelineStatistics(
        normalizedTimeline
      );


    const agents = [

      ...new Set(

        normalizedTimeline.map(
          (step) =>
            normalizeAgentId(step.agent)
        )

      ),

    ];


    const timelineWarnings =
      getTimelineWarnings(

        plan,

        results,

        normalizedTimeline,

        result?.execution_summary,

      );


    return {

      timeline: normalizedTimeline,

      statistics: timelineStatistics,

      uniqueAgents: agents,

      warnings: timelineWarnings,

    };

  }, [result]);


  // ========================================
  // HANDLE MISSING RESPONSE
  // ========================================

  if (!result) {
    return null;
  }


  const workflowStatus =
    typeof result.status === "string"

      ? result.status.trim().toLowerCase()

      : "unknown";


  const planningConfig =
    getAgentConfig("planning");

  const PlanningIcon =
    planningConfig.icon;


  // ========================================
  // EXECUTION TIMELINE INTERFACE
  // ========================================

  return (

    <Card

      title="Agent Execution Timeline"

      description="Explore the returned execution plan and individual AI agent results."

      icon={Workflow}

      action={
        <StatusBadge
          status={workflowStatus}
        />
      }

      className={`min-w-0 ${className}`}

    >

      <div className="min-w-0 space-y-6">


        {/* ================================
            DATA CONSISTENCY WARNINGS
        ================================ */}

        <TimelineWarnings
          warnings={warnings}
        />


        {timeline.length === 0 ? (

          <EmptyState

            icon={Workflow}

            title="No execution plan available"

            description="The workflow response did not contain planned execution steps."

          />

        ) : (

          <>


            {/* ============================
                TIMELINE STATISTICS
            ============================ */}

            <div
              className="grid grid-cols-1
                         gap-3 sm:grid-cols-3"
            >

              <TimelineStat

                label="Planned Steps"

                value={statistics.total}

                icon={Layers}

              />


              <TimelineStat

                label="Execution Agents"

                value={uniqueAgents.length}

                icon={Users}

                color="text-purple-500"

              />


              <TimelineStat

                label="Completed Steps"

                value={statistics.completed}

                icon={CheckCircle2}

                color="text-green-500"

              />

            </div>


            {/* ============================
                TIMELINE STATUS LEGEND
            ============================ */}

            <div
              className="flex flex-wrap
                         items-center gap-x-4
                         gap-y-2"
            >

              {Object.entries(
                TIMELINE_STATUS_CONFIG
              ).map(([status, config]) => {

                const StatusIcon =
                  config.icon;

                return (

                  <div
                    key={status}
                    className="flex
                               items-center gap-1.5"
                  >

                    <StatusIcon
                      size={15}
                      className={config.color}
                      aria-hidden="true"
                    />

                    <span
                      className="text-xs
                                 capitalize
                                 text-muted"
                    >
                      {status}
                    </span>

                  </div>

                );

              })}

            </div>


            {/* ============================
                SEQUENTIAL AGENT TIMELINE
            ============================ */}

            <ol
              aria-label="Agent execution sequence"
              className="min-w-0 space-y-6"
            >


              {/* Planning Phase */}

              {showPlanningPhase && (

                <TimelineNode

                  marker={

                    <PlanningIcon
                      size={19}
                      aria-hidden="true"
                    />

                  }

                  markerClassName={`
                    ${planningConfig.background}
                    ${planningConfig.border}
                    ${planningConfig.color}
                  `}

                >

                  <PlanningPhase

                    timeline={timeline}

                    agents={uniqueAgents}

                  />

                </TimelineNode>

              )}


              {/* Individual Agent Steps */}

              {timeline.map((step, index) => {

                const statusConfig =
                  TIMELINE_STATUS_CONFIG[
                    step.status
                  ] ||
                  TIMELINE_STATUS_CONFIG.unknown;


                return (

                  <TimelineNode

                    key={`${result.task_id || "workflow"}-${step.stepNumber}`}

                    isLast={
                      index === timeline.length - 1
                    }

                    marker={

                      <ExecutionStepMarker
                        step={step}
                      />

                    }

                    markerClassName={`
                      ${statusConfig.background}
                      ${statusConfig.border}
                    `}

                  >

                    <TaskCard

                      step={step}

                      defaultExpanded={
                        step.status === "failed" ||
                        step.status === "unknown"
                      }

                    />

                  </TimelineNode>

                );

              })}

            </ol>

          </>

        )}


        {/* ================================
            FINAL WORKFLOW OUTCOME
        ================================ */}

        <WorkflowOutcome

          status={workflowStatus}

          statistics={statistics}

        />


        {/* ================================
            TIMELINE INFORMATION
        ================================ */}

        <div
          className="flex items-start
                     gap-2 border-t
                     border-border pt-4"
        >

          <Info
            size={15}
            className="mt-0.5 shrink-0
                       text-primary-500"
            aria-hidden="true"
          />

          <p
            className="text-xs leading-relaxed
                       text-muted"
          >

            This timeline represents the returned
            execution plan and workflow results.
            It does not represent live agent
            activity or estimated completion time.

          </p>

        </div>

      </div>

    </Card>

  );

}
