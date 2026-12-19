import {
  LayoutGrid,
  BarChart3,
  FileText,
  Search,
  PenTool,
  FileSearch,
  Zap,
  Paperclip,
  ArrowUpRight,
  CheckCircle2,
} from "lucide-react";

import Card from "../common/Card";


// ========================================
// PREDEFINED TASK TEMPLATES
// ========================================

export const taskTemplates = [

  {
    id: "data_analysis",

    title: "Data Analysis",

    description:
      "Analyze datasets and generate statistical insights and charts.",

    icon: BarChart3,

    color:
      "bg-green-500/10 text-green-500",

    prompt:
      "Analyze the uploaded dataset, identify key statistical insights, and generate relevant charts.",

    requiresFile: true,

    acceptedExtensions: ["csv", "xlsx"],

    fileLabel: "CSV / XLSX required",
  },

  {
    id: "pdf_report",

    title: "PDF Report",

    description:
      "Create structured and professional PDF reports.",

    icon: FileText,

    color:
      "bg-blue-500/10 text-blue-500",

    prompt:
      "Create a detailed PDF report explaining the applications of artificial intelligence in modern industries.",

    requiresFile: false,

    acceptedExtensions: [],

    fileLabel: "Attachment optional",
  },

  {
    id: "research",

    title: "Research Assistant",

    description:
      "Research topics and summarize relevant findings with sources.",

    icon: Search,

    color:
      "bg-purple-500/10 text-purple-500",

    prompt:
      "Research recent developments in artificial intelligence and prepare a structured summary with relevant sources.",

    requiresFile: false,

    acceptedExtensions: [],

    fileLabel: "Attachment optional",
  },

  {
    id: "content",

    title: "Content Generation",

    description:
      "Generate professional articles and written content.",

    icon: PenTool,

    color:
      "bg-amber-500/10 text-amber-500",

    prompt:
      "Write a professional article explaining the importance of artificial intelligence skills for engineering students.",

    requiresFile: false,

    acceptedExtensions: [],

    fileLabel: "Attachment optional",
  },

  {
    id: "document",

    title: "Document Processing",

    description:
      "Summarize PDF documents and extract important information.",

    icon: FileSearch,

    color:
      "bg-pink-500/10 text-pink-500",

    prompt:
      "Summarize the uploaded PDF document and extract its key findings, limitations, and conclusions.",

    requiresFile: true,

    acceptedExtensions: ["pdf"],

    fileLabel: "PDF required",
  },

  {
    id: "automation",

    title: "Task Automation",

    description:
      "Automate supported file and folder operations.",

    icon: Zap,

    color:
      "bg-teal-500/10 text-teal-500",

    prompt:
      "Create a text file containing a weekly software development progress checklist.",

    requiresFile: false,

    acceptedExtensions: [],

    fileLabel: "Attachment optional",
  },

];


// ========================================
// INDIVIDUAL TEMPLATE CARD
// ========================================

function TaskTemplateCard({
  template,
  selected,
  disabled,
  onSelect,
}) {

  const TemplateIcon = template.icon;


  return (
    <button

      type="button"

      disabled={disabled}

      aria-pressed={selected}

      onClick={() => onSelect?.(template)}

      className={`group flex h-full w-full
                  min-w-0 flex-col
                  items-start rounded-xl
                  border p-4 text-left
                  transition-all
                  focus-visible:outline-none
                  focus-visible:ring-2
                  focus-visible:ring-primary-500
                  ${
                    selected
                      ? "border-primary-500 bg-primary-500/5"
                      : "border-border bg-background hover:border-primary-500/50 hover:bg-surface-hover"
                  }`}

    >

      {/* Template Icon and Selection State */}

      <div
        className="flex w-full items-center
                   justify-between gap-2"
      >

        <div
          className={`flex h-11 w-11
                      shrink-0 items-center
                      justify-center rounded-xl
                      ${template.color}`}
        >

          <TemplateIcon
            size={23}
            aria-hidden="true"
          />

        </div>


        {selected ? (

          <CheckCircle2

            size={19}

            className="shrink-0
                       text-primary-500"

            aria-hidden="true"

          />

        ) : (

          <ArrowUpRight

            size={18}

            className="shrink-0 text-muted
                       transition-colors
                       group-hover:text-primary-500"

            aria-hidden="true"

          />

        )}

      </div>


      {/* Template Title */}

      <h3
        className="mt-4 text-sm
                   font-semibold
                   text-foreground"
      >

        {template.title}

      </h3>


      {/* Template Description */}

      <p
        className="mt-2 flex-1
                   text-xs leading-relaxed
                   text-muted"
      >

        {template.description}

      </p>


      {/* Attachment Requirement */}

      <div
        className="mt-4 flex w-full
                   items-center gap-1.5
                   border-t border-border
                   pt-3"
      >

        <Paperclip

          size={13}

          className={
            template.requiresFile
              ? "shrink-0 text-amber-500"
              : "shrink-0 text-muted"
          }

          aria-hidden="true"

        />

        <span
          className={`text-xs
                      ${
                        template.requiresFile
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-muted"
                      }`}
        >

          {template.fileLabel}

        </span>

      </div>

    </button>
  );
}


// ========================================
// TASK TEMPLATES COMPONENT
// ========================================

export default function TaskTemplates({
  selectedTemplateId = null,
  onSelect,
  disabled = false,
}) {

  return (
    <Card

      title="Quick Task Templates"

      description="Start with a predefined task or write your own instructions."

      icon={LayoutGrid}

    >

      <div
        className="grid grid-cols-1
                   gap-3 sm:grid-cols-2
                   xl:grid-cols-3"
      >

        {taskTemplates.map((template) => (

          <TaskTemplateCard

            key={template.id}

            template={template}

            selected={
              selectedTemplateId === template.id
            }

            disabled={disabled}

            onSelect={onSelect}

          />

        ))}

      </div>


      {/* Template Information */}

      <p
        className="mt-4 text-xs
                   leading-relaxed text-muted"
      >

        Selecting a template replaces the current
        task instructions. You can customize the
        prompt before executing the task.

      </p>

    </Card>
  );
}