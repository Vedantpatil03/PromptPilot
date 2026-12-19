import { useEffect, useRef, useState } from "react";

import { useNavigate } from "react-router-dom";

import toast from "react-hot-toast";

import { Info } from "lucide-react";


// ========================================
// TASK CONTEXT
// ========================================

import { useTaskContext } from "../context/TaskContext";


// ========================================
// DASHBOARD COMPONENTS
// ========================================

import WelcomeSection from "../components/dashboard/WelcomeSection";

import DashboardStats from "../components/dashboard/DashboardStats";

import QuickTask from "../components/dashboard/QuickTask";

import SuggestedPrompts from "../components/dashboard/SuggestedPrompts";

import QuickActions from "../components/dashboard/QuickActions";

import RecentTasks from "../components/dashboard/RecentTasks";

import AgentOverview from "../components/dashboard/AgentOverview";


// ========================================
// UTILITIES
// ========================================

import { MAX_PROMPT_LENGTH } from "../utils/taskValidation";
import { AGENTS_DEMO_MODE, DASHBOARD_DEMO_MODE } from "../config/appConfig";
import { useApiResource } from "../hooks/useApiResource";
import { getLiveAgentCatalog, getConfiguredAgentCatalog } from "../services/agentService";
import { getAllTaskHistory } from "../services/historyService";
import { getHistoryStatistics, sortHistoryTasks } from "../utils/historyUtils";


// ========================================
// INITIAL DASHBOARD STATISTICS
// ========================================

// Dashboard statistics are derived from backend task and agent records.
// No dedicated dashboard endpoint is currently registered.


// ========================================
// DASHBOARD PAGE
// ========================================

export default function Dashboard() {

  // ======================================
  // NAVIGATION AND TASK CONTEXT
  // ======================================

  const navigate = useNavigate();


  const {

    prepareTaskDraft,

    isExecuting,
    taskDataRevision,

  } = useTaskContext();


  // ======================================
  // DASHBOARD STATE
  // ======================================

  const [prompt, setPrompt] = useState("");

  const history = useApiResource(getAllTaskHistory, {
    enabled: !DASHBOARD_DEMO_MODE,
  });
  const catalog = useApiResource(getLiveAgentCatalog, {
    enabled: !AGENTS_DEMO_MODE,
  });

  const wasExecutingRef = useRef(isExecuting);
  const refreshHistory = history.refresh;

  useEffect(() => {
    const wasExecuting = wasExecutingRef.current;
    wasExecutingRef.current = isExecuting;

    if (!DASHBOARD_DEMO_MODE && wasExecuting && !isExecuting) {
      refreshHistory();
    }
  }, [isExecuting, refreshHistory]);

  const seenDeletionRevision = useRef(taskDataRevision);
  useEffect(() => {
    if (seenDeletionRevision.current === taskDataRevision) return;
    seenDeletionRevision.current = taskDataRevision;
    if (!DASHBOARD_DEMO_MODE) refreshHistory();
  }, [taskDataRevision, refreshHistory]);

  const historyStats = history.data === null
    ? null
    : getHistoryStatistics(history.data);

  const stats = {
    totalTasks: historyStats?.totalTasks ?? null,
    completedTasks: historyStats?.completedTasks ?? null,
    generatedFiles: historyStats?.generatedFiles ?? null,
    totalAgents: AGENTS_DEMO_MODE
      ? getConfiguredAgentCatalog().length
      : catalog.data?.length ?? null,
  };

  const recentTasks = history.data === null
    ? null
    : sortHistoryTasks(history.data, "newest").slice(0, 5);

  function handleRefreshDashboard() {
    if (!DASHBOARD_DEMO_MODE) history.refresh();
    if (!AGENTS_DEMO_MODE) catalog.refresh();
  }


  // ======================================
  // HANDLE SUGGESTED PROMPT
  // ======================================

  function handleSuggestedPrompt(selectedPrompt) {

    if (
      typeof selectedPrompt !== "string" ||
      !selectedPrompt.trim()
    ) {
      return;
    }


    if (
      selectedPrompt.length >
      MAX_PROMPT_LENGTH
    ) {

      toast.error(
        "The suggested prompt exceeds the character limit."
      );

      return;

    }


    setPrompt(selectedPrompt);


    document
      .getElementById("quick-task-prompt")
      ?.focus();

  }


  // ======================================
  // HANDLE QUICK TASK SUBMISSION
  // ======================================

  function handleTaskSubmit({

    prompt: taskPrompt,

    file,

  } = {}) {

    const cleanPrompt =
      typeof taskPrompt === "string"
        ? taskPrompt.trim()
        : "";


    // Validate empty instructions.

    if (!cleanPrompt) {

      toast.error(
        "Please describe the task you want to perform."
      );

      return false;

    }


    // Validate prompt length.

    if (
      cleanPrompt.length >
      MAX_PROMPT_LENGTH
    ) {

      toast.error(
        `Task instructions must not exceed ${MAX_PROMPT_LENGTH.toLocaleString()} characters.`
      );

      return false;

    }


    // Prepare the centralized workspace.
    //
    // TaskContext validates the attachment
    // and prevents replacement of an
    // actively executing task.

    const wasPrepared = prepareTaskDraft({

      prompt: cleanPrompt,

      file: file || null,

      selectedTemplate: null,

    });


    // Stop if the task transfer was rejected.
    //
    // Preserve the current Dashboard prompt.
    // Do not navigate or show false success.

    if (!wasPrepared) {

      return false;

    }


    // Display confirmation only after
    // successful workspace preparation.

    toast.success(
      "Task draft prepared successfully."
    );


    // Navigate to the Task Workspace.

    navigate("/tasks");


    return true;

  }


  // ======================================
  // HANDLE QUICK ACTION SELECTION
  // ======================================

  function handleQuickAction(action) {

    if (
      !action ||
      typeof action.path !== "string"
    ) {

      return false;

    }


    // ====================================
    // NAVIGATE TO AI CHAT
    // ====================================

    // Ordinary navigation remains available
    // during active task execution.

    if (action.path === "/chat") {

      navigate("/chat");

      return true;

    }


    // ====================================
    // PREPARE TASK-SPECIFIC INSTRUCTIONS
    // ====================================

    if (action.path === "/tasks") {

      const actionPrompt =
        typeof action.prompt === "string"
          ? action.prompt.trim()
          : "";


      const actionTitle =
        typeof action.title === "string" &&
        action.title.trim()

          ? action.title.trim()

          : "Selected";


      // An action without instructions
      // opens the existing workspace
      // without replacing its state.

      if (!actionPrompt) {

        navigate("/tasks");

        return true;

      }


      // Validate the task-specific prompt.

      if (
        actionPrompt.length >
        MAX_PROMPT_LENGTH
      ) {

        toast.error(
          "The selected task instructions exceed the character limit."
        );

        return false;

      }


      // Prepare the new workspace draft.

      const wasPrepared = prepareTaskDraft({

        prompt: actionPrompt,

        file: null,

        selectedTemplate: null,

      });


      // Do not replace an active execution
      // or navigate after a rejected request.

      if (!wasPrepared) {

        return false;

      }


      toast.success(
        `${actionTitle} task draft prepared.`
      );


      navigate("/tasks");


      return true;

    }


    return false;

  }


  // ======================================
  // DASHBOARD INTERFACE
  // ======================================

  return (

    <div
      className="min-w-0 animate-fade-in
                 space-y-8"
    >

      {/* ================================
          WELCOME SECTION
      ================================ */}

      <WelcomeSection />


      {/* ================================
          WORKSPACE STATISTICS
      ================================ */}

      <DashboardStats

        stats={stats}

        loading={history.loading || catalog.loading}

      />


      {/* Statistics Information */}

      <div
        className="flex min-w-0
                   items-start gap-2
                   rounded-xl border
                   border-border
                   bg-surface px-4 py-3"
      >

        <Info

          size={17}

          className="mt-0.5 shrink-0
                     text-primary-500"

          aria-hidden="true"

        />


        <p
          className="min-w-0 text-xs
                     leading-relaxed
                     text-muted"
        >

          {DASHBOARD_DEMO_MODE
            ? "Task statistics are unavailable in demonstration mode."
            : "Statistics reflect stored task records and registered agents, not real-time service health."}

        </p>
        {!DASHBOARD_DEMO_MODE && (
          <button
            type="button"
            onClick={handleRefreshDashboard}
            disabled={history.loading || catalog.loading}
            className="ml-auto shrink-0 text-xs font-semibold text-primary-600
                       hover:underline disabled:opacity-50 dark:text-primary-400"
          >
            Refresh
          </button>
        )}

      </div>


      {/* ================================
          ACTIVE EXECUTION INFORMATION
      ================================ */}

      {isExecuting && (

        <div

          role="status"

          className="flex min-w-0
                     items-start gap-3
                     rounded-xl border
                     border-primary-500/20
                     bg-primary-500/5 p-4"

        >

          <Info

            size={20}

            className="mt-0.5 shrink-0
                       text-primary-500"

            aria-hidden="true"

          />


          <div className="min-w-0 flex-1">

            <p
              className="text-sm font-semibold
                         text-foreground"
            >

              Task Execution in Progress

            </p>


            <p
              className="mt-1 text-xs
                         leading-relaxed
                         text-muted"
            >

              Your current task continues
              executing while you browse
              the Dashboard.

              You can prepare new instructions,
              but replacing the active task
              is unavailable until execution
              finishes.

            </p>


            <button

              type="button"

              onClick={() =>
                navigate("/tasks")
              }

              className="mt-3 inline-flex
                         items-center rounded-lg
                         px-2 py-1.5
                         text-xs font-semibold
                         text-primary-600
                         hover:bg-primary-500/10
                         dark:text-primary-400"

            >

              View Active Task

            </button>

          </div>

        </div>

      )}


      {/* ================================
          QUICK TASK COMPOSER
      ================================ */}

      <section

        aria-label="Quick task creation"

        className="min-w-0 space-y-4"

      >

        <QuickTask

          prompt={prompt}

          onPromptChange={setPrompt}

          onSubmit={handleTaskSubmit}

          loading={false}

        />


        {/* Suggested Task Prompts */}

        <SuggestedPrompts

          onSelect={handleSuggestedPrompt}

        />

      </section>


      {/* ================================
          QUICK ACTIONS
      ================================ */}

      <QuickActions

        onSelect={handleQuickAction}

      />


      {/* ================================
          RECENT TASKS
      ================================ */}

      <RecentTasks

        tasks={recentTasks}
        loading={history.loading}
        error={history.error}
        onRetry={history.refresh}

      />


      {/* ================================
          AI AGENT OVERVIEW
      ================================ */}

      <AgentOverview

        agents={AGENTS_DEMO_MODE ? null : catalog.data || []}
        loading={catalog.loading}
        error={catalog.error}
        onRetry={catalog.refresh}

      />


      {/* ================================
          DASHBOARD FOOTER
      ================================ */}

      <footer
        className="border-t border-border
                   py-5 text-center"
      >

        <p
          className="text-sm font-medium
                     text-foreground"
        >

          PromptPilot

        </p>


        <p
          className="mt-1 text-xs
                     text-muted"
        >

          AI-Powered Automated Agent Execution

        </p>

      </footer>

    </div>

  );

}
