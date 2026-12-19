
import {
  useState,
  useEffect,
  useRef,
  useId,
} from "react";

import {
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  Layers,
  CircleAlert,
  Info,
  Clock,
  Code2,
  ListChecks,
} from "lucide-react";

import toast from "react-hot-toast";


// ========================================
// COMMON COMPONENTS
// ========================================

import Button from "../common/Button";

import StatusBadge from "../common/StatusBadge";


// ========================================
// VISUALIZATION UTILITIES
// ========================================

import {
  getAgentConfig,
} from "../../utils/agentConfig";

import {
  normalizeExecutionStatus,
  getExecutionOutputEntries,
  formatExecutionOutputValue,
} from "../../utils/executionUtils";


// ========================================
// EXECUTION STATUS CONFIGURATION
// ========================================

const STATUS_STYLES = {

  completed: {
    border: "border-green-500/20",
    indicator: "bg-green-500",
  },

  failed: {
    border: "border-red-500/20",
    indicator: "bg-red-500",
  },

  pending: {
    border: "border-amber-500/20",
    indicator: "bg-amber-500",
  },

  unknown: {
    border: "border-border",
    indicator: "bg-slate-500",
  },

};


// ========================================
// OUTPUT VALUE COMPONENT
// ========================================

function OutputValue({ value }) {

  const formattedValue =
    formatExecutionOutputValue(value);

  const isStructured =
    value !== null &&
    typeof value === "object";

  const isLongText =
    typeof value === "string" &&
    (
      value.length > 180 ||
      value.includes("\n")
    );


  // Display arrays and objects
  // using a scrollable JSON block.

  if (isStructured) {

    return (

      <div
        className="min-w-0 overflow-hidden
                   rounded-lg border border-border
                   bg-background"
      >

        <div
          className="flex items-center gap-2
                     border-b border-border
                     px-3 py-2"
        >

          <Code2
            size={14}
            className="text-muted"
          />

          <span
            className="text-xs font-medium
                       text-muted"
          >

            {Array.isArray(value)
              ? `Array (${value.length} items)`
              : "Structured data"}

          </span>

        </div>


        <pre
          tabIndex={0}
          aria-label="Structured execution output"
          className="max-h-64 overflow-auto
                     p-3 font-mono text-xs
                     leading-relaxed text-foreground"
        >

          {formattedValue}

        </pre>

      </div>

    );

  }


  // Display long text in a readable
  // and vertically scrollable container.

  if (isLongText) {

    return (

      <div
        tabIndex={0}
        aria-label="Text execution output"
        className="max-h-64 overflow-auto
                   whitespace-pre-wrap break-words
                   rounded-lg border border-border
                   bg-background p-3 text-sm
                   leading-relaxed text-foreground"
      >

        {formattedValue}

      </div>

    );

  }


  // Display Boolean values.

  if (typeof value === "boolean") {

    return (

      <span
        className={`text-sm font-medium ${
          value
            ? "text-green-600 dark:text-green-400"
            : "text-muted"
        }`}
      >

        {formattedValue}

      </span>

    );

  }


  // Display short text and numbers.

  return (

    <span
      className="break-words text-sm
                 font-medium text-foreground"
    >

      {formattedValue}

    </span>

  );

}


// ========================================
// INDIVIDUAL OUTPUT ENTRY
// ========================================

function OutputEntry({
  label,
  value,
}) {

  return (

    <div
      className="min-w-0 space-y-2
                 rounded-lg border
                 border-border/70
                 bg-background/40 p-3"
    >

      <p
        className="break-words text-xs
                   font-semibold text-muted"
      >

        {label}

      </p>

      <OutputValue value={value} />

    </div>

  );

}


// ========================================
// EXECUTION MESSAGE COMPONENT
// ========================================

function ExecutionMessage({
  message,
}) {

  if (!message) {
    return null;
  }

  return (

    <div
      className="flex min-w-0 items-start
                 gap-3 rounded-lg
                 border border-blue-500/20
                 bg-blue-500/5 p-3"
    >

      <Info
        size={18}
        className="mt-0.5 shrink-0
                   text-blue-500"
        aria-hidden="true"
      />

      <div className="min-w-0 flex-1">

        <p
          className="text-xs font-semibold
                     text-blue-600
                     dark:text-blue-400"
        >

          Execution Message

        </p>

        <p
          className="mt-1 whitespace-pre-wrap
                     break-words text-sm
                     leading-relaxed text-foreground"
        >

          {message}

        </p>

      </div>

    </div>

  );

}


// ========================================
// EXECUTION ERROR COMPONENT
// ========================================

function ExecutionError({
  error,
}) {

  if (!error) {
    return null;
  }

  return (

    <div
      className="flex min-w-0 items-start
                 gap-3 rounded-lg
                 border border-red-500/20
                 bg-red-500/5 p-3"
    >

      <CircleAlert
        size={18}
        className="mt-0.5 shrink-0
                   text-red-500"
        aria-hidden="true"
      />

      <div className="min-w-0 flex-1">

        <p
          className="text-xs font-semibold
                     text-red-600
                     dark:text-red-400"
        >

          Execution Error

        </p>

        <p
          className="mt-1 whitespace-pre-wrap
                     break-words text-sm
                     leading-relaxed text-foreground"
        >

          {error}

        </p>

      </div>

    </div>

  );

}


// ========================================
// EMPTY EXECUTION OUTPUT
// ========================================

function EmptyOutput({
  status,
}) {

  const message =
    status === "pending"

      ? "No execution output has been returned for this pending step."

      : status === "failed"

        ? "No intermediate output is available for this failed step."

        : status === "unknown"

          ? "Execution output could not be verified for this step."

          : "This step did not return additional intermediate output.";


  const Icon =
    status === "pending"
      ? Clock
      : Info;


  return (

    <div
      className="flex items-start gap-2
                 rounded-lg border
                 border-dashed border-border
                 p-3"
    >

      <Icon
        size={16}
        className="mt-0.5 shrink-0
                   text-muted"
        aria-hidden="true"
      />

      <p
        className="text-xs leading-relaxed
                   text-muted"
      >

        {message}

      </p>

    </div>

  );

}


// ========================================
// MAIN TASK CARD COMPONENT
// ========================================

export default function TaskCard({

  step = null,

  defaultExpanded = false,

  className = "",

}) {

  // ========================================
  // COMPONENT STATE
  // ========================================

  const [expanded, setExpanded] =
    useState(defaultExpanded);

  const [copied, setCopied] =
    useState(false);


  const copyTimeoutRef =
    useRef(null);

  const mountedRef =
    useRef(false);

  const copyInProgressRef =
    useRef(false);

  const copyVersionRef =
    useRef(0);


  const detailsId = useId();


  // ========================================
  // COMPONENT LIFECYCLE
  // ========================================

  useEffect(() => {

    mountedRef.current = true;

    return () => {

      mountedRef.current = false;

      copyVersionRef.current += 1;

      clearTimeout(
        copyTimeoutRef.current
      );

    };

  }, []);


  // Reset copy feedback whenever the
  // displayed execution step changes.

  useEffect(() => {

    copyVersionRef.current += 1;

    clearTimeout(
      copyTimeoutRef.current
    );

    setCopied(false);

  }, [step]);


  // ========================================
  // HANDLE MISSING STEP
  // ========================================

  if (!step) {
    return null;
  }


  // ========================================
  // PREPARE AGENT INFORMATION
  // ========================================

  const agentConfig =
    getAgentConfig(step.agent);

  const AgentIcon =
    agentConfig.icon;


  const status =
    normalizeExecutionStatus(
      step.status
    );

  const statusStyle =
    STATUS_STYLES[status];


  const outputEntries =
    getExecutionOutputEntries(
      step.output
    );


  const hasOutput =
    outputEntries.length > 0;


  const taskDescription =
    typeof step.task === "string" &&
    step.task.trim()

      ? step.task

      : "Task description unavailable.";


  const stepNumber =
    Number.isInteger(step.stepNumber) &&
    step.stepNumber > 0

      ? step.stepNumber

      : null;


  // ========================================
  // COPY EXECUTION OUTPUT
  // ========================================

  async function handleCopyOutput() {

    if (
      !hasOutput ||
      copyInProgressRef.current
    ) {
      return;
    }


    const copyVersion =
      copyVersionRef.current;


    copyInProgressRef.current = true;


    try {

      const outputText =
        typeof step.output === "string"

          ? step.output

          : JSON.stringify(
              step.output,
              null,
              2
            );


      if (
        typeof outputText !== "string"
      ) {

        throw new Error(
          "Execution output is unavailable."
        );

      }


      if (!navigator.clipboard?.writeText) {

        throw new Error(
          "Clipboard access is unavailable."
        );

      }


      await navigator.clipboard.writeText(
        outputText
      );


      if (
        !mountedRef.current ||
        copyVersion !== copyVersionRef.current
      ) {
        return;
      }


      clearTimeout(
        copyTimeoutRef.current
      );

      setCopied(true);

      toast.success(
        "Execution output copied."
      );


      copyTimeoutRef.current =
        setTimeout(() => {

          if (mountedRef.current) {

            setCopied(false);

          }

        }, 2000);


    } catch {

      if (
        mountedRef.current &&
        copyVersion === copyVersionRef.current
      ) {

        toast.error(
          "Unable to copy execution output."
        );

      }

    } finally {

      copyInProgressRef.current = false;

    }

  }


  // ========================================
  // TASK CARD INTERFACE
  // ========================================

  return (

    <article

      aria-label={`${agentConfig.name} execution details`}

      className={`relative min-w-0
                  overflow-hidden rounded-xl
                  border bg-surface
                  ${statusStyle.border}
                  ${className}`}

    >


      {/* Status Accent */}

      <div

        aria-hidden="true"

        className={`absolute bottom-0
                    left-0 top-0 w-1
                    ${statusStyle.indicator}`}

      />


      <div
        className="min-w-0 space-y-4
                   p-4 sm:p-5"
      >


        {/* ================================
            AGENT HEADER
        ================================ */}

        <div
          className="flex min-w-0
                     flex-wrap items-start
                     justify-between gap-3"
        >

          <div
            className="flex min-w-0
                       flex-1 items-center
                       gap-3"
          >

            <div
              className={`flex h-12 w-12
                          shrink-0 items-center
                          justify-center
                          rounded-xl border
                          ${agentConfig.background}
                          ${agentConfig.border}
                          ${agentConfig.color}`}
            >

              <AgentIcon

                size={24}

                aria-hidden="true"

              />

            </div>


            <div className="min-w-0">

              <p
                className="text-xs
                           font-medium
                           text-muted"
              >

                {stepNumber !== null

                  ? `Execution Step ${stepNumber}`

                  : "Execution Step"}

              </p>


              <h3
                className="mt-0.5
                           break-words
                           text-base
                           font-semibold
                           text-foreground"
              >

                {agentConfig.name}

              </h3>

            </div>

          </div>


          <StatusBadge
            status={status}
          />

        </div>


        {/* ================================
            ASSIGNED TASK DESCRIPTION
        ================================ */}

        <div
          className="min-w-0 rounded-lg
                     border border-border/70
                     bg-background/50 p-3"
        >

          <div
            className="mb-2 flex
                       items-center gap-2"
          >

            <ListChecks
              size={15}
              className="text-primary-500"
              aria-hidden="true"
            />

            <p
              className="text-xs
                         font-semibold
                         text-muted"
            >

              Assigned Task

            </p>

          </div>


          <p
            className="whitespace-pre-wrap
                       break-words text-sm
                       leading-relaxed
                       text-foreground"
          >

            {taskDescription}

          </p>

        </div>


        {/* ================================
            EXECUTION ERROR
        ================================ */}

        <ExecutionError
          error={step.error}
        />


        {/* ================================
            EXECUTION MESSAGE
        ================================ */}

        <ExecutionMessage
          message={step.message}
        />


        {/* ================================
            EXPANDABLE OUTPUT DETAILS
        ================================ */}

        <div
          className="min-w-0 overflow-hidden
                     rounded-xl border
                     border-border"
        >


          {/* Expand / Collapse Button */}

          <button

            type="button"

            aria-expanded={expanded}

            aria-controls={detailsId}

            onClick={() =>
              setExpanded(
                (previous) => !previous
              )
            }

            className="flex w-full
                       items-center
                       justify-between
                       gap-3 bg-background/50
                       px-4 py-3 text-left
                       transition-colors
                       hover:bg-surface-hover
                       focus-visible:outline
                       focus-visible:outline-2
                       focus-visible:outline-primary-500
                       focus-visible:outline-offset-[-2px]"

          >

            <div
              className="flex min-w-0
                         items-center gap-2"
            >

              <Layers

                size={18}

                className="shrink-0
                           text-primary-500"

                aria-hidden="true"

              />


              <div className="min-w-0">

                <p
                  className="text-sm
                             font-semibold
                             text-foreground"
                >

                  Execution Details

                </p>

                <p
                  className="mt-0.5
                             text-xs text-muted"
                >

                  {hasOutput

                    ? `${outputEntries.length} output ${
                        outputEntries.length === 1
                          ? "field"
                          : "fields"
                      }`

                    : "No intermediate output"}

                </p>

              </div>

            </div>


            {expanded ? (

              <ChevronUp
                size={18}
                className="shrink-0 text-muted"
                aria-hidden="true"
              />

            ) : (

              <ChevronDown
                size={18}
                className="shrink-0 text-muted"
                aria-hidden="true"
              />

            )}

          </button>


          {/* Expandable Content */}

          <div

            id={detailsId}

            hidden={!expanded}

          >

            {expanded && (

              <div
                className="min-w-0 space-y-3
                           border-t
                           border-border p-4"
              >

                {hasOutput ? (

                  <>

                    {/* Output Header */}

                    <div
                      className="flex flex-wrap
                                 items-center
                                 justify-between
                                 gap-3"
                    >

                      <div>

                        <p
                          className="text-sm
                                     font-semibold
                                     text-foreground"
                        >

                          Intermediate Output

                        </p>

                        <p
                          className="mt-1
                                     text-xs
                                     text-muted"
                        >

                          Returned execution data
                          for this step.

                        </p>

                      </div>


                      <Button

                        variant="secondary"

                        size="sm"

                        icon={copied ? Check : Copy}

                        onClick={handleCopyOutput}

                      >

                        {copied
                          ? "Copied"
                          : "Copy Output"}

                      </Button>

                    </div>


                    {/* Output Fields */}

                    <div
                      className="min-w-0
                                 space-y-3"
                    >

                      {outputEntries.map(
                        (entry) => (

                          <OutputEntry

                            key={entry.key}

                            label={entry.label}

                            value={entry.value}

                          />

                        )
                      )}

                    </div>

                  </>

                ) : (

                  <EmptyOutput
                    status={status}
                  />

                )}

              </div>

            )}

          </div>

        </div>


        {/* ================================
            EXECUTION FOOTER
        ================================ */}

        <div
          className="flex items-center
                     gap-2 border-t
                     border-border pt-3"
        >

          <span
            aria-hidden="true"
            className={`h-2 w-2
                        shrink-0 rounded-full
                        ${statusStyle.indicator}`}
          />


          <p
            className="text-xs
                       leading-relaxed
                       text-muted"
          >

            {step.hasResult

              ? "Execution result received."

              : status === "unknown"

                ? "Execution result could not be matched or verified."

                : "Execution result has not been returned."}

          </p>

        </div>

      </div>

    </article>

  );

}
