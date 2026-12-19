import {
  Bot,
  Sparkles,
  Lightbulb,
  Code2,
  PenTool,
  Brain,
  GraduationCap,
  ArrowUpRight,
} from "lucide-react";


// ========================================
// CHAT SUGGESTIONS CONFIGURATION
// ========================================

const chatSuggestions = [
  {
    id: "explain-concept",
    title: "Explain a Concept",
    description:
      "Understand complex topics in simple language.",
    icon: Lightbulb,
    color:
      "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    prompt:
      "Explain how AI agents work in simple language with an example.",
  },

  {
    id: "coding-help",
    title: "Help with Coding",
    description:
      "Explore programming concepts and solutions.",
    icon: Code2,
    color:
      "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    prompt:
      "Explain how to build a REST API using Python and FastAPI.",
  },

  {
    id: "generate-ideas",
    title: "Generate Ideas",
    description:
      "Discover creative ideas and possibilities.",
    icon: Sparkles,
    color:
      "bg-purple-500/10 text-purple-600 dark:text-purple-400",
    prompt:
      "Suggest five innovative artificial intelligence project ideas for engineering students.",
  },

  {
    id: "write-content",
    title: "Write Content",
    description:
      "Create professional and structured content.",
    icon: PenTool,
    color:
      "bg-green-500/10 text-green-600 dark:text-green-400",
    prompt:
      "Write a professional introduction for an AI-powered software project.",
  },

  {
    id: "problem-solving",
    title: "Problem Solving",
    description:
      "Break down problems into manageable steps.",
    icon: Brain,
    color:
      "bg-pink-500/10 text-pink-600 dark:text-pink-400",
    prompt:
      "Explain a step-by-step approach to solving complex programming problems.",
  },

  {
    id: "learning-assistant",
    title: "Learning Assistant",
    description:
      "Learn new technologies and improve skills.",
    icon: GraduationCap,
    color:
      "bg-teal-500/10 text-teal-600 dark:text-teal-400",
    prompt:
      "Create a beginner-friendly roadmap for learning machine learning.",
  },
];


// ========================================
// INDIVIDUAL SUGGESTION CARD
// ========================================

function SuggestionCard({
  suggestion,
  onSelect,
  disabled,
}) {

  const Icon = suggestion.icon;

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onSelect?.(suggestion.prompt)}
      className="group interactive-card
                 flex h-full w-full flex-col
                 items-start text-left
                 focus-visible:outline-none
                 focus-visible:ring-2
                 focus-visible:ring-primary-500"
    >

      {/* Suggestion Icon */}

      <div
        className="flex w-full items-center
                   justify-between gap-3"
      >

        <div
          className={`flex h-11 w-11 shrink-0
                      items-center justify-center
                      rounded-xl
                      ${suggestion.color}`}
        >

          <Icon
            size={22}
            aria-hidden="true"
          />

        </div>

        <ArrowUpRight
          size={18}
          aria-hidden="true"
          className="text-muted transition-transform
                     group-hover:-translate-y-0.5
                     group-hover:translate-x-0.5
                     group-hover:text-primary-500"
        />

      </div>


      {/* Suggestion Title */}

      <h3
        className="mt-3 text-sm font-semibold
                   text-foreground"
      >
        {suggestion.title}
      </h3>


      {/* Suggestion Description */}

      <p
        className="mt-2 text-sm leading-relaxed
                   text-muted"
      >
        {suggestion.description}
      </p>

    </button>
  );
}


// ========================================
// CHAT WELCOME COMPONENT
// ========================================

export default function ChatWelcome({
  onSelectPrompt,
  disabled = false,
}) {

  return (
    <section
      aria-labelledby="chat-welcome-heading"
      className="mx-auto flex w-full max-w-4xl
                 flex-col items-center
                 px-2 py-8 sm:px-4 sm:py-12"
    >

      {/* AI Assistant Logo */}

      <div
        className="flex h-20 w-20
                   items-center justify-center
                   rounded-3xl
                   border border-primary-500/20
                   bg-primary-500/10
                   text-primary-500
                   shadow-glow"
      >

        <Bot
          size={42}
          aria-hidden="true"
        />

      </div>


      {/* Assistant Introduction */}

      <div
        className="mt-5 inline-flex items-center
                   gap-2 rounded-full
                   border border-primary-500/20
                   bg-primary-500/10
                   px-3 py-1.5
                   text-xs font-medium
                   text-primary-600
                   dark:text-primary-300"
      >

        <Sparkles
          size={14}
          aria-hidden="true"
        />

        Your intelligent AI assistant

      </div>


      {/* Welcome Heading */}

      <h1
        id="chat-welcome-heading"
        className="mt-5 text-center
                   text-2xl font-bold
                   tracking-tight text-foreground
                   sm:text-3xl lg:text-4xl"
      >

        How can I help you today?

      </h1>


      {/* Welcome Description */}

      <p
        className="mt-3 max-w-xl
                   text-center text-sm
                   leading-relaxed text-muted
                   sm:text-base"
      >

        Ask questions, explore ideas, solve problems,
        and create something new with PromptPilot AI.

      </p>


      {/* Suggested Questions */}

      <div className="mt-8 w-full">

        <h2
          className="mb-4 text-center
                     text-xs font-semibold
                     uppercase tracking-wider
                     text-muted"
        >

          Explore what you can do

        </h2>


        {/* Responsive Suggestions Grid */}

        <div
          className="grid grid-cols-1 gap-3
                     sm:grid-cols-2
                     lg:grid-cols-3"
        >

          {chatSuggestions.map((suggestion) => (

            <SuggestionCard
              key={suggestion.id}
              suggestion={suggestion}
              onSelect={onSelectPrompt}
              disabled={disabled}
            />

          ))}

        </div>

      </div>


      {/* Additional Information */}

      <p
        className="mt-6 text-center
                   text-xs leading-relaxed
                   text-muted"
      >

        For automated workflows, document processing,
        and dataset analysis, use the Task Workspace.

      </p>

    </section>
  );
}