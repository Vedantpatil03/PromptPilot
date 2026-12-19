
import {
  getDemoHistoryRecord,
} from "./demoHistoryService";

import {
  TASK_DETAILS_REQUEST_DELAY,
  TASK_DETAILS_ERROR_CODES,
  TASK_DETAILS_LEVELS,
  normalizeTaskId,
  isValidTaskId,
  isDemoTaskId,
  createTaskDetailsError,
  isValidTaskDetailsResponse,
} from "../utils/taskDetailsUtils";


// ========================================
// ABORT ERROR
// ========================================

function createAbortError() {

  return new DOMException(
    "The task details request was cancelled.",
    "AbortError"
  );

}


// ========================================
// CHECK REQUEST CANCELLATION
// ========================================

function throwIfAborted(signal) {

  if (signal?.aborted) {
    throw createAbortError();
  }

}


// ========================================
// SIMULATE ASYNCHRONOUS REQUEST
// ========================================

function waitForDemoResponse(
  delay,
  signal
) {

  return new Promise((resolve, reject) => {

    if (signal?.aborted) {

      reject(createAbortError());

      return;

    }


    let timeoutId = null;


    function cleanup() {

      if (timeoutId !== null) {

        clearTimeout(timeoutId);

        timeoutId = null;

      }

      signal?.removeEventListener(
        "abort",
        handleAbort
      );

    }


    function handleAbort() {

      cleanup();

      reject(createAbortError());

    }


    timeoutId = setTimeout(() => {

      cleanup();

      resolve();

    }, delay);


    signal?.addEventListener(
      "abort",
      handleAbort,
      { once: true }
    );

  });

}


// ========================================
// BUILD SUMMARY-ONLY TASK DETAILS
// ========================================

function createDemoTaskDetails(record) {

  return {

    // Preserve all original historical
    // task metadata.

    ...record,


    // Explicitly identify this record
    // as summary-only demonstration data.

    details_level:
      TASK_DETAILS_LEVELS.SUMMARY,


    // The existing history fixtures do not
    // contain actual execution plans or
    // individual agent outputs.
    //
    // Use null rather than inventing data
    // or suggesting these results are empty.

    execution_plan: null,

    execution_results: null,

    final_response: null,

    errors: null,

  };

}


// ========================================
// RETRIEVE DEMONSTRATION TASK DETAILS
// ========================================

export async function getDemoTaskDetails(
  taskId,
  {
    signal,
    simulateError = false,
    simulateNotFound = false,
  } = {}
) {

  // ======================================
  // CHECK REQUEST CANCELLATION
  // ======================================

  throwIfAborted(signal);


  // ======================================
  // NORMALIZE AND VALIDATE TASK ID
  // ======================================

  const normalizedTaskId =
    normalizeTaskId(taskId);


  if (!isValidTaskId(normalizedTaskId)) {

    throw createTaskDetailsError(

      "The supplied task ID is invalid.",

      TASK_DETAILS_ERROR_CODES.INVALID_TASK_ID,

      400

    );

  }


  // ======================================
  // SIMULATE NETWORK DELAY
  // ======================================

  await waitForDemoResponse(
    TASK_DETAILS_REQUEST_DELAY,
    signal
  );

  throwIfAborted(signal);


  // ======================================
  // SIMULATE REQUEST FAILURE
  // ======================================

  if (simulateError) {

    throw createTaskDetailsError(

      "Unable to retrieve demonstration task details. Please try again.",

      TASK_DETAILS_ERROR_CODES.REQUEST_FAILED,

      503

    );

  }


  // ======================================
  // HANDLE BACKEND TASK IDS IN DEMO MODE
  // ======================================

  if (!isDemoTaskId(normalizedTaskId)) {

    throw createTaskDetailsError(

      "This task is not available in demonstration history. Backend task retrieval will be enabled during frontend-backend integration.",

      TASK_DETAILS_ERROR_CODES.TASK_NOT_FOUND,

      404

    );

  }


  // ======================================
  // RETRIEVE EXISTING HISTORY RECORD
  // ======================================

  const record = simulateNotFound
    ? null
    : getDemoHistoryRecord(
        normalizedTaskId
      );


  // ======================================
  // HANDLE MISSING TASK
  // ======================================

  if (!record) {

    throw createTaskDetailsError(

      "The requested task was not found in demonstration history.",

      TASK_DETAILS_ERROR_CODES.TASK_NOT_FOUND,

      404

    );

  }


  // ======================================
  // PREPARE TASK DETAILS RESPONSE
  // ======================================

  const response = {

    success: true,

    task: createDemoTaskDetails(
      record
    ),

  };


  // ======================================
  // VALIDATE RESPONSE
  // ======================================

  if (
    !isValidTaskDetailsResponse(
      response,
      normalizedTaskId
    )
  ) {

    throw createTaskDetailsError(

      "The demonstration task details response is invalid.",

      TASK_DETAILS_ERROR_CODES.INVALID_RESPONSE,

      500

    );

  }


  // ======================================
  // FINAL CANCELLATION CHECK
  // ======================================

  throwIfAborted(signal);


  // ======================================
  // RETURN VALIDATED RESPONSE
  // ======================================

  return response;

}
