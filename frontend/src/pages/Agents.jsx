import { useMemo, useState } from "react";

import { useNavigate } from "react-router-dom";

import {
  Bot,
  BrainCircuit,
  Workflow,
  Lightbulb,
  Search,
  X,
  Info,
  Filter,
  ArrowRight,
  Layers,
} from "lucide-react";

import toast from "react-hot-toast";


// ========================================
// AGENT COMPONENTS
// ========================================

import AgentCard from "../components/agents/AgentCard";

import AgentDetails from "../components/agents/AgentDetails";


// ========================================
// COMMON COMPONENTS
// ========================================

import Card from "../components/common/Card";

import Button from "../components/common/Button";

import EmptyState from "../components/common/EmptyState";
import ErrorMessage from "../components/common/ErrorMessage";

import { AGENTS_DEMO_MODE } from "../config/appConfig";
import { useApiResource } from "../hooks/useApiResource";
import {
  getLiveAgentCatalog,
  getConfiguredAgentCatalog,
} from "../services/agentService";


// ========================================
// CONTEXT
// ========================================

import { useTaskContext } from "../context/TaskContext";


// ========================================
// AGENT CONFIGURATION AND UTILITIES
// ========================================

import {
  getAgentStatistics,
  searchAgents,
} from "../utils/agentConfig";

import { MAX_PROMPT_LENGTH } from "../utils/taskValidation";


// ========================================
// CATEGORY FILTER CONFIGURATION
// ========================================

const CATEGORY_FILTERS = [
  {
    id: "all",
    label: "All Agents",
    icon: Layers,
  },
  {
    id: "planning",
    label: "Planning",
    icon: BrainCircuit,
  },
  {
    id: "execution",
    label: "Execution",
    icon: Workflow,
  },
];


// ========================================
// AGENT STATISTICS CARD
// ========================================

function AgentStatCard({
  title,
  value,
  icon: Icon,
  color,
  background,
  description,
}) {

  return (

    <Card className="h-full min-w-0">

      <div className="flex flex-col gap-4">

        <div
          className={`flex h-11 w-11
                      shrink-0 items-center
                      justify-center
                      rounded-xl
                      ${background}
                      ${color}`}
        >

          <Icon
            size={23}
            aria-hidden="true"
          />

        </div>


        <div className="min-w-0 space-y-1">

          <p className="text-sm text-muted">

            {title}

          </p>


          <p
            className="text-3xl font-bold
                       tabular-nums
                       text-foreground"
          >

            {value}

          </p>


          <p
            className="text-xs leading-relaxed
                       text-muted"
          >

            {description}

          </p>

        </div>

      </div>

    </Card>

  );

}


// ========================================
// AGENT CATALOG STATISTICS
// ========================================

function AgentStatistics({ statistics }) {

  const statCards = [

    {
      title: "Total Agents",
      value: statistics.totalAgents,
      icon: Bot,
      color: "text-indigo-500",
      background: "bg-indigo-500/10",
      description: "Registered agent catalog",
    },

    {
      title: "Planning Agents",
      value: statistics.planningAgents,
      icon: BrainCircuit,
      color: "text-purple-500",
      background: "bg-purple-500/10",
      description: "Workflow coordination",
    },

    {
      title: "Execution Agents",
      value: statistics.executionAgents,
      icon: Workflow,
      color: "text-green-500",
      background: "bg-green-500/10",
      description: "Specialized task operations",
    },

    {
      title: "Suggested Prompts",
      value: statistics.totalSuggestedPrompts,
      icon: Lightbulb,
      color: "text-amber-500",
      background: "bg-amber-500/10",
      description: "Ready-to-use task examples",
    },

  ];


  return (

    <div
      className="grid min-w-0 grid-cols-2
                 gap-3 sm:gap-4
                 xl:grid-cols-4"
    >

      {statCards.map((stat) => (

        <AgentStatCard

          key={stat.title}

          {...stat}

        />

      ))}

    </div>

  );

}


// ========================================
// FRONTEND PREVIEW NOTICE
// ========================================

function PreviewNotice() {

  return (

    <div
      className="flex min-w-0 items-start
                 gap-3 rounded-xl border
                 border-amber-500/20
                 bg-amber-500/5 p-4"
    >

      <Info

        size={20}

        className="mt-0.5 shrink-0
                   text-amber-500"

        aria-hidden="true"

      />


      <div className="min-w-0 space-y-1">

        <p
          className="text-sm font-semibold
                     text-amber-600
                     dark:text-amber-400"
        >

          Frontend Preview Mode

        </p>


        <p
          className="text-sm leading-relaxed
                     text-muted"
        >

          Agent information is loaded from local configuration.
          Availability is not verified against the backend.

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

        <p
          className="text-sm font-semibold
                     text-foreground"
        >

          Task Execution in Progress

        </p>


        <p
          className="text-xs leading-relaxed
                     text-muted"
        >

          You can continue exploring AI agents,
          viewing their capabilities and copying
          suggested prompts.

          Transferring a suggested prompt to
          the Task Workspace is unavailable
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
// SEARCH AND CATEGORY FILTERS
// ========================================

function AgentFilters({

  query,

  category,

  statistics,

  onQueryChange,

  onCategoryChange,

  onClearFilters,

}) {

  const categoryCounts = {

    all: statistics.totalAgents,

    planning: statistics.planningAgents,

    execution: statistics.executionAgents,

  };


  const hasFilters =
    Boolean(query.trim()) ||
    category !== "all";


  return (

    <Card

      title="Explore Agents"

      description="Search and filter the configured AI agent catalog."

      icon={Filter}

    >

      <div className="min-w-0 space-y-4">

        {/* ===============================
            SEARCH INPUT
        =============================== */}

        <div className="space-y-2">

          <label

            htmlFor="agent-search"

            className="field-label"

          >

            Search Agents

          </label>


          <div className="relative min-w-0">

            <Search

              size={19}

              className="pointer-events-none
                         absolute left-3
                         top-1/2
                         -translate-y-1/2
                         text-muted"

              aria-hidden="true"

            />


            <input

              id="agent-search"

              type="search"

              value={query}

              onChange={(event) =>
                onQueryChange(
                  event.target.value
                )
              }

              placeholder="Search agents, capabilities, PDF, Excel..."

              className="input-field w-full
                         !pl-10 !pr-10
                         [&::-webkit-search-cancel-button]:hidden"

            />


            {query && (

              <button

                type="button"

                onClick={() =>
                  onQueryChange("")
                }

                aria-label="Clear agent search"

                className="absolute right-3
                           top-1/2
                           -translate-y-1/2
                           rounded-md p-1
                           text-muted
                           hover:bg-surface-hover
                           hover:text-foreground"

              >

                <X

                  size={17}

                  aria-hidden="true"

                />

              </button>

            )}

          </div>

        </div>


        {/* ===============================
            CATEGORY FILTERS
        =============================== */}

        <div

          className="flex min-w-0 flex-wrap
                     items-center gap-2"

          role="group"

          aria-label="Filter agents by category"

        >

          {CATEGORY_FILTERS.map((filter) => {

            const FilterIcon = filter.icon;


            const isActive =
              category === filter.id;


            return (

              <button

                key={filter.id}

                type="button"

                aria-pressed={isActive}

                onClick={() =>
                  onCategoryChange(filter.id)
                }

                className={`inline-flex
                            max-w-full
                            items-center
                            gap-2 rounded-lg
                            border px-3 py-2
                            text-xs font-medium
                            transition-colors
                            motion-reduce:transition-none
                  ${
                    isActive

                      ? "border-primary-500/30 bg-primary-500/10 text-primary-600 dark:text-primary-400"

                      : "border-border bg-background text-muted hover:bg-surface-hover hover:text-foreground"
                  }`}

              >

                <FilterIcon

                  size={15}

                  className="shrink-0"

                  aria-hidden="true"

                />


                <span>

                  {filter.label}

                </span>


                <span
                  className="rounded-md
                             bg-surface-hover
                             px-1.5 py-0.5
                             tabular-nums"
                >

                  {categoryCounts[filter.id]}

                </span>

              </button>

            );

          })}


          {hasFilters && (

            <Button

              type="button"

              variant="ghost"

              size="sm"

              icon={X}

              onClick={onClearFilters}

            >

              Clear Filters

            </Button>

          )}

        </div>

      </div>

    </Card>

  );

}


// ========================================
// WORKFLOW EXPLANATION
// ========================================

function AgentWorkflowInformation({

  onOpenWorkspace,

}) {

  const workflowSteps = [

    {
      number: 1,

      title: "Describe Your Task",

      description:
        "Provide instructions and attach supported files when required.",

      icon: Lightbulb,

      color: "text-indigo-500",

      background: "bg-indigo-500/10",
    },

    {
      number: 2,

      title: "Plan the Workflow",

      description:
        "The Planning Agent determines the required operations and suitable agents.",

      icon: BrainCircuit,

      color: "text-purple-500",

      background: "bg-purple-500/10",
    },

    {
      number: 3,

      title: "Execute Operations",

      description:
        "Specialized agents perform the planned operations and prepare results.",

      icon: Workflow,

      color: "text-green-500",

      background: "bg-green-500/10",
    },

  ];


  return (

    <Card

      title="How Agents Work Together"

      description="The intended PromptPilot multi-agent execution workflow."

      icon={Workflow}

    >

      <div className="space-y-5">

        <div
          className="grid min-w-0
                     grid-cols-1 gap-4
                     md:grid-cols-3"
        >

          {workflowSteps.map((step) => {

            const StepIcon = step.icon;


            return (

              <div

                key={step.number}

                className="min-w-0 space-y-3
                           rounded-xl border
                           border-border
                           bg-background/50
                           p-4"

              >

                <div
                  className={`flex h-10 w-10
                              items-center
                              justify-center
                              rounded-lg
                              ${step.background}
                              ${step.color}`}
                >

                  <StepIcon

                    size={21}

                    aria-hidden="true"

                  />

                </div>


                <h3
                  className="text-sm
                             font-semibold
                             text-foreground"
                >

                  {step.number}. {step.title}

                </h3>


                <p
                  className="text-xs
                             leading-relaxed
                             text-muted"
                >

                  {step.description}

                </p>

              </div>

            );

          })}

        </div>


        <div
          className="flex flex-col gap-3
                     border-t border-border
                     pt-4 sm:flex-row
                     sm:items-center
                     sm:justify-between"
        >

          <p
            className="text-xs leading-relaxed
                       text-muted"
          >

            Selecting an agent's suggested
            prompt does not force that agent
            to execute.

            The planning workflow determines
            the actual agent sequence.

          </p>


          <Button

            type="button"

            variant="primary"

            icon={ArrowRight}

            onClick={onOpenWorkspace}

            className="shrink-0"

          >

            Open Task Workspace

          </Button>

        </div>

      </div>

    </Card>

  );

}


// ========================================
// MAIN AI AGENTS PAGE
// ========================================

export default function Agents() {

  // ======================================
  // NAVIGATION AND TASK CONTEXT
  // ======================================

  const navigate = useNavigate();


  const {

    prepareTaskDraft,

    startNewTask,

    isExecuting,

  } = useTaskContext();


  // ======================================
  // PAGE STATE
  // ======================================

  const [query, setQuery] = useState("");


  const [category, setCategory] =
    useState("all");


  const [selectedAgent, setSelectedAgent] =
    useState(null);


  const [initialTab, setInitialTab] =
    useState("overview");


  const [showDetails, setShowDetails] =
    useState(false);


  // ======================================
  // CATALOG STATISTICS
  // ======================================

  const catalog = useApiResource(getLiveAgentCatalog, {
    enabled: !AGENTS_DEMO_MODE,
  });

  const agents = useMemo(
    () => AGENTS_DEMO_MODE
      ? getConfiguredAgentCatalog()
      : catalog.data || [],
    [catalog.data]
  );

  const statistics = useMemo(
    () => getAgentStatistics(agents),
    [agents]
  );

  const catalogReady =
    AGENTS_DEMO_MODE || (!catalog.loading && !catalog.error && catalog.data !== null);


  // ======================================
  // SEARCH AND FILTER AGENTS
  // ======================================

  const filteredAgents = useMemo(

    () => searchAgents(query, category, agents),

    [query, category, agents]

  );


  // ======================================
  // CLEAR FILTERS
  // ======================================

  function handleClearFilters() {

    setQuery("");

    setCategory("all");

  }


  // ======================================
  // VIEW AGENT DETAILS
  // ======================================

  function handleViewDetails(agent) {

    if (!agent) {
      return;
    }


    setSelectedAgent(agent);

    setInitialTab("overview");

    setShowDetails(true);

  }


  // ======================================
  // EXPLORE SUGGESTED PROMPTS
  // ======================================

  function handleUseAgent(agent) {

    if (!agent) {
      return;
    }


    // Exploring suggested prompts remains
    // available during active execution.

    setSelectedAgent(agent);

    setInitialTab("prompts");

    setShowDetails(true);

  }


  // ======================================
  // CLOSE AGENT DETAILS
  // ======================================

  function handleCloseDetails() {

    setShowDetails(false);

  }


  // ======================================
  // TRANSFER SELECTED PROMPT
  // ======================================

  function handleUsePrompt(suggestion) {

    // ====================================
    // VALIDATE SUGGESTED PROMPT
    // ====================================

    if (
      !suggestion ||
      typeof suggestion.prompt !== "string" ||
      !suggestion.prompt.trim()
    ) {

      toast.error(
        "The selected prompt is unavailable."
      );

      return false;

    }


    const cleanPrompt =
      suggestion.prompt.trim();


    if (
      cleanPrompt.length >
      MAX_PROMPT_LENGTH
    ) {

      toast.error(
        `The suggested prompt exceeds the ${MAX_PROMPT_LENGTH.toLocaleString()} character limit.`
      );

      return false;

    }


    // ====================================
    // VALIDATE PROMPT IDENTIFIER
    // ====================================

    const promptId =
      typeof suggestion.promptId === "string"
        ? suggestion.promptId.trim()
        : "";


    if (!promptId) {

      toast.error(
        "The selected prompt configuration is invalid."
      );

      return false;

    }


    // ====================================
    // NORMALIZE ATTACHMENT REQUIREMENTS
    // ====================================

    const acceptedExtensions =

      Array.isArray(
        suggestion.acceptedExtensions
      )

        ? [
            ...new Set(
              suggestion.acceptedExtensions

                .filter(
                  (extension) =>
                    typeof extension === "string"
                )

                .map(
                  (extension) =>
                    extension
                      .trim()
                      .toLowerCase()
                )

                .filter(Boolean)
            ),
          ]

        : [];


    const requiresFile =
      Boolean(suggestion.requiresFile);


    // ====================================
    // PREPARE AGENT TEMPLATE METADATA
    // ====================================

    const template = {

      id: `agent-${promptId}`,

      title:
        typeof suggestion.title === "string" &&
        suggestion.title.trim()

          ? suggestion.title.trim()

          : "Suggested Agent Task",


      prompt: cleanPrompt,


      requiresFile,


      acceptedExtensions,


      fileLabel: requiresFile

        ? `Required attachment: ${
            acceptedExtensions

              .map((extension) =>
                extension.toUpperCase()
              )

              .join(", ") ||

            "Supported file"
          }`

        : "No attachment required",


      source: "agent",


      agentId: suggestion.agentId,


      agentName: suggestion.agentName,

    };


    // ====================================
    // PREPARE CENTRALIZED WORKSPACE
    // ====================================

    // TaskContext prevents replacement of
    // an actively executing task.
    //
    // Only prepare the draft.
    // Never execute automatically.

    const wasPrepared = prepareTaskDraft({

      prompt: cleanPrompt,

      file: null,

      selectedTemplate: template,

    });


    // ====================================
    // HANDLE REJECTED TRANSFER
    // ====================================

    if (!wasPrepared) {

      // Preserve the current modal,
      // selected agent and prompt tab.
      //
      // TaskContext handles the rejection
      // notification.

      return false;

    }


    // ====================================
    // HANDLE SUCCESSFUL TRANSFER
    // ====================================

    setShowDetails(false);


    navigate("/tasks");


    if (template.requiresFile) {

      toast.success(
        "Task prepared. Attach the required file before execution."
      );

    } else {

      toast.success(
        "Suggested task prepared in Task Workspace."
      );

    }


    return true;

  }


  // ======================================
  // START A NEW TASK
  // ======================================

  function handleNewTask() {

    const wasStarted =
      startNewTask();


    if (!wasStarted) {

      return false;

    }


    setShowDetails(false);


    navigate("/tasks");


    return true;

  }


  // ======================================
  // OPEN EXISTING TASK WORKSPACE
  // ======================================

  function handleOpenWorkspace() {

    // Ordinary navigation must not clear
    // existing instructions, attachments,
    // templates or execution results.

    navigate("/tasks");

  }


  // ======================================
  // PAGE INTERFACE
  // ======================================

  return (

    <section
      className="min-w-0 space-y-6
                 animate-fade-in
                 motion-reduce:animate-none"
    >

      {/* ================================
          PAGE HEADER
      ================================ */}

      <div
        className="flex min-w-0 flex-col
                   gap-4 sm:flex-row
                   sm:items-center
                   sm:justify-between"
      >

        <div className="min-w-0 space-y-2">

          <h1 className="page-title">

            AI Agents

          </h1>


          <p className="page-description">

            Explore specialized AI agents,
            discover their capabilities and
            prepare intelligent automated tasks.

          </p>

        </div>


        <Button

          type="button"

          variant="primary"

          icon={ArrowRight}

          onClick={handleNewTask}

          className="shrink-0"

        >

          New Task

        </Button>

      </div>


      {/* ================================
          PREVIEW MODE NOTICE
      ================================ */}

      {AGENTS_DEMO_MODE ? (
        <PreviewNotice />
      ) : (
        <Card className="border-primary-500/20">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="flex min-w-0 items-start gap-3">
              <Info size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-primary-500" />
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-semibold text-foreground">Live Agent Catalog</p>
                <p className="text-xs leading-relaxed text-muted">
                  Agent descriptions, capabilities and availability come from the
                  backend. Availability is not a real-time health check.
                  Suggested prompts are local workflow guidance.
                </p>
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={catalog.refresh} disabled={catalog.loading}>
              Refresh
            </Button>
          </div>
        </Card>
      )}


      {/* ================================
          ACTIVE EXECUTION INFORMATION
      ================================ */}

      {isExecuting && (

        <ActiveExecutionNotice

          onOpenWorkspace={
            handleOpenWorkspace
          }

        />

      )}


      {/* ================================
          AGENT STATISTICS
      ================================ */}

      {!catalogReady && (
        catalog.error ? (
          <ErrorMessage
            title="Unable to load agent catalog"
            message={catalog.error}
            onRetry={catalog.refresh}
          />
        ) : (
          <Card>
            <p role="status" aria-live="polite" className="text-sm text-muted">
              Loading AI agent catalog...
            </p>
          </Card>
        )
      )}

      {catalogReady && (
        <>

      <AgentStatistics statistics={statistics} />


      {/* ================================
          SEARCH AND CATEGORY FILTERS
      ================================ */}

      <AgentFilters

        query={query}

        category={category}

        statistics={statistics}

        onQueryChange={setQuery}

        onCategoryChange={setCategory}

        onClearFilters={handleClearFilters}

      />


      {/* ================================
          AGENT CATALOG
      ================================ */}

      <section

        className="min-w-0 space-y-4"

        aria-label="AI agent catalog"

      >

        <div
          className="flex flex-wrap
                     items-center
                     justify-between gap-2"
        >

          <h2
            className="text-lg font-semibold
                       text-foreground"
          >

            Agent Catalog

          </h2>


          <p

            role="status"

            aria-live="polite"

            className="text-sm text-muted"

          >

            Showing {filteredAgents.length} of{" "}
            {statistics.totalAgents} agents

          </p>

        </div>


        {filteredAgents.length > 0 ? (

          <div
            className="grid min-w-0
                       grid-cols-1 gap-5
                       md:grid-cols-2
                       2xl:grid-cols-3"
          >

            {filteredAgents.map((agent) => (

              <AgentCard

                key={agent.id}

                agent={agent}

                status={agent.status || "unknown"}

                onViewDetails={
                  handleViewDetails
                }

                onUseAgent={
                  handleUseAgent
                }

              />

            ))}

          </div>

        ) : (

          <EmptyState

            icon={Search}

            title={agents.length ? "No Matching Agents" : "No Registered Agents"}

            description={
              agents.length
                ? "Try searching for another agent name, capability or supported file type."
                : "The backend did not return any registered agents."
            }

            actionLabel="Clear Filters"

            onAction={handleClearFilters}

          />

        )}

      </section>

        </>
      )}

      {/* ================================
          WORKFLOW INFORMATION
      ================================ */}

      <AgentWorkflowInformation

        onOpenWorkspace={
          handleOpenWorkspace
        }

      />


      {/* ================================
          AGENT DETAILS MODAL
      ================================ */}

      <AgentDetails

        open={showDetails}

        agent={selectedAgent}

        status={selectedAgent?.status || "unknown"}

        initialTab={initialTab}

        onClose={handleCloseDetails}

        onUsePrompt={handleUsePrompt}

      />

    </section>

  );

}
