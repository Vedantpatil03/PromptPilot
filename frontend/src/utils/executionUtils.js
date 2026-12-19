import {
  normalizeAgentId,
} from "./agentConfig";


// ========================================
// VALID EXECUTION STEP STATUSES
// ========================================

const VALID_STEP_STATUSES = new Set([

  "completed",

  "failed",

  "pending",

]);


// ========================================
// NORMALIZE EXECUTION STATUS
// ========================================

export function normalizeExecutionStatus(status) {

  if (typeof status !== "string") {
    return "unknown";
  }

  const normalizedStatus =
    status.trim().toLowerCase();

  return VALID_STEP_STATUSES.has(
    normalizedStatus
  )

    ? normalizedStatus

    : "unknown";

}


// ========================================
// EXECUTION STATUS DISPLAY LABEL
// ========================================

export function getExecutionStatusLabel(status) {

  const labels = {

    completed: "Completed",

    failed: "Failed",

    pending: "Pending",

    unknown: "Unknown",

  };

  return labels[
    normalizeExecutionStatus(status)
  ];

}


// ========================================
// SAFE TEXT VALUE
// ========================================

function normalizeText(value, fallback = "") {

  return (
    typeof value === "string" &&
    value.trim()
  )

    ? value.trim()

    : fallback;

}


// ========================================
// NORMALIZE AGENT EXECUTION TIMELINE
// ========================================

export function buildExecutionTimeline(
  executionPlan = [],
  executionResults = []
) {

  const plan = Array.isArray(executionPlan)

    ? executionPlan

    : [];


  const results = Array.isArray(executionResults)

    ? executionResults

    : [];


  // Group results by execution step number.

  const resultMap = new Map();

  results.forEach((result) => {

    if (
      !result ||
      !Number.isInteger(result.step_number) ||
      result.step_number < 1
    ) {
      return;
    }

    const stepNumber = result.step_number;

    if (!resultMap.has(stepNumber)) {

      resultMap.set(stepNumber, []);

    }

    resultMap.get(stepNumber).push(result);

  });


  // Match every planned operation with its result.

  return plan.map((plannedStep, index) => {

    const stepNumber = index + 1;

    const plannedAgent =
      normalizeAgentId(plannedStep?.agent);

    const matchingResults =
      resultMap.get(stepNumber) || [];


    const baseStep = {

      stepNumber,

      agent: plannedAgent,

      task: normalizeText(
        plannedStep?.task,
        "Task description unavailable."
      ),

      status: "unknown",

      output: null,

      error: null,

      message: null,

      hasResult: false,

    };


    // No result was returned for this step.

    if (matchingResults.length === 0) {

      return {

        ...baseStep,

        status: "pending",

        message:
          "No execution result was returned for this planned step.",

      };

    }


    // Duplicate results should not be silently accepted.

    if (matchingResults.length > 1) {

      return {

        ...baseStep,

        error:
          "Multiple execution results were returned for this step.",

      };

    }


    const executionResult =
      matchingResults[0];


    // Validate that the result belongs to
    // the expected agent.

    const returnedAgent =
      normalizeAgentId(executionResult.agent);


    if (
      plannedAgent === "unknown" ||
      returnedAgent !== plannedAgent
    ) {

      return {

        ...baseStep,

        error:
          "The returned agent does not match the planned agent.",

      };

    }


    const status =
      normalizeExecutionStatus(
        executionResult.execution_status
      );


    return {

      ...baseStep,

      status,

      output:
        executionResult.output ?? null,

      error: normalizeText(
        executionResult.error
      ) || null,

      message: normalizeText(
        executionResult.message
      ) || null,

      hasResult: true,

    };

  });

}


// ========================================
// CALCULATE TIMELINE STATISTICS
// ========================================

export function getTimelineStatistics(
  timeline = []
) {

  const steps = Array.isArray(timeline)

    ? timeline

    : [];


  const total = steps.length;


  const completed = steps.filter(
    (step) => step?.status === "completed"
  ).length;


  const failed = steps.filter(
    (step) => step?.status === "failed"
  ).length;


  const pending = steps.filter(
    (step) => step?.status === "pending"
  ).length;


  const unknown =
    total - completed - failed - pending;


  const completionPercentage =
    total > 0

      ? Math.round(
          (completed / total) * 100
        )

      : 0;


  return {

    total,

    completed,

    failed,

    pending,

    unknown,

    completionPercentage,

  };

}


// ========================================
// EXTRACT EXECUTION OUTPUT ENTRIES
// ========================================

export function getExecutionOutputEntries(
  output
) {

  if (
    output === null ||
    output === undefined
  ) {

    return [];

  }


  if (
    typeof output !== "object" ||
    Array.isArray(output)
  ) {

    return [

      {
        key: "result",
        label: "Result",
        value: output,
      },

    ];

  }


  return Object.entries(output)

    .filter(
      ([, value]) =>
        value !== null &&
        value !== undefined
    )

    .map(([key, value]) => ({

      key,

      label: key

        .replace(/_/g, " ")

        .replace(
          /\b\w/g,
          (character) =>
            character.toUpperCase()
        ),

      value,

    }));

}


// ========================================
// FORMAT EXECUTION OUTPUT VALUE
// ========================================

export function formatExecutionOutputValue(
  value
) {

  if (
    value === null ||
    value === undefined
  ) {

    return "Not available";

  }


  if (typeof value === "boolean") {

    return value ? "Yes" : "No";

  }


  if (typeof value === "number") {

    return Number.isFinite(value)

      ? value.toLocaleString("en-IN")

      : "Not available";

  }


  if (typeof value === "string") {

    return value || "Empty";

  }


  if (typeof value === "object") {

    try {

      return JSON.stringify(
        value,
        null,
        2
      ) || "Not available";

    } catch {

      return "Unable to display this output.";

    }

  }


  return String(value);

}