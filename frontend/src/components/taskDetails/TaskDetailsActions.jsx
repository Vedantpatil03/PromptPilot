
import { useState, useEffect } from "react";

import { useNavigate } from "react-router-dom";

import {
  Workflow,
  RotateCcw,
  ArrowLeft,
  ArrowRight,
  Paperclip,
  Info,
  AlertTriangle,
} from "lucide-react";

import toast from "react-hot-toast";

// ========================================
// COMMON COMPONENTS
// ========================================

import Card from "../common/Card";
import Button from "../common/Button";
import Modal from "../common/Modal";

// ========================================
// TASK CONTEXT
// ========================================

import {
  useTaskContext,
} from "../../context/TaskContext";

// ========================================
// VALIDATION UTILITIES
// ========================================

import {
  isValidTaskDetails,
  isValidTaskId,
} from "../../utils/taskDetailsUtils";

import {
  MAX_PROMPT_LENGTH,
} from "../../utils/taskValidation";

// ========================================
// SHARED HISTORICAL TASK UTILITIES
// ========================================

import {
  getHistoricalAttachmentRequirements,
  createHistoricalTemplate,
} from "../../utils/historicalTaskUtils";

// ========================================
// ACTIVE EXECUTION NOTICE
// ========================================

function ActiveExecutionNotice({
  onOpenWorkspace,
  showWorkspaceAction = true,
}) {
  return (
    <div
      role="status"
      className="flex min-w-0 items-start
                 gap-3 rounded-xl border
                 border-primary-500/20
                 bg-primary-500/5 p-4"
    >
      <Info
        size={20}
        className="mt-0.5 shrink-0
                   text-primary-500"
        aria-hidden="true"
      />

      <div className="min-w-0 flex-1 space-y-2">
        <p className="text-sm font-semibold text-foreground">
          Task Execution in Progress
        </p>

        <p className="text-xs leading-relaxed text-muted">
          You can continue reviewing this
          historical task and its results.

          Transferring its instructions to
          the Task Workspace is unavailable
          until the current execution finishes.
        </p>

        {showWorkspaceAction && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            icon={ArrowRight}
            onClick={onOpenWorkspace}
          >
            View Active Task
          </Button>
        )}
      </div>
    </div>
  );
}

// ========================================
// ATTACHMENT REQUIREMENTS NOTICE
// ========================================

function AttachmentRequirementsNotice({
  requirements,
  confirmation = false,
}) {
  if (!requirements.requiresFile) {
    return null;
  }

  const NoticeIcon = confirmation
    ? AlertTriangle
    : Paperclip;

  return (
    <div
      className="flex min-w-0 items-start
                 gap-3 rounded-xl border
                 border-amber-500/20
                 bg-amber-500/10 p-4"
    >
      <NoticeIcon
        size={20}
        className="mt-0.5 shrink-0
                   text-amber-500"
        aria-hidden="true"
      />

      <div className="min-w-0 space-y-2">
        <h3
          className="text-sm font-semibold
                     text-amber-700
                     dark:text-amber-300"
        >
          {confirmation
            ? "Select Attachment Again"
            : "Attachment Required"}
        </h3>

        <p className="wrap-anywhere text-xs text-muted">
          Original attachment:{" "}
          {requirements.originalFileName}
        </p>

        <p className="text-xs leading-relaxed text-muted">
          The original file will not be restored
          automatically.

          Select a new compatible attachment
          before executing the reused task.
        </p>

        <div className="flex flex-wrap gap-2">
          {requirements.acceptedExtensions.map(
            (extension) => (
              <span
                key={extension}
                className="rounded-md
                           bg-amber-500/10
                           px-2 py-1
                           text-xs font-medium
                           text-amber-700
                           dark:text-amber-300"
              >
                {extension.toUpperCase()}
              </span>
            )
          )}
        </div>
      </div>
    </div>
  );
}

// ========================================
// MAIN TASK ACTIONS COMPONENT
// ========================================

export default function TaskDetailsActions({
  task = null,
  disabled = false,
  className = "",
}) {
  // ======================================
  // NAVIGATION AND TASK CONTEXT
  // ======================================

  const navigate = useNavigate();

  const {
    prepareTaskDraft,
    isExecuting,
  } = useTaskContext();

  // ======================================
  // CONFIRMATION MODAL STATE
  // ======================================

  const [
    confirmationOpen,
    setConfirmationOpen,
  ] = useState(false);

  // ======================================
  // NORMALIZE HISTORICAL TASK INFORMATION
  // ======================================

  const taskId =
    typeof task?.task_id === "string"
      ? task.task_id.trim()
      : "";

  const prompt =
    typeof task?.prompt === "string"
      ? task.prompt
      : "";

  const normalizedPrompt =
    prompt.trim();

  // Use the shared historical utility
  // instead of local attachment logic.

  const attachmentRequirements =
    getHistoricalAttachmentRequirements(task);

  // ======================================
  // VALIDATE HISTORICAL TASK
  // ======================================

  const hasValidTask =
    isValidTaskDetails(task) &&
    isValidTaskId(taskId);

  const hasValidPrompt =
    normalizedPrompt.length > 0 &&
    normalizedPrompt.length <=
      MAX_PROMPT_LENGTH;

  // Historical prompt review remains
  // available during active execution.
  //
  // TaskContext controls whether the
  // actual workspace transfer is allowed.

  const canReuse =
    hasValidTask &&
    hasValidPrompt &&
    !disabled;

  // ======================================
  // RESET CONFIRMATION STATE
  // ======================================

  useEffect(() => {
    setConfirmationOpen(false);
  }, [
    taskId,
    prompt,
    task?.uploaded_file,
    disabled,
  ]);

  // ======================================
  // CLOSE CONFIRMATION MODAL
  // ======================================

  function closeConfirmation() {
    setConfirmationOpen(false);
  }

  // ======================================
  // OPEN EXISTING TASK WORKSPACE
  // ======================================

  function handleOpenWorkspace() {
    // Preserve current workspace data.
    // Do not start or reset a task.

    closeConfirmation();

    navigate("/tasks");
  }

  // ======================================
  // RETURN TO TASK HISTORY
  // ======================================

  function handleBackToHistory() {
    closeConfirmation();

    // Historical navigation must not
    // clear the current workspace.

    navigate("/history");
  }

  // ======================================
  // OPEN HISTORICAL REUSE CONFIRMATION
  // ======================================

  function handleReusePrompt() {
    if (!canReuse) {
      return false;
    }

    // Users can review historical
    // instructions during active execution.

    setConfirmationOpen(true);

    return true;
  }

  // ======================================
  // CONFIRM HISTORICAL TASK REUSE
  // ======================================

  function handleConfirmReuse() {
    // Revalidate before preparing
    // the new workspace draft.

    if (!canReuse) {
      return false;
    }

    // ====================================
    // CREATE HISTORY-SPECIFIC TEMPLATE
    // ====================================

    // Use the shared historical utility.
    //
    // Every historical task receives
    // historical metadata, including
    // tasks without attachments.

    const historicalTemplate =
      createHistoricalTemplate(
        task,
        normalizedPrompt
      );

    // ====================================
    // PREPARE CENTRALIZED WORKSPACE
    // ====================================

    try {
      const wasPrepared =
        prepareTaskDraft({
          prompt: normalizedPrompt,

          // The original uploaded file
          // must never be reused.

          file: null,

          selectedTemplate:
            historicalTemplate,
        });

      // ==================================
      // HANDLE REJECTED TRANSFER
      // ==================================

      if (!wasPrepared) {
        // TaskContext displays the
        // rejection notification.
        //
        // Preserve the confirmation modal.
        // Do not navigate or show success.

        return false;
      }

      // ==================================
      // HANDLE SUCCESSFUL TRANSFER
      // ==================================

      closeConfirmation();

      navigate("/tasks");

      if (historicalTemplate.requiresFile) {
        toast.success(
          "Historical task prepared. Please select the required attachment."
        );
      } else {
        toast.success(
          "Previous task prompt prepared successfully."
        );
      }

      return true;
    } catch (error) {
      toast.error(
        "Unable to prepare the task draft. Please try again."
      );

      return false;
    }
  }

  // ======================================
  // RENDER TASK ACTIONS
  // ======================================

  return (
    <>
      <Card className={className}>
        <section className="min-w-0 space-y-5">

          {/* =============================
              SECTION HEADING
          ============================= */}

          <div className="flex min-w-0 items-center gap-3">
            <div
              className="flex h-11 w-11 shrink-0
                         items-center justify-center
                         rounded-xl bg-primary-500/10
                         text-primary-500"
            >
              <Workflow
                size={22}
                aria-hidden="true"
              />
            </div>

            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-foreground">
                Task Actions
              </h2>

              <p className="text-xs text-muted">
                Continue working with this historical task
              </p>
            </div>
          </div>

          {/* =============================
              TASK REUSE DESCRIPTION
          ============================= */}

          <p className="text-sm leading-relaxed text-muted">
            Reuse the original task instructions
            to prepare a new execution in the
            Task Workspace.

            Review or modify the instructions
            before submitting.
          </p>

          {/* =============================
              ACTIVE EXECUTION NOTICE
          ============================= */}

          {isExecuting && (
            <ActiveExecutionNotice
              onOpenWorkspace={
                handleOpenWorkspace
              }
            />
          )}

          {/* =============================
              ATTACHMENT REQUIREMENTS
          ============================= */}

          <AttachmentRequirementsNotice
            requirements={
              attachmentRequirements
            }
          />

          {/* =============================
              INVALID TASK NOTICE
          ============================= */}

          {!hasValidTask && (
            <div
              role="status"
              className="flex items-start gap-2
                         rounded-lg
                         bg-amber-500/10 p-3"
            >
              <AlertTriangle
                size={17}
                className="shrink-0
                           text-amber-500"
                aria-hidden="true"
              />

              <p className="text-xs leading-relaxed text-muted">
                The historical task record is
                invalid or unavailable.

                This task cannot be reused
                automatically.
              </p>
            </div>
          )}

          {/* =============================
              INVALID PROMPT NOTICE
          ============================= */}

          {!hasValidPrompt && (
            <div
              role="status"
              className="flex items-start gap-2
                         rounded-lg
                         bg-amber-500/10 p-3"
            >
              <AlertTriangle
                size={17}
                className="shrink-0
                           text-amber-500"
                aria-hidden="true"
              />

              <p className="text-xs leading-relaxed text-muted">
                The original prompt is unavailable
                or exceeds the supported prompt
                length.

                This task cannot be reused
                automatically.
              </p>
            </div>
          )}

          {/* =============================
              ACTION BUTTONS
          ============================= */}

          <div
            className="grid min-w-0
                       grid-cols-1 gap-3
                       sm:grid-cols-2"
          >
            <Button
              type="button"
              icon={RotateCcw}
              disabled={!canReuse}
              onClick={handleReusePrompt}
              fullWidth
            >
              Reuse Task Prompt
            </Button>

            <Button
              type="button"
              variant="secondary"
              icon={ArrowLeft}
              onClick={handleBackToHistory}
              fullWidth
            >
              Back to Task History
            </Button>
          </div>

          {/* =============================
              TASK REUSE CLARIFICATION
          ============================= */}

          <div className="flex items-start gap-2 text-xs text-muted">
            <Info
              size={15}
              className="mt-0.5 shrink-0"
              aria-hidden="true"
            />

            <p className="leading-relaxed">
              Reusing a task does not execute it
              automatically or modify the original
              historical record.
            </p>
          </div>
        </section>
      </Card>

      {/* ==================================
          REUSE CONFIRMATION MODAL
      ================================== */}

      <Modal
        open={confirmationOpen}
        onClose={closeConfirmation}
        title="Reuse Historical Task"
        size="lg"
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={closeConfirmation}
            >
              Cancel
            </Button>

            <Button
              type="button"
              icon={ArrowRight}
              disabled={!canReuse}
              onClick={handleConfirmReuse}
            >
              Continue to Workspace
            </Button>
          </>
        }
      >
        <div className="min-w-0 space-y-5">

          {/* =============================
              CONFIRMATION DESCRIPTION
          ============================= */}

          <p className="text-sm leading-relaxed text-muted">
            The original instructions will be
            transferred to the Task Workspace
            as a new task draft.
          </p>

          {/* =============================
              ACTIVE EXECUTION WARNING
          ============================= */}

          {isExecuting && (
            <ActiveExecutionNotice
              showWorkspaceAction={false}
            />
          )}

          {/* =============================
              ORIGINAL TASK IDENTIFICATION
          ============================= */}

          {taskId && (
            <div
              className="min-w-0 space-y-1
                         rounded-xl border
                         border-border p-3"
            >
              <p className="text-xs font-semibold text-muted">
                Original Task ID
              </p>

              <p className="wrap-anywhere text-xs text-foreground">
                {taskId}
              </p>
            </div>
          )}

          {/* =============================
              ORIGINAL TASK INSTRUCTIONS
          ============================= */}

          <div className="min-w-0 space-y-2">
            <h3 className="text-sm font-medium text-foreground">
              Task Instructions
            </h3>

            <div
              className="scroll-contained
                         max-h-56 min-w-0
                         overflow-y-auto
                         rounded-xl border
                         border-border
                         bg-background p-4"
            >
              <p
                className="whitespace-pre-wrap
                           break-words text-sm
                           leading-relaxed
                           text-foreground
                           [overflow-wrap:anywhere]"
              >
                {prompt || "No instructions available."}
              </p>
            </div>
          </div>

          {/* =============================
              ATTACHMENT CONFIRMATION
          ============================= */}

          <AttachmentRequirementsNotice
            requirements={
              attachmentRequirements
            }
            confirmation={true}
          />

          {/* =============================
              WORKSPACE REPLACEMENT NOTICE
          ============================= */}

          <div
            className="flex min-w-0 items-start
                       gap-2 rounded-lg
                       bg-primary-500/5 p-3"
          >
            <Info
              size={17}
              className="mt-0.5 shrink-0
                         text-primary-500"
              aria-hidden="true"
            />

            <p className="text-xs leading-relaxed text-muted">
              Continuing will replace the current
              Task Workspace inputs and execution
              results.

              Previous execution results, generated
              files and errors will not be transferred.

              The original historical record will
              remain unchanged.

              You must submit the new task manually.
            </p>
          </div>
        </div>
      </Modal>
    </>
  );
}
