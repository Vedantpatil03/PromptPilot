import { Link } from "react-router-dom";

import {
  Bot,
  Workflow,
  Search,
  FileText,
  PenTool,
  BarChart3,
  Zap,
  ArrowRight,
  Sparkles,
} from "lucide-react";

import Card from "../common/Card";
import AgentStatus from "../agents/AgentStatus";
import EmptyState from "../common/EmptyState";
import ErrorMessage from "../common/ErrorMessage";


// ========================================
// DEFAULT AGENT INFORMATION
// ========================================

const defaultAgents = [
  {
    agent_id: "planning",
    name: "Planning Agent",
    description:
      "Understands user requests and creates structured execution plans.",
    capabilities: [
      "Task Planning",
      "Agent Routing",
      "Workflow Coordination",
    ],
  },

  {
    agent_id: "research",
    name: "Research Agent",
    description:
      "Collects relevant information from external sources and generates research summaries.",
    capabilities: [
      "Web Research",
      "Information Retrieval",
      "Summarization",
    ],
  },

  {
    agent_id: "document",
    name: "Document Agent",
    description:
      "Processes PDF documents, extracts information, and generates reports.",
    capabilities: [
      "PDF Processing",
      "Text Extraction",
      "Report Generation",
    ],
  },

  {
    agent_id: "content",
    name: "Content Agent",
    description:
      "Generates structured, meaningful, and professional written content.",
    capabilities: [
      "Content Writing",
      "Report Writing",
      "Text Generation",
    ],
  },

  {
    agent_id: "data_analysis",
    name: "Data Analysis Agent",
    description:
      "Analyzes datasets, identifies insights, and generates visualizations.",
    capabilities: [
      "Data Analysis",
      "Statistical Insights",
      "Chart Generation",
    ],
  },

  {
    agent_id: "automation",
    name: "Automation Agent",
    description:
      "Automates supported file and folder operations.",
    capabilities: [
      "File Operations",
      "Folder Management",
      "Task Automation",
    ],
  },
];


// ========================================
// AGENT VISUAL CONFIGURATION
// ========================================

const agentStyles = {
  planning: {
    icon: Workflow,
    color:
      "bg-primary-500/10 text-primary-500",
  },

  research: {
    icon: Search,
    color:
      "bg-purple-500/10 text-purple-600 dark:text-purple-400",
  },

  document: {
    icon: FileText,
    color:
      "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  },

  content: {
    icon: PenTool,
    color:
      "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },

  data_analysis: {
    icon: BarChart3,
    color:
      "bg-green-500/10 text-green-600 dark:text-green-400",
  },

  automation: {
    icon: Zap,
    color:
      "bg-teal-500/10 text-teal-600 dark:text-teal-400",
  },

  default: {
    icon: Bot,
    color:
      "bg-primary-500/10 text-primary-500",
  },
};


// ========================================
// NORMALIZE AGENT IDENTIFIER
// ========================================

function normalizeAgentId(agent) {
  return String(
    agent.agent_id || agent.name || ""
  )
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_")
    .replace(/_agent$/, "");
}


// ========================================
// INDIVIDUAL AGENT OVERVIEW CARD
// ========================================

function AgentOverviewCard({ agent }) {

  const agentId = normalizeAgentId(agent);

  const configuration =
    agentStyles[agentId] ||
    agentStyles.default;

  const Icon = configuration.icon;

  const capabilities =
    Array.isArray(agent.capabilities)
      ? agent.capabilities.slice(0, 3)
      : [];


  return (
    <article
      className="interactive-card flex h-full
                 flex-col gap-3"
    >

      {/* Agent Icon and Status */}

      <div
        className="flex items-start
                   justify-between gap-2"
      >

        <div
          className={`flex h-12 w-12 shrink-0
                      items-center justify-center
                      rounded-xl
                      ${configuration.color}`}
        >
          <Icon size={24} aria-hidden="true" />
        </div>

        {agent.status && (

          <AgentStatus
            status={agent.status}
            size="sm"
          />

        )}

      </div>


      {/* Agent Name */}

      <h3
        className="text-base font-semibold
                   text-foreground"
      >
        {agent.name || "AI Agent"}
      </h3>


      {/* Agent Description */}

      <p
        className="flex-1 text-sm
                   leading-relaxed text-muted"
      >
        {agent.description ||
          "Specialized AI agent for task execution."}
      </p>


      {/* Agent Capabilities */}

      {capabilities.length > 0 && (

        <div className="flex flex-wrap gap-1.5">

          {capabilities.map((capability, index) => (

            <span
              key={`${capability}-${index}`}
              className="rounded-md border
                         border-border
                         bg-background px-2 py-1
                         text-xs text-muted"
            >
              {capability}
            </span>

          ))}

        </div>

      )}

    </article>
  );
}


// ========================================
// AGENT LOADING SKELETON
// ========================================

function AgentOverviewSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading AI agents"
      className="grid grid-cols-1 gap-4
                 sm:grid-cols-2 xl:grid-cols-3"
    >

      {Array.from({ length: 6 }).map((_, index) => (

        <div
          key={index}
          className="app-card animate-pulse
                     space-y-4"
        >

          <div
            className="h-12 w-12 rounded-xl
                       bg-surface-hover"
          />

          <div
            className="h-4 w-2/3 rounded
                       bg-surface-hover"
          />

          <div
            className="h-3 w-full rounded
                       bg-surface-hover"
          />

          <div
            className="h-3 w-3/4 rounded
                       bg-surface-hover"
          />

          <div className="flex gap-2">

            <div
              className="h-6 w-20 rounded
                         bg-surface-hover"
            />

            <div
              className="h-6 w-16 rounded
                         bg-surface-hover"
            />

          </div>

        </div>

      ))}

    </div>
  );
}


// ========================================
// AI AGENT OVERVIEW SECTION
// ========================================

export default function AgentOverview({
  agents = null,
  loading = false,
  error = null,
  onRetry,
}) {

  const usingDefaultAgents = agents === null;

  const displayedAgents = usingDefaultAgents
    ? defaultAgents
    : Array.isArray(agents)
    ? agents
    : [];


  return (
    <section
      aria-labelledby="agent-overview-heading"
      className="space-y-4"
    >

      {/* Section Header */}

      <div
        className="flex flex-wrap items-center
                   justify-between gap-3"
      >

        <div>

          <h2
            id="agent-overview-heading"
            className="text-xl font-semibold
                       tracking-tight text-foreground"
          >
            AI Agent Overview
          </h2>

          <p className="mt-1 text-sm text-muted">
            Meet the intelligent agents powering
            your workflows.
          </p>

        </div>


        <Link
          to="/agents"
          className="inline-flex items-center
                     gap-2 rounded-lg px-3 py-2
                     text-sm font-medium
                     text-primary-600
                     hover:bg-primary-500/10
                     dark:text-primary-400
                     focus-visible:outline-none
                     focus-visible:ring-2
                     focus-visible:ring-primary-500"
        >
          Explore Agents

          <ArrowRight
            size={17}
            aria-hidden="true"
          />

        </Link>

      </div>


      {/* Agent Content */}

      {loading ? (

        <AgentOverviewSkeleton />

      ) : error ? (

        <ErrorMessage
          title="Unable to load AI agents"
          message={
            typeof error === "string"
              ? error
              : error.message ||
                "Agent information is currently unavailable."
          }
          onRetry={onRetry}
        />

      ) : displayedAgents.length === 0 ? (

        <EmptyState
          icon={Bot}
          title="No AI agents found"
          description="Agent information will appear here when it becomes available."
        />

      ) : (

        <>

          {/* Static Catalog Information */}

          {usingDefaultAgents && (

            <p className="text-xs text-muted">
              Showing configured agent capabilities.
              Backend agent information is not yet
              connected.
            </p>

          )}


          {/* Responsive Agent Grid */}

          <div
            className="grid grid-cols-1 gap-4
                       sm:grid-cols-2
                       xl:grid-cols-3"
          >

            {displayedAgents.map((agent, index) => (

              <AgentOverviewCard
                key={
                  agent.agent_id ||
                  `${agent.name}-${index}`
                }
                agent={agent}
              />

            ))}

          </div>


          {/* Agent Coordination Information */}

          <Card
            className="border-primary-500/20
                       bg-primary-500/5"
          >

            <div className="flex items-start gap-3">

              <div
                className="flex h-11 w-11
                           shrink-0 items-center
                           justify-center rounded-xl
                           bg-primary-500/10
                           text-primary-500"
              >
                <Sparkles size={23} />
              </div>


              <div>

                <h3
                  className="text-sm font-semibold
                             text-foreground"
                >
                  Intelligent Agent Coordination
                </h3>

                <p
                  className="mt-1 text-sm
                             leading-relaxed text-muted"
                >
                  PromptPilot automatically coordinates
                  the appropriate AI agents based on
                  your task requirements. You describe
                  the objective, and the Planning Agent
                  creates a suitable execution workflow.
                </p>

              </div>

            </div>

          </Card>

        </>

      )}

    </section>
  );
}
