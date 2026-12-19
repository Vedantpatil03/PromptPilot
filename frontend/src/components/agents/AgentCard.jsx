import {
  Bot,
  CheckCircle2,
  Info,
  Zap,
  Lightbulb,
  Layers,
  FileInput,
  ArrowRight,
} from "lucide-react";


// ========================================
// COMMON COMPONENTS
// ========================================

import Card from "../common/Card";

import Button from "../common/Button";


// ========================================
// AGENT COMPONENTS
// ========================================

import AgentStatus from "./AgentStatus";


// ========================================
// AGENT CONFIGURATION UTILITIES
// ========================================

import {
  getAgentConfig,
  getAgentCategoryLabel,
} from "../../utils/agentConfig";


// ========================================
// CARD DISPLAY CONFIGURATION
// ========================================

const MAX_VISIBLE_CAPABILITIES = 4;

const MAX_VISIBLE_INPUTS = 3;


// ========================================
// AGENT CATEGORY LABEL
// ========================================

function AgentCategory({ category }) {

  const isPlanning =
    category === "planning";

  const categoryLabel =
    getAgentCategoryLabel(category);

  const categoryStyles = isPlanning

    ? "border-purple-500/20 bg-purple-500/10 text-purple-600 dark:text-purple-400"

    : "border-border bg-surface-hover text-muted";


  return (

    <span
      className={`inline-flex w-fit
                  max-w-full items-center
                  gap-1.5 rounded-lg border
                  px-2.5 py-1.5
                  text-xs font-medium
                  ${categoryStyles}`}
    >

      <Layers
        size={13}
        className="shrink-0"
        aria-hidden="true"
      />

      <span className="break-words">

        {categoryLabel} Agent

      </span>

    </span>

  );

}


// ========================================
// AGENT CAPABILITY ITEM
// ========================================

function CapabilityItem({
  capability,
  color,
}) {

  return (

    <li
      className="flex min-w-0
                 items-start gap-2.5"
    >

      <CheckCircle2

        size={16}

        className={`mt-0.5 shrink-0
                    ${color}`}

        aria-hidden="true"

      />

      <span
        className="min-w-0 break-words
                   text-sm leading-relaxed
                   text-foreground"
      >

        {capability}

      </span>

    </li>

  );

}


// ========================================
// AGENT CAPABILITIES SECTION
// ========================================

function AgentCapabilities({

  capabilities = [],

  color = "text-primary-500",

}) {

  const visibleCapabilities =
    capabilities.slice(
      0,
      MAX_VISIBLE_CAPABILITIES
    );


  const remainingCapabilities =
    Math.max(

      0,

      capabilities.length -
        MAX_VISIBLE_CAPABILITIES

    );


  return (

    <div className="min-w-0 space-y-3">

      <h4
        className="text-sm font-semibold
                   text-foreground"
      >

        Core Capabilities

      </h4>


      {visibleCapabilities.length > 0 ? (

        <ul className="space-y-2.5">

          {visibleCapabilities.map(
            (capability, index) => (

              <CapabilityItem

                key={`${capability}-${index}`}

                capability={capability}

                color={color}

              />

            )
          )}

        </ul>

      ) : (

        <p className="text-xs text-muted">

          No capability information available.

        </p>

      )}


      {remainingCapabilities > 0 && (

        <p
          className="text-xs font-medium
                     text-muted"
        >

          +{remainingCapabilities} additional{" "}

          {remainingCapabilities === 1

            ? "capability"

            : "capabilities"}

        </p>

      )}

    </div>

  );

}


// ========================================
// SUPPORTED INPUTS SECTION
// ========================================

function AgentInputs({

  inputs = [],

  color = "text-primary-500",

}) {

  const visibleInputs =
    inputs.slice(
      0,
      MAX_VISIBLE_INPUTS
    );


  const remainingInputs =
    Math.max(

      0,

      inputs.length -
        MAX_VISIBLE_INPUTS

    );


  return (

    <div
      className="min-w-0 space-y-3
                 rounded-xl border
                 border-border
                 bg-background/50 p-3"
    >

      <div
        className="flex items-center gap-2"
      >

        <FileInput

          size={16}

          className={`shrink-0 ${color}`}

          aria-hidden="true"

        />

        <h4
          className="text-xs font-semibold
                     text-foreground"
        >

          Supported Inputs

        </h4>

      </div>


      {visibleInputs.length > 0 ? (

        <ul className="space-y-2">

          {visibleInputs.map(
            (input, index) => (

              <li

                key={`${input}-${index}`}

                className="flex min-w-0
                           items-start gap-2"

              >

                <span
                  className="mt-1.5 h-1.5
                             w-1.5 shrink-0
                             rounded-full
                             bg-primary-500/60"

                  aria-hidden="true"
                />

                <span
                  className="min-w-0
                             break-words
                             text-xs
                             leading-relaxed
                             text-muted"
                >

                  {input}

                </span>

              </li>

            )
          )}

        </ul>

      ) : (

        <p className="text-xs text-muted">

          Input information unavailable.

        </p>

      )}


      {remainingInputs > 0 && (

        <p className="text-xs text-muted">

          +{remainingInputs} additional{" "}

          {remainingInputs === 1

            ? "input type"

            : "input types"}

        </p>

      )}

    </div>

  );

}


// ========================================
// MAIN AGENT CARD COMPONENT
// ========================================

export default function AgentCard({

  agent = null,

  status = "configured",

  onViewDetails,

  onUseAgent,

  disabled = false,

  className = "",

}) {


  // ========================================
  // NORMALIZE AGENT CONFIGURATION
  // ========================================

  const agentId =

    typeof agent === "string"

      ? agent

      : agent?.id || agent?.agent_id;


  const config =
    agent && typeof agent === "object" && typeof agent.id === "string"
      ? { ...getAgentConfig(agentId), ...agent }
      : getAgentConfig(agentId);


  const AgentIcon =
    config.icon || Bot;


  const isKnownAgent =
    config.id !== "unknown";


  const effectiveStatus =
    isKnownAgent

      ? status

      : "unknown";


  // ========================================
  // NORMALIZE METADATA
  // ========================================

  const capabilities =

    Array.isArray(config.capabilities)

      ? config.capabilities

      : [];


  const supportedInputs =

    Array.isArray(config.supportedInputs)

      ? config.supportedInputs

      : [];


  const suggestedPrompts =

    Array.isArray(config.suggestedPrompts)

      ? config.suggestedPrompts

      : [];


  const promptCount =
    suggestedPrompts.length;


  // ========================================
  // ACTION AVAILABILITY
  // ========================================

  const canViewDetails =

    isKnownAgent &&

    !disabled &&

    typeof onViewDetails === "function";


  const canUseAgent =

    isKnownAgent &&

    !disabled &&

    promptCount > 0 &&

    typeof onUseAgent === "function";


  // ========================================
  // HANDLE VIEW DETAILS
  // ========================================

  function handleViewDetails() {

    if (!canViewDetails) {
      return;
    }

    onViewDetails(config);

  }


  // ========================================
  // HANDLE USE AGENT
  // ========================================

  function handleUseAgent() {

    if (!canUseAgent) {
      return;
    }

    onUseAgent(config);

  }


  // ========================================
  // AGENT CARD INTERFACE
  // ========================================

  return (

    <Card

      className={`group relative
                  flex h-full min-w-0
                  flex-col overflow-hidden
                  transition-shadow
                  duration-200
                  hover:shadow-lg
                  motion-reduce:transition-none
                  ${className}`}

    >

      {/* ================================
          AGENT COLOR ACCENT
      ================================ */}

      <div

        aria-hidden="true"

        className="absolute inset-x-0
                   top-0 h-1"

        style={{
          backgroundColor: config.hexColor,
        }}

      />


      <div
        className="flex h-full min-w-0
                   flex-1 flex-col gap-5"
      >


        {/* ================================
            AGENT ICON AND STATUS
        ================================ */}

        <div
          className="flex min-w-0 flex-wrap
                     items-start
                     justify-between gap-3"
        >

          <div

            className={`flex h-14 w-14
                        shrink-0 items-center
                        justify-center
                        rounded-2xl border
                        ${config.background}
                        ${config.border}
                        ${config.color}`}

          >

            <AgentIcon

              size={30}

              strokeWidth={1.8}

              aria-hidden="true"

            />

          </div>


          <AgentStatus

            status={effectiveStatus}

            size="sm"

          />

        </div>


        {/* ================================
            AGENT IDENTITY
        ================================ */}

        <div className="min-w-0 space-y-2">

          <h3
            className="break-words text-lg
                       font-bold
                       text-foreground"
          >

            {config.name}

          </h3>


          <p

            className={`break-words
                        text-xs font-semibold
                        leading-relaxed
                        ${config.color}`}

          >

            {config.role}

          </p>


          <AgentCategory

            category={config.category}

          />

        </div>


        {/* ================================
            AGENT DESCRIPTION
        ================================ */}

        <p
          className="break-words text-sm
                     leading-relaxed
                     text-muted"
        >

          {config.description}

        </p>


        <div
          className="border-t border-border"
        />


        {/* ================================
            CORE CAPABILITIES
        ================================ */}

        <AgentCapabilities

          capabilities={capabilities}

          color={config.color}

        />


        {/* ================================
            SUPPORTED INPUTS
        ================================ */}

        <AgentInputs

          inputs={supportedInputs}

          color={config.color}

        />


        {/* ================================
            CARD FOOTER
        ================================ */}

        <div
          className="mt-auto min-w-0
                     space-y-4"
        >


          {/* Suggested Prompt Count */}

          <div
            className="flex min-w-0
                       items-center gap-2"
          >

            <Lightbulb

              size={17}

              className="shrink-0
                         text-amber-500"

              aria-hidden="true"

            />

            <span
              className="text-xs
                         font-medium
                         text-muted"
            >

              {promptCount} suggested{" "}

              {promptCount === 1

                ? "prompt"

                : "prompts"}

            </span>

          </div>


          <div
            className="border-t
                       border-border"
          />


          {/* ================================
              AGENT ACTION BUTTONS
          ================================ */}

          <div
            className="grid min-w-0
                       grid-cols-1 gap-2.5
                       min-[420px]:grid-cols-2"
          >

            <Button

              type="button"

              variant="secondary"

              size="sm"

              icon={Info}

              disabled={!canViewDetails}

              onClick={handleViewDetails}

              fullWidth={true}

              aria-label={`View details of ${config.name}`}

            >

              View Details

            </Button>


            <Button

              type="button"

              variant="primary"

              size="sm"

              icon={Zap}

              disabled={!canUseAgent}

              onClick={handleUseAgent}

              fullWidth={true}

              aria-label={`Explore suggested tasks for ${config.name}`}

            >

              Use Agent

            </Button>

          </div>


          {/* Agent Action Information */}

          <div
            className="flex min-w-0
                       items-start gap-1.5"
          >

            <ArrowRight

              size={13}

              className="mt-0.5 shrink-0
                         text-muted"

              aria-hidden="true"

            />

            <p
              className="text-xs
                         leading-relaxed
                         text-muted"
            >

              Explore capabilities or prepare
              a suggested task.

            </p>

          </div>

        </div>

      </div>

    </Card>

  );

}
