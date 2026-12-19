import {
  BrainCircuit,
  Search,
  BarChart3,
  PenTool,
  FileText,
  Zap,
  Bot,
} from "lucide-react";


// ========================================
// AGENT CATEGORY CONFIGURATION
// ========================================

export const AGENT_CATEGORIES = {

  planning: {
    id: "planning",
    label: "Planning",
    description:
      "Coordinates and plans multi-agent workflows.",
  },

  execution: {
    id: "execution",
    label: "Execution",
    description:
      "Performs specialized task operations.",
  },

};


// ========================================
// CENTRALIZED AGENT CONFIGURATION
// ========================================

export const AGENT_CONFIG = {

  // ======================================
  // PLANNING AGENT
  // ======================================

  planning: {

    id: "planning",

    name: "Planning Agent",

    shortName: "Planning",

    category: "planning",

    role: "Workflow Orchestration",

    description:
      "Understands user instructions and prepares a structured execution plan.",

    detailedDescription:
      "The Planning Agent acts as the coordination layer of PromptPilot. It interprets user instructions, identifies required operations, selects suitable specialized agents and prepares an ordered execution plan for the workflow.",

    icon: BrainCircuit,

    color: "text-purple-500",

    background: "bg-purple-500/10",

    border: "border-purple-500/20",

    hexColor: "#a855f7",

    capabilities: [
      "Task understanding",
      "Task decomposition",
      "Agent selection",
      "Workflow planning",
      "Execution sequencing",
    ],

    supportedInputs: [
      "Natural language instructions",
      "Attachment context",
      "Task requirements",
    ],

    supportedOutputs: [
      "Structured execution plan",
      "Selected execution agents",
      "Ordered task operations",
    ],

    useCases: [
      "Coordinating multi-agent workflows",
      "Breaking complex tasks into smaller operations",
      "Selecting agents for document and data analysis",
      "Planning report generation workflows",
    ],

    suggestedPrompts: [

      {
        id: "planning-sales-report",

        title: "Multi-Agent Sales Report",

        prompt:
          "Analyze the uploaded sales dataset, identify the top five products based on total sales, generate a bar chart and create a detailed PDF report containing the findings and chart.",

        requiresFile: true,

        acceptedExtensions: ["csv", "xlsx"],
      },

      {
        id: "planning-research-report",

        title: "Research and Report Workflow",

        prompt:
          "Research the applications of artificial intelligence in education, summarize the key findings with source references and generate a structured PDF report.",

        requiresFile: false,

        acceptedExtensions: [],
      },

      {
        id: "planning-document-workflow",

        title: "Document Analysis Workflow",

        prompt:
          "Analyze the uploaded PDF document, extract its key findings, prepare an executive summary and generate a new PDF report.",

        requiresFile: true,

        acceptedExtensions: ["pdf"],
      },

    ],

    limitations: [
      "Execution plans depend on the clarity of user instructions.",
      "Only supported agents and operations can be selected.",
      "A generated plan does not guarantee successful execution.",
      "The Planning Agent coordinates execution rather than performing every operation itself.",
    ],

  },


  // ======================================
  // RESEARCH AGENT
  // ======================================

  research: {

    id: "research",

    name: "Research Agent",

    shortName: "Research",

    category: "execution",

    role: "Information Retrieval",

    description:
      "Retrieves relevant information and prepares structured research insights.",

    detailedDescription:
      "The Research Agent gathers relevant information using supported web search services. It organizes retrieved information, summarizes important findings and prepares research-oriented responses with available source references.",

    icon: Search,

    color: "text-blue-500",

    background: "bg-blue-500/10",

    border: "border-blue-500/20",

    hexColor: "#3b82f6",

    capabilities: [
      "Information retrieval",
      "Web research",
      "Research summarization",
      "Source collection",
    ],

    supportedInputs: [
      "Research topics",
      "Natural language questions",
      "Information requirements",
    ],

    supportedOutputs: [
      "Structured research findings",
      "Research summaries",
      "Source references",
      "Research report content",
    ],

    useCases: [
      "Technology research",
      "Academic topic exploration",
      "Industry trend research",
      "Comparative information gathering",
    ],

    suggestedPrompts: [

      {
        id: "research-ai",

        title: "Artificial Intelligence Research",

        prompt:
          "Research recent developments in artificial intelligence and prepare a structured summary with relevant source references.",

        requiresFile: false,

        acceptedExtensions: [],
      },

      {
        id: "research-cloud",

        title: "Cloud Computing Comparison",

        prompt:
          "Research AWS, Microsoft Azure and Google Cloud, and compare their major services, advantages and common use cases with source references.",

        requiresFile: false,

        acceptedExtensions: [],
      },

      {
        id: "research-education",

        title: "AI in Education",

        prompt:
          "Research the applications, benefits and challenges of artificial intelligence in education and provide a structured research summary with sources.",

        requiresFile: false,

        acceptedExtensions: [],
      },

    ],

    limitations: [
      "Requires access to configured external research services.",
      "Search results may be incomplete or outdated.",
      "Retrieved information is not independently fact-checked.",
      "Important research findings should be verified using original sources.",
    ],

  },


  // ======================================
  // DATA ANALYSIS AGENT
  // ======================================

  data_analysis: {

    id: "data_analysis",

    name: "Data Analysis Agent",

    shortName: "Data Analysis",

    category: "execution",

    role: "Data Processing and Visualization",

    description:
      "Processes datasets, calculates statistical insights and generates visualizations.",

    detailedDescription:
      "The Data Analysis Agent processes supported CSV and Excel datasets using Python-based data analysis tools. It examines dataset structure, calculates numerical statistics, identifies important patterns and generates supported visualizations for further analysis and report preparation.",

    icon: BarChart3,

    color: "text-green-500",

    background: "bg-green-500/10",

    border: "border-green-500/20",

    hexColor: "#22c55e",

    capabilities: [
      "CSV and Excel analysis",
      "Statistical analysis",
      "Data visualization",
      "Numerical report preparation",
      "Top-product analysis",
      "Dataset quality inspection",
    ],

    supportedInputs: [
      "CSV datasets (.csv)",
      "Excel workbooks (.xlsx)",
      "Data analysis instructions",
    ],

    supportedOutputs: [
      "Dataset summaries",
      "Descriptive statistics",
      "Numerical findings",
      "Top-product rankings",
      "Generated chart images",
    ],

    useCases: [
      "Sales performance analysis",
      "Product revenue comparison",
      "Dataset quality assessment",
      "Statistical report preparation",
      "Business data visualization",
    ],

    suggestedPrompts: [

      {
        id: "analysis-top-products",

        title: "Top Five Products",

        prompt:
          "Analyze the uploaded sales dataset and identify the top five products based on total sales. Generate a bar chart showing their sales values.",

        requiresFile: true,

        acceptedExtensions: ["csv", "xlsx"],
      },

      {
        id: "analysis-dataset-summary",

        title: "Dataset Summary",

        prompt:
          "Analyze the uploaded dataset and provide its dimensions, column information, missing values, duplicate records and descriptive statistics.",

        requiresFile: true,

        acceptedExtensions: ["csv", "xlsx"],
      },

      {
        id: "analysis-sales-insights",

        title: "Sales Performance Insights",

        prompt:
          "Analyze the uploaded sales dataset, calculate total and average sales, identify the highest and lowest performing products and summarize the key numerical findings.",

        requiresFile: true,

        acceptedExtensions: ["csv", "xlsx"],
      },

    ],

    limitations: [
      "Requires a valid supported dataset.",
      "Results depend on dataset quality and column structure.",
      "Only supported statistical and visualization operations are available.",
      "Current file upload limit is 20 MB.",
    ],

  },


  // ======================================
  // CONTENT AGENT
  // ======================================

  content: {

    id: "content",

    name: "Content Agent",

    shortName: "Content",

    category: "execution",

    role: "Intelligent Content Generation",

    description:
      "Generates structured content, summaries and professional reports.",

    detailedDescription:
      "The Content Agent generates written content using natural language instructions and available outputs from previous execution steps. It can prepare professional summaries, structured reports and explanatory content while incorporating relevant numerical or research findings when provided.",

    icon: PenTool,

    color: "text-amber-500",

    background: "bg-amber-500/10",

    border: "border-amber-500/20",

    hexColor: "#f59e0b",

    capabilities: [
      "Content generation",
      "Report writing",
      "Text summarization",
      "Structured content preparation",
      "Professional writing",
    ],

    supportedInputs: [
      "Natural language instructions",
      "Research findings",
      "Data analysis results",
      "Extracted document content",
    ],

    supportedOutputs: [
      "Written content",
      "Structured reports",
      "Executive summaries",
      "Markdown-formatted responses",
    ],

    useCases: [
      "Professional content writing",
      "Project report preparation",
      "Social media content creation",
      "Summarizing research findings",
      "Explaining numerical results",
    ],

    suggestedPrompts: [

      {
        id: "content-linkedin",

        title: "LinkedIn Post",

        prompt:
          "Write a professional LinkedIn post explaining the benefits of multi-agent AI systems for productivity and task automation.",

        requiresFile: false,

        acceptedExtensions: [],
      },

      {
        id: "content-project-summary",

        title: "Project Executive Summary",

        prompt:
          "Write a structured executive summary for an AI-powered task automation platform that coordinates specialized agents to execute complex user instructions.",

        requiresFile: false,

        acceptedExtensions: [],
      },

      {
        id: "content-technical-article",

        title: "Technical Article",

        prompt:
          "Write a beginner-friendly technical article explaining how AI agents work, their advantages, limitations and practical applications.",

        requiresFile: false,

        acceptedExtensions: [],
      },

    ],

    limitations: [
      "Generated content may require factual verification.",
      "Output quality depends on instructions and available context.",
      "The Content Agent prepares text rather than directly generating PDF files.",
      "External information requires a suitable research workflow.",
    ],

  },


  // ======================================
  // DOCUMENT AGENT
  // ======================================

  document: {

    id: "document",

    name: "Document Agent",

    shortName: "Document",

    category: "execution",

    role: "Document Processing and Generation",

    description:
      "Processes uploaded documents and generates structured PDF reports.",

    detailedDescription:
      "The Document Agent handles supported PDF processing operations, including text extraction, summarization and question answering. It also generates formatted PDF reports using available content, research findings, numerical results and supported chart images from previous execution steps.",

    icon: FileText,

    color: "text-pink-500",

    background: "bg-pink-500/10",

    border: "border-pink-500/20",

    hexColor: "#ec4899",

    capabilities: [
      "PDF text extraction",
      "Document summarization",
      "Document question answering",
      "PDF report generation",
      "Chart embedding in PDF reports",
    ],

    supportedInputs: [
      "PDF documents (.pdf)",
      "Report generation instructions",
      "Content Agent outputs",
      "Data analysis results",
      "Supported chart images",
    ],

    supportedOutputs: [
      "Extracted document text",
      "Document summaries",
      "Document-based answers",
      "Generated PDF reports",
    ],

    useCases: [
      "Academic document summarization",
      "PDF information extraction",
      "Business report generation",
      "Research report preparation",
      "Data analysis report generation",
    ],

    suggestedPrompts: [

      {
        id: "document-summary",

        title: "Summarize PDF",

        prompt:
          "Summarize the uploaded PDF document and highlight its main objectives, important findings and conclusions.",

        requiresFile: true,

        acceptedExtensions: ["pdf"],
      },

      {
        id: "document-extraction",

        title: "Extract Document Information",

        prompt:
          "Extract the important information from the uploaded PDF document and organize it into a structured summary with appropriate headings.",

        requiresFile: true,

        acceptedExtensions: ["pdf"],
      },

      {
        id: "document-create-report",

        title: "Generate PDF Report",

        prompt:
          "Prepare a structured report explaining the applications, advantages and limitations of artificial intelligence in business automation, and generate it as a PDF document.",

        requiresFile: false,

        acceptedExtensions: [],
      },

    ],

    limitations: [
      "Scanned PDFs requiring OCR are not currently supported.",
      "Long documents may be processed using limited extracted text.",
      "Password-protected or damaged PDFs may not be processed.",
      "Report quality depends on the available source content.",
      "Current file upload limit is 20 MB.",
    ],

  },


  // ======================================
  // AUTOMATION AGENT
  // ======================================

  automation: {

    id: "automation",

    name: "Automation Agent",

    shortName: "Automation",

    category: "execution",

    role: "Automated File Operations",

    description:
      "Performs supported automated operations and file management tasks.",

    detailedDescription:
      "The Automation Agent performs supported file and folder operations within designated PromptPilot workspace directories. It can create text files, create folders, inspect available files and verify whether specified files exist, subject to backend validation and workspace restrictions.",

    icon: Zap,

    color: "text-teal-500",

    background: "bg-teal-500/10",

    border: "border-teal-500/20",

    hexColor: "#14b8a6",

    capabilities: [
      "Text file creation",
      "Folder creation",
      "File listing",
      "File existence verification",
    ],

    supportedInputs: [
      "Natural language automation instructions",
      "Supported file names",
      "Supported folder names",
      "Text content",
    ],

    supportedOutputs: [
      "Generated text files",
      "Folder creation results",
      "File listing information",
      "File verification results",
    ],

    useCases: [
      "Creating project checklist files",
      "Organizing workspace folders",
      "Inspecting generated files",
      "Verifying workspace file availability",
    ],

    suggestedPrompts: [

      {
        id: "automation-checklist",

        title: "Create Project Checklist",

        prompt:
          "Create a text file named project_checklist.txt containing a structured weekly software development checklist.",

        requiresFile: false,

        acceptedExtensions: [],
      },

      {
        id: "automation-folder",

        title: "Create Project Folder",

        prompt:
          "Create a folder named project_reports inside the supported outputs workspace.",

        requiresFile: false,

        acceptedExtensions: [],
      },

      {
        id: "automation-list-files",

        title: "List Generated Files",

        prompt:
          "List the available files in the supported outputs workspace.",

        requiresFile: false,

        acceptedExtensions: [],
      },

    ],

    limitations: [
      "Operations are restricted to supported workspace directories.",
      "Arbitrary operating system commands are not supported.",
      "File deletion and unrestricted file modification are not supported.",
      "External application automation is not currently supported.",
      "Scheduled background execution is not currently supported.",
    ],

  },

};


// ========================================
// UNKNOWN AGENT FALLBACK
// ========================================

const DEFAULT_AGENT = {

  id: "unknown",

  name: "Unknown Agent",

  shortName: "Unknown",

  category: "unknown",

  role: "Unknown Responsibility",

  description:
    "Agent configuration is unavailable.",

  detailedDescription:
    "No registered configuration was found for this agent.",

  icon: Bot,

  color: "text-muted",

  background: "bg-surface-hover",

  border: "border-border",

  hexColor: "#64748b",

  capabilities: [],

  supportedInputs: [],

  supportedOutputs: [],

  useCases: [],

  suggestedPrompts: [],

  limitations: [],

};


// ========================================
// NORMALIZE AGENT ID
// ========================================

export function normalizeAgentId(agentId) {

  if (typeof agentId !== "string") {
    return "unknown";
  }

  const normalized = agentId
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_")
    .replace(/_agent$/, "");

  return normalized || "unknown";

}


// ========================================
// GET AGENT CONFIGURATION
// ========================================

export function getAgentConfig(agentId) {

  const normalizedId =
    normalizeAgentId(agentId);

  if (
    Object.prototype.hasOwnProperty.call(
      AGENT_CONFIG,
      normalizedId
    )
  ) {

    return AGENT_CONFIG[normalizedId];

  }

  return DEFAULT_AGENT;

}


// ========================================
// GET AGENT DISPLAY NAME
// ========================================

export function getAgentName(agentId) {

  return getAgentConfig(agentId).name;

}


// ========================================
// GET ALL CONFIGURED AGENTS
// ========================================

export function getAllAgents() {

  return Object.values(AGENT_CONFIG);

}


// ========================================
// GET AGENT CATEGORY LABEL
// ========================================

export function getAgentCategoryLabel(category) {

  if (
    typeof category === "string" &&
    Object.prototype.hasOwnProperty.call(
      AGENT_CATEGORIES,
      category
    )
  ) {

    return AGENT_CATEGORIES[category].label;

  }

  return "Unknown";

}


// ========================================
// GET AGENTS BY CATEGORY
// ========================================

export function getAgentsByCategory(
  category = "all",
  agents = getAllAgents()
) {

  const normalizedCategory =
    typeof category === "string"
      ? category.trim().toLowerCase()
      : "all";

  if (normalizedCategory === "all") {
    return agents;
  }

  return agents.filter(
    (agent) =>
      agent.category === normalizedCategory
  );

}


// ========================================
// SEARCH AND FILTER AGENTS
// ========================================

export function searchAgents(
  query = "",
  category = "all",
  catalog = getAllAgents()
) {

  const normalizedQuery =
    typeof query === "string"
      ? query.trim().toLowerCase()
      : "";

  const agents =
    getAgentsByCategory(category, catalog);

  if (!normalizedQuery) {
    return agents;
  }

  const searchTerms =
    normalizedQuery.split(/\s+/);

  return agents.filter((agent) => {

    const searchableContent = [

      agent.id.replace(/_/g, " "),

      agent.name,

      agent.shortName,

      agent.role,

      agent.description,

      agent.detailedDescription,

      getAgentCategoryLabel(
        agent.category
      ),

      ...agent.capabilities,

      ...agent.supportedInputs,

      ...agent.supportedOutputs,

      ...agent.useCases,

      ...agent.suggestedPrompts.map(
        (item) => item.title
      ),

    ]
      .join(" ")
      .toLowerCase();

    return searchTerms.every(
      (term) =>
        searchableContent.includes(term)
    );

  });

}


// ========================================
// GET AGENT CATALOG STATISTICS
// ========================================

export function getAgentStatistics(
  agents = getAllAgents()
) {

  return {

    totalAgents: agents.length,

    planningAgents: agents.filter(
      (agent) =>
        agent.category === "planning"
    ).length,

    executionAgents: agents.filter(
      (agent) =>
        agent.category === "execution"
    ).length,

    totalSuggestedPrompts: agents.reduce(

      (total, agent) =>
        total + agent.suggestedPrompts.length,

      0

    ),

  };

}
