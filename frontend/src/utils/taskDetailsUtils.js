
import {
  isValidHistoryTask,
  isValidExecutionSummary,
  getTaskCompletionPercentage,
} from "./historyUtils";


// ========================================
// TASK DETAILS CONFIGURATION
// ========================================

export const TASK_DETAILS_REQUEST_DELAY = 700;

export const TASK_DETAILS_ERROR_CODES = Object.freeze({
  INVALID_TASK_ID: "INVALID_TASK_ID",
  TASK_NOT_FOUND: "TASK_NOT_FOUND",
  INVALID_RESPONSE: "INVALID_RESPONSE",
  REQUEST_FAILED: "REQUEST_FAILED",
});

export const TASK_DETAILS_LEVELS = Object.freeze({
  SUMMARY: "summary",
  FULL: "full",
});

const VALID_STEP_STATUSES = [
  "completed",
  "failed",
  "pending",
];


// ========================================
// GENERAL VALIDATION HELPERS
// ========================================

function isObject(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

function isNonEmptyString(value) {
  return (
    typeof value === "string" &&
    value.trim().length > 0
  );
}

function isOptionalString(value) {
  return (
    value === undefined ||
    value === null ||
    typeof value === "string"
  );
}


// ========================================
// NORMALIZE TASK ID
// ========================================

export function normalizeTaskId(taskId) {

  if (typeof taskId !== "string") {
    return "";
  }

  return taskId.trim();

}


// ========================================
// VALIDATE DEMONSTRATION TASK ID
// ========================================

export function isDemoTaskId(taskId) {

  const normalizedId =
    normalizeTaskId(taskId);

  return /^demo-history-\d{3}$/.test(
    normalizedId
  );

}


// ========================================
// VALIDATE BACKEND TASK ID
// ========================================

export function isBackendTaskId(taskId) {

  const normalizedId =
    normalizeTaskId(taskId);

  return /^[a-f0-9]{32}$/.test(
    normalizedId
  );

}


// ========================================
// VALIDATE SUPPORTED TASK ID
// ========================================

export function isValidTaskId(taskId) {

  return (
    isDemoTaskId(taskId) ||
    isBackendTaskId(taskId)
  );

}


// ========================================
// CREATE TASK DETAILS ERROR
// ========================================

export function createTaskDetailsError(
  message,
  code = TASK_DETAILS_ERROR_CODES.REQUEST_FAILED,
  status = null
) {

  const error = new Error(message);

  error.name = "TaskDetailsError";

  error.code = code;

  error.status = status;

  return error;

}


// ========================================
// NORMALIZE TASK DETAILS ERROR
// ========================================

export function normalizeTaskDetailsError(error) {

  const validCodes =
    Object.values(
      TASK_DETAILS_ERROR_CODES
    );

  let code =
    validCodes.includes(error?.code)
      ? error.code
      : TASK_DETAILS_ERROR_CODES.REQUEST_FAILED;


  // Support future backend HTTP errors.

  if (
    code === TASK_DETAILS_ERROR_CODES.REQUEST_FAILED
  ) {

    if (error?.status === 404) {

      code =
        TASK_DETAILS_ERROR_CODES.TASK_NOT_FOUND;

    } else if (error?.status === 400) {

      code =
        TASK_DETAILS_ERROR_CODES.INVALID_TASK_ID;

    }

  }


  const defaultMessages = {

    [TASK_DETAILS_ERROR_CODES.INVALID_TASK_ID]:
      "The supplied task ID is invalid.",

    [TASK_DETAILS_ERROR_CODES.TASK_NOT_FOUND]:
      "The requested task could not be found.",

    [TASK_DETAILS_ERROR_CODES.INVALID_RESPONSE]:
      "The task details response is incomplete or invalid.",

    [TASK_DETAILS_ERROR_CODES.REQUEST_FAILED]:
      "Unable to retrieve task details. Please try again.",

  };


  return {

    code,

    message:
      isNonEmptyString(error?.message)
        ? error.message
        : defaultMessages[code],

    status:
      Number.isInteger(error?.status)
        ? error.status
        : null,

    retryable:
      code === TASK_DETAILS_ERROR_CODES.REQUEST_FAILED ||
      code === TASK_DETAILS_ERROR_CODES.INVALID_RESPONSE,

  };

}


// ========================================
// VALIDATE GENERATED FILE METADATA
// ========================================

export function isValidTaskDetailsFile(file) {

  if (!isObject(file)) {
    return false;
  }

  return (

    isNonEmptyString(file.file_name) &&

    isNonEmptyString(file.file_type) &&

    Number.isInteger(file.file_size_bytes) &&

    file.file_size_bytes >= 0 &&

    typeof file.download_url === "string"

  );

}


// ========================================
// VALIDATE EXECUTION PLAN
// ========================================

export function isValidTaskExecutionPlan(plan) {

  if (!Array.isArray(plan)) {
    return false;
  }

  return plan.every((step) => (

    isObject(step) &&

    isNonEmptyString(step.agent) &&

    isNonEmptyString(step.task)

  ));

}


// ========================================
// VALIDATE INDIVIDUAL AGENT RESULT
// ========================================

export function isValidTaskExecutionResult(result) {

  if (!isObject(result)) {
    return false;
  }

  const validOutput =

    result.output === undefined ||

    result.output === null ||

    isObject(result.output);


  return (

    Number.isInteger(result.step_number) &&

    result.step_number >= 1 &&

    isNonEmptyString(result.agent) &&

    isNonEmptyString(result.task) &&

    VALID_STEP_STATUSES.includes(
      result.execution_status
    ) &&

    validOutput &&

    isOptionalString(result.error) &&

    isOptionalString(result.message)

  );

}


// ========================================
// VALIDATE EXECUTION RESULTS
// ========================================

export function isValidTaskExecutionResults(
  results,
  plan
) {

  if (
    !Array.isArray(results) ||
    !isValidTaskExecutionPlan(plan)
  ) {
    return false;
  }

  const recordedSteps = new Set();


  for (const result of results) {

    if (!isValidTaskExecutionResult(result)) {
      return false;
    }

    const stepNumber =
      result.step_number;

    if (
      stepNumber > plan.length ||
      recordedSteps.has(stepNumber)
    ) {
      return false;
    }

    const plannedStep =
      plan[stepNumber - 1];

    if (
      plannedStep.agent.trim().toLowerCase() !==
      result.agent.trim().toLowerCase()
    ) {
      return false;
    }

    recordedSteps.add(stepNumber);

  }

  return true;

}


// ========================================
// VALIDATE EXECUTION CONSISTENCY
// ========================================

export function hasConsistentExecutionDetails(task) {

  if (!isObject(task)) {
    return false;
  }

  const summary =
    task.execution_summary;

  const plan =
    task.execution_plan;

  const results =
    task.execution_results;


  if (
    !isValidExecutionSummary(summary) ||
    !isValidTaskExecutionPlan(plan) ||
    !isValidTaskExecutionResults(results, plan)
  ) {
    return false;
  }


  if (plan.length !== summary.total_steps) {
    return false;
  }


  const completed = results.filter(
    (result) =>
      result.execution_status === "completed"
  ).length;

  const failed = results.filter(
    (result) =>
      result.execution_status === "failed"
  ).length;


  // Steps without a recorded result are
  // considered pending in the execution summary.

  const pending =
    plan.length - completed - failed;


  return (

    completed === summary.completed_steps &&

    failed === summary.failed_steps &&

    pending === summary.pending_steps

  );

}


// ========================================
// DETERMINE TASK DETAILS LEVEL
// ========================================

export function getTaskDetailsLevel(task) {

  if (!isObject(task)) {
    return TASK_DETAILS_LEVELS.SUMMARY;
  }


  if (
    task.details_level ===
    TASK_DETAILS_LEVELS.SUMMARY
  ) {
    return TASK_DETAILS_LEVELS.SUMMARY;
  }


  if (
    Array.isArray(task.execution_plan) &&
    Array.isArray(task.execution_results) &&
    typeof task.final_response === "string" &&
    Array.isArray(task.errors)
  ) {
    return TASK_DETAILS_LEVELS.FULL;
  }


  return TASK_DETAILS_LEVELS.SUMMARY;

}


// ========================================
// VALIDATE INDIVIDUAL TASK DETAILS
// ========================================

export function isValidTaskDetails(task) {

  if (
    !isObject(task) ||
    !isValidHistoryTask(task) ||
    !isValidTaskId(task.task_id)
  ) {
    return false;
  }


  // Validate generated file records.

  if (
    !task.generated_files.every(
      isValidTaskDetailsFile
    )
  ) {
    return false;
  }


  // Reject unsupported explicit detail levels.

  if (
    task.details_level !== undefined &&
    !Object.values(
      TASK_DETAILS_LEVELS
    ).includes(task.details_level)
  ) {
    return false;
  }


  const detailLevel =
    getTaskDetailsLevel(task);


  // Summary-only records do not claim to
  // contain individual agent execution data.

  if (
    detailLevel === TASK_DETAILS_LEVELS.SUMMARY
  ) {

    return (

      (
        task.execution_plan === undefined ||
        task.execution_plan === null
      ) &&

      (
        task.execution_results === undefined ||
        task.execution_results === null
      ) &&

      (
        task.final_response === undefined ||
        task.final_response === null
      ) &&

      (
        task.errors === undefined ||
        task.errors === null
      )

    );

  }


  // Validate full historical execution details.

  return (

    hasConsistentExecutionDetails(task) &&

    typeof task.final_response === "string" &&

    Array.isArray(task.errors) &&

    task.errors.every(
      (error) => typeof error === "string"
    )

  );

}


// ========================================
// VALIDATE TASK DETAILS API RESPONSE
// ========================================

export function isValidTaskDetailsResponse(
  response,
  expectedTaskId = null
) {

  if (
    !isObject(response) ||
    response.success !== true ||
    !isValidTaskDetails(response.task)
  ) {
    return false;
  }


  // Ensure the returned record belongs to
  // the requested task ID.

  if (expectedTaskId !== null) {

    return (
      response.task.task_id ===
      normalizeTaskId(expectedTaskId)
    );

  }

  return true;

}


// ========================================
// GET TASK DETAILS AVAILABILITY
// ========================================

export function getTaskDetailsAvailability(task) {

  const validTask =
    isValidTaskDetails(task);

  const hasFullDetails =

    validTask &&

    getTaskDetailsLevel(task) ===
      TASK_DETAILS_LEVELS.FULL;


  return {

    hasTaskInformation: validTask,

    hasExecutionSummary:
      validTask &&
      isValidExecutionSummary(
        task.execution_summary
      ),

    hasExecutionPlan:
      hasFullDetails &&
      task.execution_plan.length > 0,

    hasExecutionResults:
      hasFullDetails &&
      task.execution_results.length > 0,

    hasFinalResponse:
      hasFullDetails &&
      isNonEmptyString(task.final_response),

    hasErrors:
      hasFullDetails &&
      task.errors.length > 0,

    hasGeneratedFiles:
      validTask &&
      task.generated_files.length > 0,

    hasFullDetails,

    isSummaryOnly:
      validTask && !hasFullDetails,

  };

}


// ========================================
// GET TASK DETAILS STATISTICS
// ========================================

export function getTaskDetailsStatistics(task) {

  if (!isValidTaskDetails(task)) {
    return null;
  }

  const summary =
    task.execution_summary;


  return {

    totalSteps:
      summary.total_steps,

    completedSteps:
      summary.completed_steps,

    failedSteps:
      summary.failed_steps,

    pendingSteps:
      summary.pending_steps,

    completionPercentage:
      getTaskCompletionPercentage(task),

    generatedFileCount:
      task.generated_files.length,

    executionTimeSeconds:
      task.execution_time_seconds,

  };

}
