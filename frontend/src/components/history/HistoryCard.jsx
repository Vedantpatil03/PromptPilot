import { useState, useEffect, useRef } from "react";

import {
  Workflow,
  CalendarDays,
  Timer,
  Layers,
  FileOutput,
  Paperclip,
  Copy,
  Check,
  ArrowRight,
  RotateCcw,
  Info,
  ChevronDown,
  ChevronUp,
  CircleAlert,
  Trash2,
} from "lucide-react";

import toast from "react-hot-toast";

import Card from "../common/Card";
import Button from "../common/Button";
import StatusBadge from "../common/StatusBadge";
import { canDeleteStoredTask } from "../../services/taskDeletionClient";

import {
  getTaskPromptPreview,
  getShortTaskId,
  getTaskCompletionPercentage,
  isValidExecutionSummary,
} from "../../utils/historyUtils";

import {
  formatDateTime,
  formatDuration,
} from "../../utils/formatters";


// ========================================
// REUSABLE TASK METRIC
// ========================================

function TaskMetric({
  label,
  value,
  icon: Icon,
}) {
  return (
    <div
      className="
        min-w-0 rounded-xl
        border border-border
        bg-background/50 p-3
      "
    >

      <div className="mb-2 flex items-center gap-2">

        <Icon
          size={16}
          className="shrink-0 text-muted"
          aria-hidden="true"
        />

        <span className="text-xs leading-relaxed text-muted">
          {label}
        </span>

      </div>

      <p
        className="
          break-words text-lg
          font-semibold tabular-nums
          text-foreground
        "
      >
        {value}
      </p>

    </div>
  );
}


// ========================================
// EXECUTION PROGRESS LEGEND
// ========================================

function ProgressLegend({
  label,
  count,
  color,
}) {
  return (
    <span
      className="
        inline-flex items-center
        gap-1.5 text-xs text-muted
      "
    >

      <span
        className={`
          h-2 w-2 shrink-0
          rounded-full ${color}
        `}
        aria-hidden="true"
      />

      {label}: {count}

    </span>
  );
}


// ========================================
// TASK EXECUTION PROGRESS
// ========================================

function HistoryExecutionProgress({
  task,
}) {

  const summary =
    task?.execution_summary;


  // Do not display inaccurate progress
  // when the execution summary is invalid.

  if (!isValidExecutionSummary(summary)) {
    return (
      <div
        className="
          flex items-start gap-2
          rounded-lg border
          border-amber-500/20
          bg-amber-500/10 p-3
          text-amber-700
          dark:text-amber-300
        "
      >

        <CircleAlert
          size={16}
          className="mt-0.5 shrink-0"
        />

        <p className="text-xs">
          Execution summary is unavailable
          or inconsistent.
        </p>

      </div>
    );
  }


  const {
    total_steps: total,
    completed_steps: completed,
    failed_steps: failed,
    pending_steps: pending,
  } = summary;


  if (total === 0) {
    return (
      <p className="text-xs text-muted">
        No execution steps were recorded.
      </p>
    );
  }


  const completionPercentage =
    getTaskCompletionPercentage(task);

  const completedWidth =
    (completed / total) * 100;

  const failedWidth =
    (failed / total) * 100;

  const pendingWidth =
    (pending / total) * 100;


  return (
    <div className="min-w-0 space-y-2.5">

      <div
        className="
          flex flex-wrap items-center
          justify-between gap-2
        "
      >

        <span className="text-xs font-medium text-muted">
          Step Completion
        </span>

        <span
          className="
            text-sm font-semibold
            tabular-nums text-foreground
          "
        >
          {completionPercentage}%
        </span>

      </div>


      {/* Historical execution outcome bar */}

      <div
        role="img"
        aria-label={
          `${completed} completed, ` +
          `${failed} failed and ` +
          `${pending} pending steps ` +
          `out of ${total} planned steps.`
        }
        className="
          flex h-2 w-full
          overflow-hidden rounded-full
          bg-surface-hover
        "
      >

        {completed > 0 && (

          <div
            className="h-full bg-green-500"
            style={{
              width: `${completedWidth}%`,
            }}
          />

        )}

        {failed > 0 && (

          <div
            className="h-full bg-red-500"
            style={{
              width: `${failedWidth}%`,
            }}
          />

        )}

        {pending > 0 && (

          <div
            className="h-full bg-amber-500"
            style={{
              width: `${pendingWidth}%`,
            }}
          />

        )}

      </div>


      {/* Execution legend */}

      <div className="flex flex-wrap gap-x-4 gap-y-2">

        <ProgressLegend
          label="Completed"
          count={completed}
          color="bg-green-500"
        />

        <ProgressLegend
          label="Failed"
          count={failed}
          color="bg-red-500"
        />

        <ProgressLegend
          label="Pending"
          count={pending}
          color="bg-amber-500"
        />

      </div>

      {pending > 0 && (

        <p className="text-xs leading-relaxed text-muted">
          Pending steps were recorded as incomplete.
          They are not necessarily still running.
        </p>

      )}

    </div>
  );
}


// ========================================
// MAIN HISTORY CARD COMPONENT
// ========================================

export default function HistoryCard({
  task = null,

  onViewDetails,

  onReusePrompt,

  onDeleteTask,
  deleteDisabled = false,

  disabled = false,

  className = "",
}) {

  // ======================================
  // COMPONENT STATE
  // ======================================

  const [expanded, setExpanded] =
    useState(false);

  const [copied, setCopied] =
    useState(false);

  const [isCopying, setIsCopying] =
    useState(false);


  // ======================================
  // CLIPBOARD REFERENCES
  // ======================================

  const mountedRef =
    useRef(false);

  const copyTimeoutRef =
    useRef(null);

  const copyVersionRef =
    useRef(0);

  const copyInProgressRef =
    useRef(false);


  // ======================================
  // COMPONENT LIFECYCLE
  // ======================================

  useEffect(() => {

    mountedRef.current = true;

    return () => {

      mountedRef.current = false;

      copyVersionRef.current += 1;

      copyInProgressRef.current = false;

      clearTimeout(
        copyTimeoutRef.current
      );

    };

  }, []);


  // Reset local card state when its
  // associated task record changes.

  useEffect(() => {

    copyVersionRef.current += 1;

    copyInProgressRef.current = false;

    clearTimeout(
      copyTimeoutRef.current
    );

    setExpanded(false);

    setCopied(false);

    setIsCopying(false);

  }, [
    task?.task_id,
    task?.prompt,
  ]);


  // ======================================
  // VALIDATE TASK RECORD
  // ======================================

  if (!task || typeof task !== "object") {
    return null;
  }


  // ======================================
  // PREPARE TASK INFORMATION
  // ======================================

  const taskId =
    typeof task.task_id === "string"
      ? task.task_id
      : "";

  const prompt =
    typeof task.prompt === "string"
      ? task.prompt
      : "";

  const hasPrompt =
    Boolean(prompt.trim());

  const promptPreview =
    getTaskPromptPreview(prompt, 180);

  const canExpandPrompt =
    hasPrompt &&
    prompt.trim().replace(/\s+/g, " ")
      .length > 180;

  const uploadedFile =
    typeof task.uploaded_file === "string" &&
    task.uploaded_file.trim()
      ? task.uploaded_file
      : null;

  const generatedFileCount =
    Array.isArray(task.generated_files)
      ? task.generated_files.length
      : null;

  const validSummary =
    isValidExecutionSummary(
      task.execution_summary
    );

  const completedSteps = validSummary
    ? task.execution_summary.completed_steps
    : null;

  const totalSteps = validSummary
    ? task.execution_summary.total_steps
    : null;

  const stepDisplay = validSummary
    ? `${completedSteps}/${totalSteps}`
    : "—";


  // ======================================
  // COPY FULL TASK PROMPT
  // ======================================

  async function handleCopyPrompt() {

    if (
      disabled ||
      !hasPrompt ||
      copyInProgressRef.current
    ) {
      return;
    }

    const version =
      ++copyVersionRef.current;

    copyInProgressRef.current = true;

    setIsCopying(true);

    clearTimeout(
      copyTimeoutRef.current
    );


    function isCurrentCopy() {
      return (
        mountedRef.current &&
        copyVersionRef.current === version
      );
    }


    try {

      if (
        typeof navigator.clipboard
          ?.writeText !== "function"
      ) {
        throw new Error(
          "Clipboard access is unavailable."
        );
      }

      await navigator.clipboard.writeText(
        prompt
      );

      if (!isCurrentCopy()) {
        return;
      }

      setCopied(true);

      toast.success(
        "Task prompt copied."
      );

      copyTimeoutRef.current =
        setTimeout(() => {

          if (isCurrentCopy()) {
            setCopied(false);
          }

        }, 2000);

    } catch {

      if (isCurrentCopy()) {

        setCopied(false);

        toast.error(
          "Unable to copy the task prompt."
        );

      }

    } finally {

      if (isCurrentCopy()) {

        copyInProgressRef.current = false;

        setIsCopying(false);

      }

    }

  }


  // ======================================
  // VIEW TASK DETAILS
  // ======================================

  function handleViewDetails() {

    if (
      disabled ||
      !taskId ||
      typeof onViewDetails !== "function"
    ) {
      return;
    }

    onViewDetails(task);

  }


  // ======================================
  // REUSE TASK PROMPT
  // ======================================

  function handleReusePrompt() {

    if (
      disabled ||
      !hasPrompt ||
      typeof onReusePrompt !== "function"
    ) {
      return;
    }

    // The parent page handles navigation
    // and preparation of the task draft.

    onReusePrompt(task);

  }


  // ======================================
  // RENDER HISTORY CARD
  // ======================================

  return (
    <Card
      className={`h-full min-w-0 ${className}`}
    >

      <article
        className="
          flex h-full min-w-0
          flex-col gap-5
        "
      >

        {/* ============================= */}
        {/* TASK HEADER                   */}
        {/* ============================= */}

        <div className="min-w-0 space-y-3">

          <div className="flex min-w-0 items-start gap-3">

            <div
              className="
                flex h-11 w-11 shrink-0
                items-center justify-center
                rounded-xl bg-primary-500/10
                text-primary-500
              "
            >
              <Workflow
                size={22}
                aria-hidden="true"
              />
            </div>

            <div className="min-w-0 flex-1 space-y-2">

              <h3
                className="
                  whitespace-pre-wrap
                  break-words text-sm
                  font-semibold leading-relaxed
                  text-foreground
                  [overflow-wrap:anywhere]
                "
              >
                {expanded
                  ? prompt
                  : promptPreview}
              </h3>

              {canExpandPrompt && (

                <button
                  type="button"
                  onClick={() =>
                    setExpanded(
                      (previous) => !previous
                    )
                  }
                  aria-expanded={expanded}
                  className="
                    inline-flex items-center
                    gap-1 rounded text-xs
                    font-medium text-primary-600
                    hover:underline
                    dark:text-primary-400
                    focus-visible:outline
                    focus-visible:outline-2
                    focus-visible:outline-primary-500
                  "
                >

                  {expanded ? (
                    <>
                      Show Less
                      <ChevronUp size={14} />
                    </>
                  ) : (
                    <>
                      Read Full Prompt
                      <ChevronDown size={14} />
                    </>
                  )}

                </button>

              )}

              <p
                className="
                  break-all font-mono
                  text-xs text-muted
                "
                title={taskId}
              >
                {getShortTaskId(taskId)}
              </p>

            </div>

          </div>


          {/* Execution status and date */}

          <div
            className="
              flex min-w-0 flex-wrap
              items-center justify-between
              gap-2
            "
          >

            <StatusBadge
              status={task.status}
            />

            <div
              className="
                flex min-w-0 items-center
                gap-1.5 text-xs text-muted
              "
            >

              <CalendarDays
                size={14}
                className="shrink-0"
                aria-hidden="true"
              />

              <span className="break-words">
                {formatDateTime(
                  task.created_at
                )}
              </span>

            </div>

          </div>

        </div>


        {/* ============================= */}
        {/* EXECUTION METRICS             */}
        {/* ============================= */}

        <div
          className="
            grid min-w-0 grid-cols-1
            gap-2 border-t border-border
            pt-4 sm:grid-cols-3
          "
        >

          <TaskMetric
            label="Completed Steps"
            value={stepDisplay}
            icon={Layers}
          />

          <TaskMetric
            label="Duration"
            value={formatDuration(
              task.execution_time_seconds
            )}
            icon={Timer}
          />

          <TaskMetric
            label="Generated Files"
            value={generatedFileCount ?? "—"}
            icon={FileOutput}
          />

        </div>


        {/* ============================= */}
        {/* EXECUTION PROGRESS            */}
        {/* ============================= */}

        <HistoryExecutionProgress
          task={task}
        />


        {/* ============================= */}
        {/* UPLOADED FILE INFORMATION     */}
        {/* ============================= */}

        <div
          className="
            flex min-w-0 items-start gap-2
            rounded-xl border border-border
            bg-background/50 p-3
          "
        >

          <Paperclip
            size={17}
            className="mt-0.5 shrink-0 text-muted"
            aria-hidden="true"
          />

          <div className="min-w-0 flex-1 space-y-1">

            <p className="text-xs font-medium text-muted">
              Original Attachment
            </p>

            <p
              className="
                break-all text-sm
                text-foreground
              "
              title={uploadedFile || undefined}
            >
              {uploadedFile ||
                "No attachment recorded"}
            </p>

          </div>

        </div>


        {/* ============================= */}
        {/* TASK ACTIONS                  */}
        {/* ============================= */}

        <div
          className="
            mt-auto min-w-0 space-y-3
            border-t border-border pt-4
          "
        >

          <Button
            fullWidth
            icon={ArrowRight}
            onClick={handleViewDetails}
            disabled={
              disabled ||
              !taskId ||
              typeof onViewDetails !== "function"
            }
          >
            View Details
          </Button>


          <div
            className="
              grid grid-cols-1 gap-2
              sm:grid-cols-2
            "
          >

            <Button
              variant="secondary"
              size="sm"
              icon={copied ? Check : Copy}
              loading={isCopying}
              onClick={handleCopyPrompt}
              disabled={
                disabled || !hasPrompt
              }
              fullWidth
            >
              {copied
                ? "Copied"
                : "Copy Prompt"}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              icon={RotateCcw}
              onClick={handleReusePrompt}
              disabled={
                disabled ||
                !hasPrompt ||
                typeof onReusePrompt !== "function"
              }
              fullWidth
            >
              Reuse Prompt
            </Button>

          </div>


          {typeof onDeleteTask === "function" && canDeleteStoredTask(task) && (
            <Button
              variant="ghost"
              size="sm"
              icon={Trash2}
              fullWidth
              className="!text-red-600 hover:!bg-red-500/10 dark:!text-red-400"
              disabled={disabled || deleteDisabled}
              onClick={() => onDeleteTask(task)}
              aria-label={`Delete task ${taskId}`}
            >
              Delete Task
            </Button>
          )}

          {uploadedFile && (

            <div className="flex items-start gap-2">

              <Info
                size={14}
                className="
                  mt-0.5 shrink-0
                  text-muted
                "
                aria-hidden="true"
              />

              <p className="text-xs leading-relaxed text-muted">
                Reusing this prompt does not restore
                its original attachment. Select the
                required file again before execution.
              </p>

            </div>

          )}

        </div>

      </article>

    </Card>
  );
}
