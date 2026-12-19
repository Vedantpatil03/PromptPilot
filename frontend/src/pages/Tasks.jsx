import {
  useState,
  useEffect,
  useRef,
} from "react";

import {
  Workflow,
  Info,
  Bot,
  Paperclip,
  History,
  X,
} from "lucide-react";

import toast from "react-hot-toast";

// ========================================
// TASK COMPONENTS
// ========================================

import TaskComposer from "../components/tasks/TaskComposer";
import FileUploader from "../components/tasks/FileUploader";
import TaskTemplates from "../components/tasks/TaskTemplates";
import TaskControls from "../components/tasks/TaskControls";
import TaskSummary from "../components/tasks/TaskSummary";
import TaskProgress from "../components/tasks/TaskProgress";
import ExecutionTimeline from "../components/tasks/ExecutionTimeline";

// ========================================
// RESULT COMPONENTS
// ========================================

import ResultViewer from "../components/results/ResultViewer";

// ========================================
// COMMON COMPONENTS
// ========================================

import Button from "../components/common/Button";
import Modal from "../components/common/Modal";
import ErrorMessage from "../components/common/ErrorMessage";

// ========================================
// CONTEXT AND UTILITIES
// ========================================

import { useTaskContext } from "../context/TaskContext";
import { getAgentConfig } from "../utils/agentConfig";

// ========================================
// PAGE CONFIGURATION
// ========================================

import { TASK_DEMO_MODE } from "../config/appConfig";

// ========================================
// TRANSFERRED TASK INFORMATION
// ========================================

function TransferredTaskNotice({
  template,
  disabled = false,
  onRemove,
}) {
  const isHistoricalTask =
    template?.source === "history" ||
    (
      template?.source === "agent" &&
      Boolean(template.originalTaskId)
    );

  const isAgentSuggestion =
    template?.source === "agent" &&
    !isHistoricalTask;

  if (!isAgentSuggestion && !isHistoricalTask) {
    return null;
  }

  // ======================================
  // NOTICE CONFIGURATION
  // ======================================

  const config = isHistoricalTask
    ? {
        icon: History,
        name: "Task History",
        border: "border-primary-500/20",
        background: "bg-primary-500/5",
        color: "text-primary-500",
      }
    : getAgentConfig(template.agentId);

  const NoticeIcon = config.icon || Bot;

  const acceptedFormats = Array.isArray(
    template.acceptedExtensions
  )
    ? template.acceptedExtensions
        .map((extension) =>
          extension.toUpperCase()
        )
        .join(", ")
    : "";

  return (
    <div
      className={`min-w-0 space-y-4
                  rounded-xl border p-4
                  ${config.border}
                  ${config.background}`}
    >
      {/* ===============================
          TRANSFERRED TASK HEADER
      =============================== */}

      <div
        className="flex min-w-0 flex-wrap
                   items-start gap-3"
      >
        <div
          className={`flex h-11 w-11
                      shrink-0 items-center
                      justify-center
                      rounded-xl border
                      ${config.border}
                      ${config.color}`}
        >
          <NoticeIcon
            size={24}
            aria-hidden="true"
          />
        </div>

        <div
          className="min-w-0 flex-1
                     space-y-1"
        >
          <p
            className={`text-xs font-semibold
                        ${config.color}`}
          >
            {isHistoricalTask
              ? "Reused Historical Task"
              : "Suggested Agent Task"}
          </p>

          <h3
            className="break-words text-sm
                       font-semibold
                       text-foreground"
          >
            {template.title}
          </h3>

          <p
            className="break-words
                       text-xs text-muted"
          >
            {isHistoricalTask
              ? "Restored from Task History"
              : `Suggested by ${
                  template.agentName ||
                  config.name
                }`}
          </p>

          {isHistoricalTask &&
            template.originalTaskId && (
              <p
                className="wrap-anywhere
                           text-xs text-muted"
              >
                Original task ID:{" "}
                {template.originalTaskId}
              </p>
            )}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          icon={X}
          disabled={disabled}
          onClick={onRemove}
          aria-label="Remove transferred task requirements"
        >
          Remove
        </Button>
      </div>

      {/* ===============================
          ATTACHMENT REQUIREMENTS
      =============================== */}

      <div
        className="flex min-w-0
                   items-start gap-2
                   rounded-lg border
                   border-border
                   bg-background/50 p-3"
      >
        <Paperclip
          size={17}
          className={`mt-0.5 shrink-0
            ${
              template.requiresFile
                ? "text-amber-500"
                : "text-muted"
            }`}
          aria-hidden="true"
        />

        <div className="min-w-0 space-y-1">
          <p
            className="text-xs font-semibold
                       text-foreground"
          >
            {template.requiresFile
              ? "Attachment Required"
              : "No Attachment Required"}
          </p>

          {isHistoricalTask &&
            template.originalFileName && (
              <p
                className="wrap-anywhere
                           text-xs text-muted"
              >
                Original attachment:{" "}
                {template.originalFileName}
              </p>
            )}

          <p
            className="text-xs leading-relaxed
                       text-muted"
          >
            {template.requiresFile
              ? `${
                  isHistoricalTask
                    ? "Upload a new compatible attachment before execution."
                    : "Attach a compatible file before execution."
                } Accepted formats: ${
                  acceptedFormats ||
                  "Supported file types"
                }.`
              : "This task does not require an attachment."}
          </p>
        </div>
      </div>

      {/* ===============================
          TRANSFERRED TASK GUIDANCE
      =============================== */}

      <p
        className="text-xs leading-relaxed
                   text-muted"
      >
        You can edit the task instructions.
        The attachment requirements remain
        active until you remove this selection
        or select another template.

        Removing this selection keeps your
        current instructions and attachment.
      </p>

      {isHistoricalTask ? (
        <p
          className="text-xs leading-relaxed
                     text-muted"
        >
          Only the previous task instructions
          and attachment requirements are
          restored. Historical attachments
          and execution results are not
          reused automatically.
        </p>
      ) : (
        <p
          className="text-xs leading-relaxed
                     text-muted"
        >
          The Planning Agent determines the
          actual execution workflow. This
          suggestion does not force a specific
          agent to execute.
        </p>
      )}
    </div>
  );
}

// ========================================
// EXECUTION STATUS NOTIFICATIONS
// ========================================

function showExecutionNotification(response) {
  if (!response) {
    return;
  }

  switch (response.status) {
    case "completed":
      toast.success(
        "Task completed successfully."
      );
      break;

    case "partially_completed":
      toast(
        "Task returned incomplete operations.",
        { icon: "\u23F3" }
      );
      break;

    case "partially_failed":
      toast(
        "Task completed with some execution failures.",
        { icon: "\u26A0\uFE0F" }
      );
      break;

    case "failed":
      toast.error(
        "Task execution failed."
      );
      break;

    default:
      toast(
        "Task execution response received."
      );
  }
}

// ========================================
// MAIN TASK WORKSPACE PAGE
// ========================================

export default function Tasks() {
  // ======================================
  // LOCAL INTERFACE STATE
  // ======================================

  const [
    showResetModal,
    setShowResetModal,
  ] = useState(false);

  // ======================================
  // CENTRALIZED TASK CONTEXT
  // ======================================

  const {
    workspaceDraft,
    workspaceVersion,

    updateWorkspacePrompt,
    updateWorkspaceFile,
    selectWorkspaceTemplate,
    removeWorkspaceTemplate,

    resetWorkspace,

    taskExecution,
    executeWorkspaceTask,
    retryWorkspaceTask,
  } = useTaskContext();

  // ======================================
  // WORKSPACE INPUTS
  // ======================================

  const {
    prompt,
    file: selectedFile,
    selectedTemplate,
  } = workspaceDraft;

  // ======================================
  // CENTRALIZED EXECUTION STATE
  // ======================================

  const {
    isExecuting,
    result,
    error,
    elapsedSeconds,
    validationErrors,
    canRetry,
  } = taskExecution;

  // ======================================
  // COMPONENT REFERENCES
  // ======================================

  const resultsRef = useRef(null);

  // ======================================
  // HANDLE WORKSPACE REPLACEMENT
  // ======================================

  useEffect(() => {
    setShowResetModal(false);
  }, [workspaceVersion]);

  // ======================================
  // SCROLL TO EXECUTION OUTPUT
  // ======================================

  useEffect(() => {
    if (
      !isExecuting &&
      !result &&
      !error
    ) {
      return;
    }

    const prefersReducedMotion =
      window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

    resultsRef.current?.scrollIntoView({
      behavior: prefersReducedMotion
        ? "auto"
        : "smooth",
      block: "start",
    });
  }, [
    isExecuting,
    result,
    error,
  ]);

  // ======================================
  // HANDLE PROMPT CHANGE
  // ======================================

  function handlePromptChange(value) {
    if (isExecuting) {
      return;
    }

    updateWorkspacePrompt(value);
  }

  // ======================================
  // HANDLE FILE CHANGE
  // ======================================

  function handleFileChange(file) {
    if (isExecuting) {
      return;
    }

    updateWorkspaceFile(file);
  }

  // ======================================
  // HANDLE TEMPLATE SELECTION
  // ======================================

  function handleTemplateSelect(template) {
    if (
      isExecuting ||
      !template
    ) {
      return;
    }

    const wasSelected =
      selectWorkspaceTemplate(template);

    if (!wasSelected) {
      return;
    }

    document
      .getElementById("task-prompt-input")
      ?.focus();
  }

  // ======================================
  // REMOVE TRANSFERRED TASK REQUIREMENTS
  // ======================================

  function handleRemoveTransferredTask() {
    if (isExecuting) {
      return;
    }

    const wasRemoved =
      removeWorkspaceTemplate();

    if (!wasRemoved) {
      return;
    }

    toast(
      "Task requirements removed. Your instructions and attachment are preserved."
    );
  }

  // ======================================
  // HANDLE TASK EXECUTION
  // ======================================

  async function handleExecuteTask() {
    if (isExecuting) {
      return;
    }

    const response =
      await executeWorkspaceTask();

    showExecutionNotification(response);
  }

  // ======================================
  // HANDLE TASK RETRY
  // ======================================

  async function handleRetryTask() {
    if (
      isExecuting ||
      !canRetry
    ) {
      return;
    }

    const response =
      await retryWorkspaceTask();

    showExecutionNotification(response);
  }

  // ======================================
  // HANDLE RESET REQUEST
  // ======================================

  function handleResetTask() {
    if (isExecuting) {
      return;
    }

    setShowResetModal(true);
  }

  // ======================================
  // CONFIRM WORKSPACE RESET
  // ======================================

  function confirmResetTask() {
    if (isExecuting) {
      return;
    }

    const wasReset =
      resetWorkspace();

    if (!wasReset) {
      return;
    }

    setShowResetModal(false);

    toast.success(
      "Task workspace reset."
    );
  }

  // ======================================
  // WORKSPACE INTERFACE
  // ======================================

  return (
    <section
      className="min-w-0 space-y-6"
    >
      {/* ================================
          PAGE HEADER
      ================================ */}

      <div
        className="flex flex-wrap
                   items-start
                   justify-between gap-4"
      >
        <div className="min-w-0">
          <div
            className="flex items-center gap-3"
          >
            <div
              className="flex h-11 w-11
                         shrink-0 items-center
                         justify-center rounded-xl
                         bg-primary-500/10
                         text-primary-500"
            >
              <Workflow
                size={25}
                aria-hidden="true"
              />
            </div>

            <h1 className="page-title">
              Task Workspace
            </h1>
          </div>

          <p className="page-description mt-2">
            Describe your task, attach supporting
            files and explore the coordinated
            execution of specialized AI agents.
          </p>
        </div>
      </div>

      {/* ================================
          TASK EXECUTION MODE NOTICE
      ================================ */}

      {TASK_DEMO_MODE ? (
        <div
          className="flex min-w-0
                     items-start gap-3
                     rounded-xl border
                     border-amber-500/20
                     bg-amber-500/5 p-4"
        >
          <Info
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
              Frontend Demonstration Mode
            </p>

            <p
              className="mt-1 text-xs
                         leading-relaxed text-muted"
            >
              The workspace currently uses simulated
              workflow responses. No files are uploaded,
              actual AI agents are not executed and
              task records are not saved to the database.

              Backend integration will be enabled
              in a later development stage.
            </p>
          </div>
        </div>
      ) : (
        <div
          className="flex min-w-0 items-start gap-3
                     rounded-xl border border-primary-500/20
                     bg-primary-500/5 p-4"
        >
          <Info
            size={20}
            className="mt-0.5 shrink-0 text-primary-500"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">
              Live Task Execution
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Your instructions and optional attachment are sent to
              the backend. Agent results and generated files appear
              when the workflow response is received.
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Refreshing or closing the page does not reliably cancel
              the backend execution.
            </p>
          </div>
        </div>
      )}

      {/* ================================
          WORKSPACE SESSION INFORMATION
      ================================ */}

      <div
        className="flex min-w-0 items-start
                   gap-3 rounded-xl border
                   border-primary-500/20
                   bg-primary-500/5 p-4"
      >
        <Info
          size={18}
          className="mt-0.5 shrink-0
                     text-primary-500"
          aria-hidden="true"
        />

        <div className="min-w-0 space-y-1">
          <p
            className="text-sm font-semibold
                       text-foreground"
          >
            Workspace Session
          </p>

          <p
            className="text-xs leading-relaxed
                       text-muted"
          >
            Your current instructions, selected
            attachment and execution results are
            retained while navigating between
            application pages.

            Active execution can continue while
            you visit another page.

            Refreshing or closing the browser
            clears this temporary workspace state.
          </p>
        </div>
      </div>

      {/* ================================
          QUICK TASK TEMPLATES
      ================================ */}

      <TaskTemplates
        selectedTemplateId={
          selectedTemplate?.id || null
        }
        onSelect={handleTemplateSelect}
        disabled={isExecuting}
      />

      {/* ================================
          TRANSFERRED TASK NOTICE
      ================================ */}

      <TransferredTaskNotice
        template={selectedTemplate}
        disabled={isExecuting}
        onRemove={handleRemoveTransferredTask}
      />

      {/* ================================
          TASK WORKSPACE INPUTS
      ================================ */}

      <div
        className="grid min-w-0
                   grid-cols-1 gap-6
                   xl:grid-cols-5"
      >
        {/* Task Instructions */}

        <div
          className="min-w-0
                     xl:col-span-3"
        >
          <TaskComposer
            value={prompt}
            onChange={handlePromptChange}
            onExecute={handleExecuteTask}
            disabled={isExecuting}
            error={
              validationErrors.prompt
            }
          />
        </div>

        {/* Attachment and Controls */}

        <div
          className="min-w-0 space-y-6
                     xl:col-span-2"
        >
          <FileUploader
            key={workspaceVersion}
            file={selectedFile}
            onChange={handleFileChange}
            disabled={isExecuting}
            error={
              validationErrors.file
            }
          />

          <TaskControls
            prompt={prompt}
            file={selectedFile}
            selectedTemplate={
              selectedTemplate
            }
            loading={isExecuting}
            onExecute={handleExecuteTask}
            onReset={handleResetTask}
          />
        </div>
      </div>

      {/* ================================
          TASK EXECUTION RESULTS
      ================================ */}

      <div
        ref={resultsRef}
        className="min-w-0 space-y-6
                   scroll-mt-4"
        aria-label="Execution output"
      >
        {/* Active Execution Progress */}

        {isExecuting && (
          <TaskProgress
            isExecuting={isExecuting}
            elapsedSeconds={elapsedSeconds}
            demoMode={TASK_DEMO_MODE}
          />
        )}

        {/* Request-Level Error */}

        {!isExecuting && error && (
          <ErrorMessage
            title="Unable to Execute Task"
            message={
              TASK_DEMO_MODE
                ? error
                : `${error} The original task may have reached the backend. Check the backend task history before retrying; retrying starts a separate execution.`
            }
            onRetry={
              canRetry
                ? handleRetryTask
                : undefined
            }
            retryLabel={
              TASK_DEMO_MODE
                ? "Retry Task"
                : "Retry as New Execution"
            }
          />
        )}

        {/* Returned Workflow Response */}

        {!isExecuting && result && (
          <>
            {/* Overall Execution Summary */}

            <TaskSummary
              result={result}
            />

            {/* Final Execution Progress */}

            <TaskProgress
              isExecuting={false}
              elapsedSeconds={elapsedSeconds}
              result={result}
              demoMode={TASK_DEMO_MODE}
            />

            {/* Agent Execution Timeline */}

            <ExecutionTimeline
              result={result}
            />

            {/* Generated Results */}

            <ResultViewer
              result={result}
              demoMode={TASK_DEMO_MODE}
            />
          </>
        )}
      </div>

      {/* ================================
          RESET CONFIRMATION MODAL
      ================================ */}

      <Modal
        open={showResetModal}
        onClose={() =>
          setShowResetModal(false)
        }
        title="Reset Task Workspace"
        size="md"
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() =>
                setShowResetModal(false)
              }
            >
              Cancel
            </Button>

            <Button
              type="button"
              variant="danger"
              disabled={isExecuting}
              onClick={confirmResetTask}
            >
              Reset Task
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p
            className="text-sm leading-relaxed
                       text-foreground"
          >
            Are you sure you want to reset
            the current task workspace?
          </p>

          <p
            className="text-sm leading-relaxed
                       text-muted"
          >
            This will clear your current task
            instructions, selected attachment,
            template, validation errors and
            execution results.
          </p>

          <p
            className="text-xs leading-relaxed
                       text-muted"
          >
            Existing historical task records
            and previously generated files
            will not be deleted.
          </p>
        </div>
      </Modal>
    </section>
  );
}
