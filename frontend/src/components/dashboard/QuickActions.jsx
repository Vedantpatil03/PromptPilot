import {
  MessageSquare,
  BarChart3,
  FileText,
  Search,
  PenTool,
  Zap,
  ArrowUpRight,
} from "lucide-react";


// ========================================
// QUICK ACTION CONFIGURATION
// ========================================

const quickActions = [
  {
    id: "ai-chat",
    title: "AI Chat",
    description:
      "Interact with PromptPilot AI and get intelligent assistance.",
    icon: MessageSquare,
    iconClass:
      "bg-primary-500/10 text-primary-500",
    path: "/chat",
    prompt: "",
  },

  {
    id: "data-analysis",
    title: "Data Analysis",
    description:
      "Analyze datasets, discover insights, and generate charts.",
    icon: BarChart3,
    iconClass:
      "bg-green-500/10 text-green-600 dark:text-green-400",
    path: "/tasks",
    prompt:
      "Analyze the uploaded dataset, identify key statistical insights, and generate relevant charts.",
  },

  {
    id: "document-processing",
    title: "Document Processing",
    description:
      "Extract information, summarize PDFs, and generate reports.",
    icon: FileText,
    iconClass:
      "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    path: "/tasks",
    prompt:
      "Summarize the uploaded PDF document and extract its important information and key findings.",
  },

  {
    id: "research-assistant",
    title: "Research Assistant",
    description:
      "Research topics and collect information from relevant sources.",
    icon: Search,
    iconClass:
      "bg-purple-500/10 text-purple-600 dark:text-purple-400",
    path: "/tasks",
    prompt:
      "Research recent developments in artificial intelligence and prepare a structured summary with relevant sources.",
  },

  {
    id: "content-generation",
    title: "Content Generation",
    description:
      "Generate articles, professional posts, and written content.",
    icon: PenTool,
    iconClass:
      "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    path: "/tasks",
    prompt:
      "Generate a professional article explaining the importance of emerging technologies in modern industries.",
  },

  {
    id: "task-automation",
    title: "Task Automation",
    description:
      "Automate supported file and folder operations.",
    icon: Zap,
    iconClass:
      "bg-teal-500/10 text-teal-600 dark:text-teal-400",
    path: "/tasks",
    prompt:
      "Create a text file containing a project progress checklist with completed and pending activities.",
  },
];


// ========================================
// REUSABLE QUICK ACTION CARD
// ========================================

function QuickActionCard({
  action,
  onSelect,
  disabled,
}) {
  const Icon = action.icon;

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onSelect?.(action)}
      className="group interactive-card
                 flex h-full w-full flex-col
                 items-start text-left
                 focus-visible:outline-none
                 focus-visible:ring-2
                 focus-visible:ring-primary-500"
    >

      {/* Action Icon and Arrow */}

      <div
        className="flex w-full items-center
                   justify-between gap-3"
      >

        <div
          className={`flex h-12 w-12
                      shrink-0 items-center
                      justify-center rounded-xl
                      ${action.iconClass}`}
        >
          <Icon size={24} aria-hidden="true" />
        </div>

        <ArrowUpRight
          size={19}
          aria-hidden="true"
          className="text-muted transition-transform
                     group-hover:-translate-y-0.5
                     group-hover:translate-x-0.5
                     group-hover:text-primary-500"
        />

      </div>


      {/* Action Title */}

      <h3
        className="mt-4 text-base font-semibold
                   text-foreground"
      >
        {action.title}
      </h3>


      {/* Action Description */}

      <p
        className="mt-2 text-sm leading-relaxed
                   text-muted"
      >
        {action.description}
      </p>

    </button>
  );
}


// ========================================
// QUICK ACTIONS SECTION
// ========================================

export default function QuickActions({
  onSelect,
  disabled = false,
}) {
  return (
    <section
      aria-labelledby="quick-actions-heading"
      className="space-y-4"
    >

      {/* Section Heading */}

      <div>

        <h2
          id="quick-actions-heading"
          className="text-xl font-semibold
                     tracking-tight text-foreground"
        >
          Quick Actions
        </h2>

        <p className="mt-1 text-sm text-muted">
          Explore the capabilities of your AI workspace.
        </p>

      </div>


      {/* Responsive Actions Grid */}

      <div
        className="grid grid-cols-1 gap-4
                   sm:grid-cols-2 xl:grid-cols-3"
      >

        {quickActions.map((action) => (

          <QuickActionCard
            key={action.id}
            action={action}
            onSelect={onSelect}
            disabled={disabled}
          />

        ))}

      </div>

    </section>
  );
}