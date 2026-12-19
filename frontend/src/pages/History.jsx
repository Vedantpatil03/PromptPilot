import {
  useRef,
  useEffect,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

import {
  History as HistoryIcon,
  Plus,
  Info,
  Paperclip,
  ArrowRight,
  RotateCcw,
} from "lucide-react";

import toast from "react-hot-toast";

// ========================================
// HISTORY COMPONENTS
// ========================================

import HistoryStats from "../components/history/HistoryStats";
import HistoryFilters from "../components/history/HistoryFilters";
import HistoryList from "../components/history/HistoryList";
import DeleteTaskModal from "../components/history/DeleteTaskModal";
import { canDeleteStoredTask } from "../services/taskDeletionClient";

// ========================================
// COMMON COMPONENTS
// ========================================

import Button from "../components/common/Button";
import Pagination from "../components/common/Pagination";
import Modal from "../components/common/Modal";

// ========================================
// CUSTOM HOOKS AND CONTEXT
// ========================================

import { useTaskHistory } from "../hooks/useTaskHistory";
import { useTaskContext } from "../context/TaskContext";

import { HISTORY_DEMO_MODE } from "../config/appConfig";
import {
  getLiveTaskHistory,
  getLiveHistoryStatistics,
} from "../services/historyService";

// ========================================
// UTILITIES
// ========================================

import { MAX_PROMPT_LENGTH } from "../utils/taskValidation";

import { isValidTaskId } from "../utils/taskDetailsUtils";

import {
  getHistoricalAttachmentRequirements,
  createHistoricalTemplate,
} from "../utils/historicalTaskUtils";

// ========================================
// DEMONSTRATION MODE NOTICE
// ========================================

function HistoryPreviewNotice() {
  return (
    <div
      className="flex min-w-0 items-start gap-3
                 rounded-xl border
                 border-amber-500/20
                 bg-amber-500/10 p-4
                 text-amber-700
                 dark:text-amber-300"
    >
      <Info
        size={21}
        className="mt-0.5 shrink-0"
        aria-hidden="true"
      />

      <div className="min-w-0 space-y-1">
        <h2 className="text-sm font-semibold">
          Demonstration History
        </h2>

        <p className="text-xs leading-relaxed">
          This page currently displays sample task
          execution records for frontend testing.

          These records are not retrieved from
          MongoDB, and new demonstration tasks
          executed in the Task Workspace are not
          automatically added to this history.

          Live history retrieval will be connected
          during frontend-backend integration.
        </p>
      </div>
    </div>
  );
}

// ========================================
// ACTIVE EXECUTION NOTICE
// ========================================

function ActiveExecutionNotice({
  onOpenWorkspace,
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
          You can continue browsing task history
          and viewing previous execution results.

          Starting a new task or transferring
          historical instructions is unavailable
          until the current execution finishes.
        </p>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          icon={ArrowRight}
          onClick={onOpenWorkspace}
        >
          View Active Task
        </Button>
      </div>
    </div>
  );
}

// ========================================
// REUSE PROMPT CONFIRMATION MODAL
// ========================================

function ReusePromptModal({
  task = null,
  open = false,
  isExecuting = false,
  onClose,
  onConfirm,
}) {
  const prompt =
    typeof task?.prompt === "string"
      ? task.prompt
      : "";

  // Use centralized historical attachment
  // requirements instead of local logic.

  const {
    originalFileName,
    requiresFile,
    acceptedExtensions,
  } = getHistoricalAttachmentRequirements(task);

  const acceptedFormats =
    acceptedExtensions
      .map((extension) =>
        extension.toUpperCase()
      )
      .join(", ");

  const isValidPrompt =
    Boolean(prompt.trim()) &&
    prompt.trim().length <= MAX_PROMPT_LENGTH;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Reuse Task Prompt?"
      size="lg"
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
          >
            Cancel
          </Button>

          <Button
            type="button"
            icon={ArrowRight}
            onClick={onConfirm}
            disabled={!isValidPrompt}
          >
            Continue to Workspace
          </Button>
        </>
      }
    >
      <div className="min-w-0 space-y-4">

        {/* ===============================
            MODAL HEADER
        =============================== */}

        <div className="flex items-start gap-3">
          <div
            className="flex h-10 w-10 shrink-0
                       items-center justify-center
                       rounded-xl bg-primary-500/10
                       text-primary-500"
          >
            <RotateCcw
              size={20}
              aria-hidden="true"
            />
          </div>

          <div className="min-w-0 space-y-1">
            <h3 className="font-semibold text-foreground">
              Prepare a New Task
            </h3>

            <p className="text-sm leading-relaxed text-muted">
              The original instructions will be
              transferred to the Task Workspace.

              You can review or modify them before
              starting a new execution.
            </p>
          </div>
        </div>

        {/* ===============================
            ACTIVE EXECUTION WARNING
        =============================== */}

        {isExecuting && (
          <div
            role="status"
            className="flex min-w-0 items-start
                       gap-2 rounded-xl border
                       border-amber-500/20
                       bg-amber-500/10 p-3"
          >
            <Info
              size={18}
              className="mt-0.5 shrink-0
                         text-amber-500"
              aria-hidden="true"
            />

            <div className="min-w-0 space-y-1">
              <p
                className="text-sm font-semibold
                           text-amber-700
                           dark:text-amber-300"
              >
                Another Task Is Executing
              </p>

              <p className="text-xs leading-relaxed text-muted">
                You can review these instructions,
                but the current workspace cannot
                be replaced until execution finishes.
              </p>
            </div>
          </div>
        )}

        {/* ===============================
            ORIGINAL TASK IDENTIFICATION
        =============================== */}

        {task?.task_id && (
          <div
            className="min-w-0 space-y-1
                       rounded-xl border
                       border-border p-3"
          >
            <p className="text-xs font-semibold text-muted">
              Original Task ID
            </p>

            <p className="wrap-anywhere text-xs text-foreground">
              {task.task_id}
            </p>
          </div>
        )}

        {/* ===============================
            ORIGINAL PROMPT PREVIEW
        =============================== */}

        <div
          className="min-w-0 space-y-2
                     rounded-xl border border-border
                     bg-background/50 p-4"
        >
          <p className="text-xs font-semibold text-muted">
            Original Task Instructions
          </p>

          <div
            className="max-h-48 overflow-y-auto
                       whitespace-pre-wrap break-words
                       text-sm leading-relaxed
                       text-foreground
                       [overflow-wrap:anywhere]"
          >
            {prompt || "No instructions available."}
          </div>
        </div>

        {/* ===============================
            ORIGINAL ATTACHMENT WARNING
        =============================== */}

        {requiresFile && (
          <div
            className="flex min-w-0 items-start gap-3
                       rounded-xl border
                       border-amber-500/20
                       bg-amber-500/10 p-3
                       text-amber-700
                       dark:text-amber-300"
          >
            <Paperclip
              size={18}
              className="mt-0.5 shrink-0"
              aria-hidden="true"
            />

            <div className="min-w-0 space-y-1">
              <p className="text-sm font-semibold">
                Attachment Required
              </p>

              <p className="wrap-anywhere text-xs">
                Original file: {originalFileName}
              </p>

              <p className="text-xs">
                Accepted formats: {acceptedFormats}
              </p>

              <p className="text-xs leading-relaxed">
                The original file cannot be restored
                automatically. Select a new compatible
                attachment before executing the task.
              </p>
            </div>
          </div>
        )}

        {/* ===============================
            EXECUTION CLARIFICATION
        =============================== */}

        <div
          className="flex items-start gap-2
                     rounded-lg bg-surface-hover p-3"
        >
          <Info
            size={16}
            className="mt-0.5 shrink-0 text-muted"
            aria-hidden="true"
          />

          <p className="text-xs leading-relaxed text-muted">
            Continuing will prepare a new task draft
            and replace the current workspace inputs
            and execution results.

            Previous execution results will not be
            reused, and no task will execute
            automatically.

            Existing historical records will not
            be modified or deleted.
          </p>
        </div>
      </div>
    </Modal>
  );
}

// ========================================
// MAIN TASK HISTORY PAGE
// ========================================

export default function History() {
  // ======================================
  // NAVIGATION AND CONTEXT
  // ======================================

  const navigate = useNavigate();

  const {
    prepareTaskDraft,
    startNewTask,
    isExecuting,
    deleteStoredTask,
    deletingTaskId,
    taskDataRevision,
  } = useTaskContext();

  // ======================================
  // HISTORY STATE MANAGEMENT
  // ======================================

  const history = useTaskHistory({
    requestHistory: HISTORY_DEMO_MODE ? undefined : getLiveTaskHistory,
    requestStatistics: HISTORY_DEMO_MODE ? undefined : getLiveHistoryStatistics,
  });

  // Refresh stored records if a workspace execution completes while
  // the user is viewing History.
  const wasExecutingRef = useRef(isExecuting);
  const refreshHistory = history.refreshHistory;

  useEffect(() => {
    const wasExecuting = wasExecutingRef.current;
    wasExecutingRef.current = isExecuting;

    if (!HISTORY_DEMO_MODE && wasExecuting && !isExecuting) {
      refreshHistory();
    }
  }, [isExecuting, refreshHistory]);

  const seenDeletionRevision = useRef(taskDataRevision);
  useEffect(() => {
    if (seenDeletionRevision.current === taskDataRevision) return;
    seenDeletionRevision.current = taskDataRevision;
    if (!HISTORY_DEMO_MODE) refreshHistory({ resetPage: true });
  }, [taskDataRevision, refreshHistory]);

  // ======================================
  // LOCAL PAGE STATE
  // ======================================

  const [selectedTask, setSelectedTask] =
    useState(null);

  const [showReuseModal, setShowReuseModal] =
    useState(false);

  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const [deleteError, setDeleteError] = useState(null);
  const deletionSubmittingRef = useRef(false);
  const historyMountedRef = useRef(false);
  useEffect(() => {
    historyMountedRef.current = true;
    return () => { historyMountedRef.current = false; };
  }, []);

  // ======================================
  // SCROLL REFERENCES
  // ======================================

  const resultsRef = useRef(null);

  const scrollAfterPageChangeRef =
    useRef(false);

  // ======================================
  // DERIVED PAGE STATE
  // ======================================

  const isHistoryBusy =
    Boolean(
      history.isLoading ||
      history.isSearching
    );

  const hasActiveFilters =
    Boolean(
      typeof history.search === "string" &&
      history.search.trim()
    ) ||
    history.status !== "all";

  // ======================================
  // SCROLL TO RESULTS AFTER PAGE CHANGE
  // ======================================

  useEffect(() => {
    if (
      !scrollAfterPageChangeRef.current ||
      isHistoryBusy
    ) {
      return;
    }

    scrollAfterPageChangeRef.current = false;

    if (history.error) {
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
    isHistoryBusy,
    history.pagination?.page,
    history.error,
  ]);

  // ======================================
  // CONFIRM PERMANENT TASK DELETION
  // ======================================

  function handleOpenDeleteModal(task) {
    if (HISTORY_DEMO_MODE || isExecuting || deletingTaskId ||
        deletionSubmittingRef.current || isHistoryBusy ||
        !canDeleteStoredTask(task)) return;
    setDeleteError(null);
    setDeleteCandidate(task);
  }

  function handleCloseDeleteModal() {
    if (deletingTaskId || deletionSubmittingRef.current) return;
    setDeleteCandidate(null);
    setDeleteError(null);
  }

  async function handleConfirmDeleteTask() {
    if (!canDeleteStoredTask(deleteCandidate) || isExecuting ||
        deletingTaskId || deletionSubmittingRef.current) return;

    deletionSubmittingRef.current = true;
    setDeleteError(null);
    try {
      await deleteStoredTask(deleteCandidate.task_id);
      // Both a confirmed deletion and an unavailable record invalidate
      // the history. Only the former is reported as a successful deletion.
      if (historyMountedRef.current) {
        setDeleteCandidate(null);
      }
    } catch (failure) {
      if (historyMountedRef.current && failure?.name !== "AbortError") {
        setDeleteError(failure?.message || "Unable to delete the task. Please retry.");
      }
    } finally {
      deletionSubmittingRef.current = false;
    }
  }

  // ======================================
  // CREATE NEW TASK
  // ======================================

  function handleCreateTask() {
    const wasStarted =
      startNewTask();

    // TaskContext protects active execution.

    if (!wasStarted) {
      return false;
    }

    handleCloseReuseModal();

    navigate("/tasks");

    return true;
  }

  // ======================================
  // OPEN EXISTING WORKSPACE
  // ======================================

  function handleOpenWorkspace() {
    // Preserve the current workspace.

    navigate("/tasks");
  }

  // ======================================
  // VIEW TASK DETAILS
  // ======================================

  function handleViewDetails(task) {
    const taskId =
      typeof task?.task_id === "string"
        ? task.task_id.trim()
        : "";

    if (!isValidTaskId(taskId)) {
      toast.error(
        "Task details are unavailable."
      );

      return false;
    }

    navigate(
      `/history/${encodeURIComponent(taskId)}`
    );

    return true;
  }

  // ======================================
  // OPEN REUSE PROMPT MODAL
  // ======================================

  function handleReusePrompt(task) {
    const taskId =
      typeof task?.task_id === "string"
        ? task.task_id.trim()
        : "";

    const prompt =
      typeof task?.prompt === "string"
        ? task.prompt.trim()
        : "";

    if (!isValidTaskId(taskId)) {
      toast.error(
        "The selected task record is invalid."
      );

      return false;
    }

    if (!prompt) {
      toast.error(
        "This task does not contain reusable instructions."
      );

      return false;
    }

    if (prompt.length > MAX_PROMPT_LENGTH) {
      toast.error(
        `This prompt exceeds the ${MAX_PROMPT_LENGTH} character limit.`
      );

      return false;
    }

    // Allow historical prompt review
    // even during active execution.

    setSelectedTask(task);

    setShowReuseModal(true);

    return true;
  }

  // ======================================
  // CLOSE REUSE PROMPT MODAL
  // ======================================

  function handleCloseReuseModal() {
    setShowReuseModal(false);

    setSelectedTask(null);
  }

  // ======================================
  // CONFIRM HISTORICAL PROMPT REUSE
  // ======================================

  function handleConfirmReusePrompt() {
    if (!selectedTask) {
      return false;
    }

    const taskId =
      typeof selectedTask.task_id === "string"
        ? selectedTask.task_id.trim()
        : "";

    const prompt =
      typeof selectedTask.prompt === "string"
        ? selectedTask.prompt.trim()
        : "";

    if (
      !isValidTaskId(taskId) ||
      !prompt ||
      prompt.length > MAX_PROMPT_LENGTH
    ) {
      toast.error(
        "Unable to prepare this task prompt."
      );

      return false;
    }

    // ====================================
    // CREATE HISTORY-SPECIFIC TEMPLATE
    // ====================================

    // Use the shared historical utility.
    // Preserve historical identification
    // even when no attachment is required.

    const selectedTemplate =
      createHistoricalTemplate(
        selectedTask,
        prompt
      );

    // ====================================
    // PREPARE CENTRALIZED WORKSPACE
    // ====================================

    // Original uploaded files and execution
    // results must not be reused.

    const wasPrepared = prepareTaskDraft({
      prompt,
      file: null,
      selectedTemplate,
    });

    // ====================================
    // HANDLE REJECTED TRANSFER
    // ====================================

    if (!wasPrepared) {
      // Keep the confirmation modal open.
      // TaskContext displays the reason
      // for the rejected transfer.

      return false;
    }

    // ====================================
    // HANDLE SUCCESSFUL TRANSFER
    // ====================================

    handleCloseReuseModal();

    navigate("/tasks");

    if (selectedTemplate.requiresFile) {
      toast.success(
        "Historical task prepared. Please select the required attachment."
      );
    } else {
      toast.success(
        "Previous task prompt prepared successfully."
      );
    }

    return true;
  }

  // ======================================
  // HANDLE PAGINATION
  // ======================================

  function handlePageChange(nextPage) {
    if (
      isHistoryBusy ||
      history.error ||
      !Number.isInteger(nextPage) ||
      nextPage < 1 ||
      nextPage === history.pagination?.page
    ) {
      return;
    }

    if (
      Number.isInteger(
        history.pagination?.totalPages
      ) &&
      nextPage > history.pagination.totalPages
    ) {
      return;
    }

    scrollAfterPageChangeRef.current = true;

    history.setPage(nextPage);
  }

  // ======================================
  // RENDER COMPLETE HISTORY PAGE
  // ======================================

  return (
    <section className="min-w-0 space-y-6">

      {/* ===============================
          PAGE HEADER
      =============================== */}

      <div
        className="flex min-w-0 flex-col gap-4
                   sm:flex-row sm:items-center
                   sm:justify-between"
      >
        <div className="flex min-w-0 items-start gap-3">
          <div
            className="flex h-12 w-12 shrink-0
                       items-center justify-center
                       rounded-2xl bg-primary-500/10
                       text-primary-500"
          >
            <HistoryIcon
              size={25}
              aria-hidden="true"
            />
          </div>

          <div className="min-w-0 space-y-1">
            <h1 className="page-title">
              Task History
            </h1>

            <p className="page-description">
              Review previous task executions,
              explore their outcomes and reuse
              your task instructions.
            </p>
          </div>
        </div>

        <Button
          type="button"
          icon={Plus}
          onClick={handleCreateTask}
          className="shrink-0"
        >
          New Task
        </Button>
      </div>

      {/* ===============================
          HISTORY MODE NOTICE
      =============================== */}

      {HISTORY_DEMO_MODE ? (
        <HistoryPreviewNotice />
      ) : (
        <div
          className="flex min-w-0 items-start gap-3 rounded-xl border
                     border-primary-500/20 bg-primary-500/5 p-4"
        >
          <Info
            size={21}
            className="mt-0.5 shrink-0 text-primary-500"
            aria-hidden="true"
          />
          <div className="min-w-0 space-y-1">
            <h2 className="text-sm font-semibold text-foreground">
              Live Task History
            </h2>
            <p className="text-xs leading-relaxed text-muted">
              Records are retrieved from the backend database.
              Use Refresh to retrieve the latest stored tasks.
            </p>
          </div>
        </div>
      )}

      {/* ===============================
          ACTIVE EXECUTION NOTICE
      =============================== */}

      {isExecuting && (
        <ActiveExecutionNotice
          onOpenWorkspace={handleOpenWorkspace}
        />
      )}

      {/* ===============================
          HISTORY STATISTICS
      =============================== */}

      <HistoryStats
        statistics={history.statistics}
        loading={history.isStatisticsLoading}
        error={history.statisticsError}
        onRetry={
          history.retryStatistics ||
          history.retryHistory
        }
        demoMode={HISTORY_DEMO_MODE}
      />

      {/* ===============================
          SEARCH AND FILTERS
      =============================== */}

      <HistoryFilters
        search={history.search}
        status={history.status}
        sort={history.sort}
        pageSize={history.pageSize}
        isLoading={history.isLoading}
        isSearching={history.isSearching}
        onSearchChange={history.setSearch}
        onStatusChange={history.setStatus}
        onSortChange={history.setSort}
        onPageSizeChange={history.setPageSize}
        onClearFilters={history.clearFilters}
        onRefresh={history.refreshHistory}
      />

      {/* ===============================
          TASK HISTORY RECORDS
      =============================== */}

      <div
        ref={resultsRef}
        className="min-w-0 space-y-5 scroll-mt-4"
      >
        <HistoryList
          tasks={history.tasks}
          pagination={history.pagination}
          loading={history.isLoading}
          isSearching={history.isSearching}
          error={history.error}
          hasFilters={hasActiveFilters}
          onRetry={history.retryHistory}
          onClearFilters={history.clearFilters}
          onCreateTask={handleCreateTask}
          onViewDetails={handleViewDetails}
          onReusePrompt={handleReusePrompt}
          onDeleteTask={HISTORY_DEMO_MODE ? undefined : handleOpenDeleteModal}
          deleteDisabled={isExecuting || Boolean(deletingTaskId)}
        />

        {/* =============================
            PAGINATION
        ============================= */}

        {!history.error && (
          <Pagination
            pagination={history.pagination}
            onPageChange={handlePageChange}
            loading={isHistoryBusy}
            itemLabel="tasks"
            showWhenSinglePage={true}
          />
        )}
      </div>

      {/* ===============================
          PAGE FOOTER
      =============================== */}

      <div
        className="border-t border-border pt-4
                   text-center text-xs
                   leading-relaxed text-muted"
      >
        Task history helps you review previous
        workflows, understand execution outcomes
        and prepare new tasks using existing
        instructions.

        Always verify important generated results
        before using them.
      </div>

      {/* ===============================
          REUSE PROMPT MODAL
      =============================== */}

      <DeleteTaskModal
        task={deleteCandidate}
        busy={Boolean(deletingTaskId)}
        blocked={isExecuting}
        error={deleteError}
        onClose={handleCloseDeleteModal}
        onConfirm={handleConfirmDeleteTask}
      />

      <ReusePromptModal
        task={selectedTask}
        open={showReuseModal}
        isExecuting={isExecuting}
        onClose={handleCloseReuseModal}
        onConfirm={handleConfirmReusePrompt}
      />
    </section>
  );
}
