import {
  useState,
  useEffect,
  useRef,
  useId,
} from "react";

import {
  Bot,
  Info,
  CheckCircle2,
  CircleAlert,
  Lightbulb,
  FileInput,
  FileOutput,
  Briefcase,
  Paperclip,
  Copy,
  Check,
  ArrowRight,
  Layers,
} from "lucide-react";

import toast from "react-hot-toast";

// ========================================
// COMMON COMPONENTS
// ========================================

import Modal from "../common/Modal";
import Button from "../common/Button";

// ========================================
// AGENT COMPONENTS
// ========================================

import AgentStatus from "./AgentStatus";

// ========================================
// AGENT CONFIGURATION
// ========================================

import {
  getAgentConfig,
  getAgentCategoryLabel,
} from "../../utils/agentConfig";

// ========================================
// MODAL TAB CONFIGURATION
// ========================================

const DETAIL_TABS = [
  {
    id: "overview",
    label: "Overview",
    icon: Info,
  },
  {
    id: "prompts",
    label: "Suggested Prompts",
    icon: Lightbulb,
  },
  {
    id: "limitations",
    label: "Limitations",
    icon: CircleAlert,
  },
];

function normalizeTab(tab) {
  return DETAIL_TABS.some(
    (item) => item.id === tab
  )
    ? tab
    : "overview";
}

// ========================================
// REUSABLE INFORMATION SECTION
// ========================================

function InformationSection({
  title,
  icon: Icon,
  items = [],
  color = "text-primary-500",
  emptyMessage = "Information unavailable.",
}) {
  const safeItems = Array.isArray(items)
    ? items
    : [];

  return (
    <section
      className="min-w-0 space-y-3
                 rounded-xl border
                 border-border
                 bg-background/50 p-4"
    >
      <div className="flex items-center gap-2">
        {Icon && (
          <Icon
            size={18}
            className={`shrink-0 ${color}`}
            aria-hidden="true"
          />
        )}

        <h4
          className="text-sm font-semibold
                     text-foreground"
        >
          {title}
        </h4>
      </div>

      {safeItems.length > 0 ? (
        <ul className="space-y-2.5">
          {safeItems.map((item, index) => (
            <li
              key={`${item}-${index}`}
              className="flex min-w-0
                         items-start gap-2"
            >
              <CheckCircle2
                size={15}
                className={`mt-0.5
                            shrink-0 ${color}`}
                aria-hidden="true"
              />

              <span
                className="min-w-0 break-words
                           text-sm leading-relaxed
                           text-muted"
              >
                {item}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted">
          {emptyMessage}
        </p>
      )}
    </section>
  );
}

// ========================================
// AGENT IDENTITY HEADER
// ========================================

function AgentIdentity({
  agent,
  status,
}) {
  const AgentIcon = agent.icon || Bot;

  return (
    <div
      className="flex min-w-0 flex-wrap
                 items-start gap-4
                 rounded-xl border
                 border-border p-4"
    >
      <div
        className={`flex h-16 w-16
                    shrink-0 items-center
                    justify-center
                    rounded-2xl border
                    ${agent.background}
                    ${agent.border}
                    ${agent.color}`}
      >
        <AgentIcon
          size={34}
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </div>

      <div
        className="min-w-0 flex-1
                   space-y-2"
      >
        <h3
          className="break-words text-xl
                     font-bold text-foreground"
        >
          {agent.name}
        </h3>

        <p
          className={`break-words text-sm
                      font-medium
                      ${agent.color}`}
        >
          {agent.role}
        </p>

        <div
          className="flex flex-wrap
                     items-center gap-2"
        >
          <span
            className="inline-flex items-center
                       gap-1.5 rounded-lg
                       border border-border
                       bg-surface-hover
                       px-2.5 py-1.5
                       text-xs text-muted"
          >
            <Layers
              size={13}
              aria-hidden="true"
            />

            {getAgentCategoryLabel(
              agent.category
            )} Agent
          </span>

          <AgentStatus
            status={status}
            size="sm"
          />
        </div>
      </div>
    </div>
  );
}

// ========================================
// AGENT OVERVIEW TAB
// ========================================

function AgentOverview({
  agent,
  status,
  onExplorePrompts,
}) {
  return (
    <div className="min-w-0 space-y-5">

      {/* Detailed Description */}

      <div className="space-y-2">
        <h4
          className="text-sm font-semibold
                     text-foreground"
        >
          About This Agent
        </h4>

        <p
          className="break-words text-sm
                     leading-relaxed
                     text-muted"
        >
          {agent.detailedDescription ||
            agent.description}
        </p>
      </div>

      {/* Complete Capabilities */}

      <InformationSection
        title="Core Capabilities"
        icon={CheckCircle2}
        items={agent.capabilities}
        color={agent.color}
      />

      {/* Inputs and Outputs */}

      <div
        className="grid min-w-0
                   grid-cols-1 gap-4
                   sm:grid-cols-2"
      >
        <InformationSection
          title="Supported Inputs"
          icon={FileInput}
          items={agent.supportedInputs}
          color={agent.color}
        />

        <InformationSection
          title="Supported Outputs"
          icon={FileOutput}
          items={agent.supportedOutputs}
          color={agent.color}
        />
      </div>

      {/* Practical Use Cases */}

      <InformationSection
        title="Practical Use Cases"
        icon={Briefcase}
        items={agent.useCases}
        color={agent.color}
      />

      {/* Agent Status Information */}

      <div
        className="space-y-3 rounded-xl
                   border border-border
                   p-4"
      >
        <h4
          className="text-sm font-semibold
                     text-foreground"
        >
          Agent Availability
        </h4>

        <AgentStatus
          status={status}
          showDescription={true}
        />
      </div>

      <Button
        type="button"
        variant="primary"
        icon={Lightbulb}
        fullWidth={true}
        onClick={onExplorePrompts}
        disabled={
          !agent.suggestedPrompts?.length
        }
      >
        Explore Suggested Prompts
      </Button>
    </div>
  );
}

// ========================================
// ATTACHMENT REQUIREMENT COMPONENT
// ========================================

function AttachmentRequirement({
  prompt,
}) {
  if (!prompt) {
    return null;
  }

  const requiresFile =
    Boolean(prompt.requiresFile);

  const extensions = Array.isArray(
    prompt.acceptedExtensions
  )
    ? prompt.acceptedExtensions
    : [];

  const acceptedFormats = extensions
    .map((extension) =>
      extension.toUpperCase()
    )
    .join(", ");

  return (
    <div
      className={`flex min-w-0
                  items-start gap-3
                  rounded-lg border p-3
        ${
          requiresFile
            ? "border-amber-500/20 bg-amber-500/5"
            : "border-border bg-background/50"
        }`}
    >
      <Paperclip
        size={17}
        className={`mt-0.5 shrink-0
          ${
            requiresFile
              ? "text-amber-500"
              : "text-muted"
          }`}
        aria-hidden="true"
      />

      <div className="min-w-0 space-y-1">
        <p
          className={`text-xs font-semibold
            ${
              requiresFile
                ? "text-amber-600 dark:text-amber-400"
                : "text-muted"
            }`}
        >
          {requiresFile
            ? "Attachment required"
            : "No attachment required"}
        </p>

        <p
          className="text-xs leading-relaxed
                     text-muted"
        >
          {requiresFile
            ? `Accepted formats: ${
                acceptedFormats ||
                "Supported file types"
              }. Attach the file in Task Workspace before execution.`
            : "This suggested task can be submitted without an attachment."}
        </p>
      </div>
    </div>
  );
}

// ========================================
// SUGGESTED PROMPT CARD
// ========================================

function SuggestedPromptCard({
  prompt,
  selected = false,
  groupName,
  onSelect,
}) {
  return (
    <label
      className={`block min-w-0
                  cursor-pointer rounded-xl
                  border p-4 transition-colors
                  motion-reduce:transition-none
        ${
          selected
            ? "border-primary-500 bg-primary-500/5"
            : "border-border bg-background/50 hover:border-primary-500/40"
        }`}
    >
      <div
        className="flex min-w-0
                   items-start gap-3"
      >
        <input
          type="radio"
          name={groupName}
          value={prompt.id}
          checked={selected}
          onChange={() =>
            onSelect(prompt.id)
          }
          className="mt-1 h-4 w-4
                     shrink-0
                     accent-primary-500"
        />

        <div
          className="min-w-0 flex-1
                     space-y-2"
        >
          <span
            className="block break-words
                       text-sm font-semibold
                       text-foreground"
          >
            {prompt.title}
          </span>

          <span
            className="block break-words
                       text-sm leading-relaxed
                       text-muted"
          >
            {prompt.prompt}
          </span>

          <span
            className="flex items-center
                       gap-1.5 text-xs
                       text-muted"
          >
            <Paperclip
              size={13}
              aria-hidden="true"
            />

            {prompt.requiresFile
              ? "File required"
              : "No file required"}
          </span>
        </div>
      </div>
    </label>
  );
}

// ========================================
// SUGGESTED PROMPTS TAB
// ========================================

function AgentPrompts({
  prompts = [],
  selectedPrompt,
  onSelectPrompt,
  onCopyPrompt,
  copied = false,
}) {
  const groupName = useId();

  if (prompts.length === 0) {
    return (
      <div
        className="rounded-xl border
                   border-dashed
                   border-border p-6
                   text-center"
      >
        <Lightbulb
          size={28}
          className="mx-auto mb-3
                     text-muted"
          aria-hidden="true"
        />

        <p
          className="text-sm font-medium
                     text-foreground"
        >
          No Suggested Prompts
        </p>

        <p
          className="mt-2 text-xs
                     text-muted"
        >
          Suggested tasks are not available
          for this agent.
        </p>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-5">

      {/* Section Introduction */}

      <div className="space-y-2">
        <h4
          className="text-sm font-semibold
                     text-foreground"
        >
          Choose a Suggested Task
        </h4>

        <p
          className="text-sm leading-relaxed
                     text-muted"
        >
          Select one of the following prompts
          to prepare a task. You can review
          and edit the instructions in Task
          Workspace before executing.
        </p>
      </div>

      {/* Prompt Selection */}

      <fieldset
        className="min-w-0 space-y-3"
      >
        <legend className="sr-only">
          Select a suggested prompt
        </legend>

        {prompts.map((prompt) => (
          <SuggestedPromptCard
            key={prompt.id}
            prompt={prompt}
            groupName={groupName}
            selected={
              selectedPrompt?.id ===
              prompt.id
            }
            onSelect={onSelectPrompt}
          />
        ))}
      </fieldset>

      {/* Selected Prompt Preview */}

      {selectedPrompt && (
        <div
          className="min-w-0 space-y-4
                     rounded-xl border
                     border-border
                     bg-background/50 p-4"
        >
          <div
            className="flex flex-wrap
                       items-center
                       justify-between gap-3"
          >
            <h4
              className="text-sm font-semibold
                         text-foreground"
            >
              Selected Prompt
            </h4>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              icon={copied ? Check : Copy}
              onClick={onCopyPrompt}
            >
              {copied
                ? "Copied"
                : "Copy Prompt"}
            </Button>
          </div>

          <p
            className="whitespace-pre-wrap
                       break-words text-sm
                       leading-relaxed
                       text-foreground"
          >
            {selectedPrompt.prompt}
          </p>

          <AttachmentRequirement
            prompt={selectedPrompt}
          />
        </div>
      )}

      {/* Workflow Information */}

      <div
        className="flex items-start gap-2
                   rounded-lg
                   bg-primary-500/5 p-3"
      >
        <Info
          size={17}
          className="mt-0.5 shrink-0
                     text-primary-500"
          aria-hidden="true"
        />

        <p
          className="text-xs leading-relaxed
                     text-muted"
        >
          Suggested prompts prepare a task
          draft only. The Planning Agent
          determines the actual execution
          workflow. Selecting a prompt does
          not directly execute this agent.
        </p>
      </div>
    </div>
  );
}

// ========================================
// AGENT LIMITATIONS TAB
// ========================================

function AgentLimitations({
  agent,
}) {
  const limitations = Array.isArray(
    agent.limitations
  )
    ? agent.limitations
    : [];

  return (
    <div className="min-w-0 space-y-4">
      <div
        className="flex items-start gap-3
                   rounded-xl border
                   border-amber-500/20
                   bg-amber-500/5 p-4"
      >
        <CircleAlert
          size={21}
          className="mt-0.5 shrink-0
                     text-amber-500"
          aria-hidden="true"
        />

        <div className="space-y-2">
          <h4
            className="text-sm font-semibold
                       text-amber-600
                       dark:text-amber-400"
          >
            Current Agent Limitations
          </h4>

          <p
            className="text-sm leading-relaxed
                       text-muted"
          >
            Review these limitations before
            preparing a task using this
            agent's capabilities.
          </p>
        </div>
      </div>

      {limitations.length > 0 ? (
        <ul className="space-y-3">
          {limitations.map(
            (limitation, index) => (
              <li
                key={`${limitation}-${index}`}
                className="flex min-w-0
                           items-start gap-3
                           rounded-xl border
                           border-border p-4"
              >
                <Info
                  size={17}
                  className="mt-0.5 shrink-0
                             text-amber-500"
                  aria-hidden="true"
                />

                <span
                  className="min-w-0
                             break-words
                             text-sm
                             leading-relaxed
                             text-muted"
                >
                  {limitation}
                </span>
              </li>
            )
          )}
        </ul>
      ) : (
        <p className="text-sm text-muted">
          Limitation information is unavailable.
        </p>
      )}

      <p
        className="text-xs leading-relaxed
                   text-muted"
      >
        Always verify important AI-generated
        information and numerical findings
        before using them in real-world
        decisions.
      </p>
    </div>
  );
}

// ========================================
// MAIN AGENT DETAILS COMPONENT
// ========================================

export default function AgentDetails({
  open = false,
  agent = null,
  status = "configured",
  initialTab = "overview",
  onClose,
  onUsePrompt,
}) {
  // ======================================
  // AGENT CONFIGURATION
  // ======================================

  const agentId =
    typeof agent === "string"
      ? agent
      : agent?.id || agent?.agent_id;

  const config =
    agent && typeof agent === "object" && typeof agent.id === "string"
      ? { ...getAgentConfig(agentId), ...agent }
      : getAgentConfig(agentId);

  const isKnownAgent =
    config.id !== "unknown";

  const suggestedPrompts =
    Array.isArray(config.suggestedPrompts)
      ? config.suggestedPrompts
      : [];

  const firstPromptId =
    suggestedPrompts[0]?.id || null;

  // ======================================
  // COMPONENT STATE
  // ======================================

  const [activeTab, setActiveTab] =
    useState(normalizeTab(initialTab));

  const [
    selectedPromptId,
    setSelectedPromptId,
  ] = useState(firstPromptId);

  const [copied, setCopied] =
    useState(false);

  // ======================================
  // COMPONENT REFERENCES
  // ======================================

  const copyTimeoutRef = useRef(null);
  const copyVersionRef = useRef(0);
  const mountedRef = useRef(false);

  const tabGroupId = useId();
  const tabRefs = useRef({});

  // ======================================
  // COMPONENT LIFECYCLE
  // ======================================

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      copyVersionRef.current += 1;

      if (copyTimeoutRef.current) {
        clearTimeout(
          copyTimeoutRef.current
        );
      }
    };
  }, []);

  // ======================================
  // RESET MODAL STATE
  // ======================================

  useEffect(() => {
    copyVersionRef.current += 1;

    if (copyTimeoutRef.current) {
      clearTimeout(
        copyTimeoutRef.current
      );

      copyTimeoutRef.current = null;
    }

    setCopied(false);

    if (open) {
      setActiveTab(
        normalizeTab(initialTab)
      );

      setSelectedPromptId(
        firstPromptId
      );
    }
  }, [
    open,
    config.id,
    initialTab,
    firstPromptId,
  ]);

  // ======================================
  // SELECTED PROMPT
  // ======================================

  const selectedPrompt =
    suggestedPrompts.find(
      (prompt) =>
        prompt.id === selectedPromptId
    ) ||
    suggestedPrompts[0] ||
    null;

  // ======================================
  // HANDLE PROMPT SELECTION
  // ======================================

  function handleSelectPrompt(promptId) {
    const exists =
      suggestedPrompts.some(
        (prompt) =>
          prompt.id === promptId
      );

    if (!exists) {
      return;
    }

    copyVersionRef.current += 1;

    if (copyTimeoutRef.current) {
      clearTimeout(
        copyTimeoutRef.current
      );

      copyTimeoutRef.current = null;
    }

    setCopied(false);
    setSelectedPromptId(promptId);
  }

  // ======================================
  // HANDLE TAB CHANGE
  // ======================================

  function handleTabChange(tabId) {
    setActiveTab(
      normalizeTab(tabId)
    );
  }

  // ======================================
  // KEYBOARD TAB NAVIGATION
  // ======================================

  function handleTabKeyDown(event) {
    const currentIndex =
      DETAIL_TABS.findIndex(
        (tab) => tab.id === activeTab
      );

    let nextIndex = currentIndex;

    switch (event.key) {
      case "ArrowRight":
        nextIndex =
          (currentIndex + 1) %
          DETAIL_TABS.length;
        break;

      case "ArrowLeft":
        nextIndex =
          (currentIndex - 1 +
            DETAIL_TABS.length) %
          DETAIL_TABS.length;
        break;

      case "Home":
        nextIndex = 0;
        break;

      case "End":
        nextIndex =
          DETAIL_TABS.length - 1;
        break;

      default:
        return;
    }

    event.preventDefault();

    const nextTab =
      DETAIL_TABS[nextIndex].id;

    setActiveTab(nextTab);

    tabRefs.current[nextTab]?.focus();
  }

  // ======================================
  // COPY SELECTED PROMPT
  // ======================================

  async function handleCopyPrompt() {
    if (!selectedPrompt?.prompt) {
      return;
    }

    const copyVersion =
      ++copyVersionRef.current;

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error(
          "Clipboard unavailable."
        );
      }

      await navigator.clipboard.writeText(
        selectedPrompt.prompt
      );

      if (
        !mountedRef.current ||
        copyVersion !==
          copyVersionRef.current
      ) {
        return;
      }

      setCopied(true);

      toast.success(
        "Prompt copied to clipboard."
      );

      if (copyTimeoutRef.current) {
        clearTimeout(
          copyTimeoutRef.current
        );
      }

      copyTimeoutRef.current =
        setTimeout(() => {
          if (mountedRef.current) {
            setCopied(false);
          }

          copyTimeoutRef.current = null;
        }, 2000);

    } catch {
      if (
        mountedRef.current &&
        copyVersion ===
          copyVersionRef.current
      ) {
        toast.error(
          "Unable to copy the prompt. You can select and copy the text manually."
        );
      }
    }
  }

  // ======================================
  // CONTINUE TO TASK WORKSPACE
  // ======================================

  const canUsePrompt =
    isKnownAgent &&
    Boolean(selectedPrompt?.prompt) &&
    typeof onUsePrompt === "function";

  function handleUsePrompt() {
    if (!canUsePrompt) {
      return;
    }

    onUsePrompt({
      agentId: config.id,

      agentName: config.name,

      promptId: selectedPrompt.id,

      title: selectedPrompt.title,

      prompt: selectedPrompt.prompt,

      requiresFile: Boolean(
        selectedPrompt.requiresFile
      ),

      acceptedExtensions: Array.isArray(
        selectedPrompt.acceptedExtensions
      )
        ? [...selectedPrompt.acceptedExtensions]
        : [],
    });
  }

  // ======================================
  // HANDLE MODAL CLOSE
  // ======================================

  function handleClose() {
    copyVersionRef.current += 1;

    onClose?.();
  }

  // ======================================
  // AGENT DETAILS MODAL
  // ======================================

  return (
    <Modal
      open={open && isKnownAgent}
      onClose={handleClose}
      title="Agent Details"
      size="xl"
      footer={
        <div
          className="flex flex-col-reverse
                     gap-3 sm:flex-row
                     sm:justify-end"
        >
          <Button
            type="button"
            variant="secondary"
            onClick={handleClose}
          >
            Close
          </Button>

          {activeTab === "prompts" ? (
            <Button
              type="button"
              variant="primary"
              icon={ArrowRight}
              disabled={!canUsePrompt}
              onClick={handleUsePrompt}
            >
              Continue to Workspace
            </Button>
          ) : (
            <Button
              type="button"
              variant="primary"
              icon={Lightbulb}
              disabled={
                suggestedPrompts.length === 0
              }
              onClick={() =>
                handleTabChange("prompts")
              }
            >
              Suggested Prompts
            </Button>
          )}
        </div>
      }
    >
      <div className="min-w-0 space-y-5">

        {/* Agent Identity */}

        <AgentIdentity
          agent={config}
          status={status}
        />

        {/* Modal Tab Navigation */}

        <div
          role="tablist"
          aria-label="Agent information"
          onKeyDown={handleTabKeyDown}
          className="grid min-w-0
                     grid-cols-3 gap-1
                     rounded-xl border
                     border-border
                     bg-background p-1"
        >
          {DETAIL_TABS.map((tab) => {
            const TabIcon = tab.icon;

            const isActive =
              activeTab === tab.id;

            return (
              <button
                key={tab.id}
                ref={(element) => {
                  tabRefs.current[tab.id] =
                    element;
                }}
                type="button"
                role="tab"
                id={`${tabGroupId}-${tab.id}`}
                aria-selected={isActive}
                aria-controls={`${tabGroupId}-panel`}
                tabIndex={isActive ? 0 : -1}
                onClick={() =>
                  handleTabChange(tab.id)
                }
                className={`flex min-w-0
                            flex-col
                            items-center
                            justify-center
                            gap-1.5 rounded-lg
                            px-2 py-3
                            text-xs font-medium
                            transition-colors
                            motion-reduce:transition-none
                            sm:flex-row
                  ${
                    isActive
                      ? "bg-primary-500/10 text-primary-600 dark:text-primary-400"
                      : "text-muted hover:bg-surface-hover"
                  }`}
              >
                <TabIcon
                  size={16}
                  className="shrink-0"
                  aria-hidden="true"
                />

                <span
                  className="min-w-0
                             break-words
                             text-center"
                >
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Tab Content */}

        <div
          role="tabpanel"
          id={`${tabGroupId}-panel`}
          aria-labelledby={`${tabGroupId}-${activeTab}`}
          tabIndex={0}
          className="min-w-0"
        >
          {activeTab === "overview" && (
            <AgentOverview
              agent={config}
              status={status}
              onExplorePrompts={() =>
                handleTabChange("prompts")
              }
            />
          )}

          {activeTab === "prompts" && (
            <AgentPrompts
              prompts={suggestedPrompts}
              selectedPrompt={
                selectedPrompt
              }
              onSelectPrompt={
                handleSelectPrompt
              }
              onCopyPrompt={
                handleCopyPrompt
              }
              copied={copied}
            />
          )}

          {activeTab === "limitations" && (
            <AgentLimitations
              agent={config}
            />
          )}
        </div>
      </div>
    </Modal>
  );
}
