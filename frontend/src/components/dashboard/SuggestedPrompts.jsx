import {
  BarChart3,
  FileText,
  Search,
  PenTool,
  FileSearch,
  Zap,
  Sparkles,
} from "lucide-react";


// ========================================
// SUGGESTED PROMPT CONFIGURATION
// ========================================

const suggestedPrompts = [
  {
    id: "analyze-data",
    label: "Analyze Data",
    icon: BarChart3,
    prompt:
      "Analyze the uploaded dataset, identify key insights, and generate a visualization.",
  },

  {
    id: "generate-pdf",
    label: "Generate PDF",
    icon: FileText,
    prompt:
      "Create a detailed PDF report about the applications of artificial intelligence.",
  },

  {
    id: "research-topic",
    label: "Research Topic",
    icon: Search,
    prompt:
      "Research the latest developments in artificial intelligence and summarize the findings with relevant sources.",
  },

  {
    id: "create-content",
    label: "Create Content",
    icon: PenTool,
    prompt:
      "Write a professional LinkedIn post about the importance of artificial intelligence skills for students.",
  },

  {
    id: "summarize-pdf",
    label: "Summarize PDF",
    icon: FileSearch,
    prompt:
      "Summarize the uploaded PDF document and highlight its key findings and conclusions.",
  },

  {
    id: "automate-task",
    label: "Automate Task",
    icon: Zap,
    prompt:
      "Create a text file containing a weekly project progress checklist.",
  },
];


// ========================================
// SUGGESTED PROMPTS COMPONENT
// ========================================

export default function SuggestedPrompts({
  onSelect,
  disabled = false,
}) {
  return (
    <section
      aria-label="Suggested task prompts"
      className="space-y-3"
    >

      {/* Section Heading */}

      <div className="flex items-center gap-2">

        <Sparkles
          size={16}
          className="text-primary-500"
          aria-hidden="true"
        />

        <h3
          className="text-xs font-semibold
                     uppercase tracking-wider
                     text-muted"
        >
          Try a suggested prompt
        </h3>

      </div>


      {/* Suggested Prompt Buttons */}

      <div className="flex flex-wrap gap-2">

        {suggestedPrompts.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              type="button"
              disabled={disabled}
              onClick={() => onSelect?.(item.prompt)}
              title={item.prompt}
              className="inline-flex items-center
                         gap-2 rounded-full
                         border border-border
                         bg-surface px-3 py-2
                         text-xs font-medium
                         text-muted transition-colors
                         hover:border-primary-500/50
                         hover:bg-primary-500/10
                         hover:text-primary-600
                         dark:hover:text-primary-300
                         focus-visible:outline-none
                         focus-visible:ring-2
                         focus-visible:ring-primary-500"
            >

              <Icon
                size={15}
                className="shrink-0 text-primary-500"
                aria-hidden="true"
              />

              <span>{item.label}</span>

            </button>
          );
        })}

      </div>

    </section>
  );
}