import {
  useState,
  useRef,
  useEffect,
  useCallback,
} from "react";

import { removeDeletedTaskResult } from "../services/taskDeletionClient";

import {
  validateTaskRequest,
} from "../utils/taskValidation";


// ========================================
// SUPPORTED WORKFLOW STATUSES
// ========================================

const VALID_WORKFLOW_STATUSES = new Set([

  "completed",

  "partially_completed",

  "partially_failed",

  "failed",

]);


// ========================================
// INITIAL VALIDATION ERRORS
// ========================================

const INITIAL_VALIDATION_ERRORS = {

  prompt: null,

  file: null,

};


// ========================================
// VALIDATE EXECUTION RESPONSE
// ========================================

function validateTaskResponse(result) {

  if (
    !result ||
    typeof result !== "object" ||
    Array.isArray(result)
  ) {

    throw new Error(
      "The execution service returned an invalid response."
    );

  }


  // Validate task identifier.

  if (
    typeof result.task_id !== "string" ||
    !result.task_id.trim()
  ) {

    throw new Error(
      "The execution response does not contain a valid task ID."
    );

  }


  // Validate workflow status.

  if (
    !VALID_WORKFLOW_STATUSES.has(
      result.status
    )
  ) {

    throw new Error(
      "The execution service returned an unsupported workflow status."
    );

  }


  // Validate success flag.

  if (
    typeof result.success !== "boolean"
  ) {

    throw new Error(
      "The execution response is missing its success status."
    );

  }


  // Validate response collections.

  const requiredCollections = [

    "execution_plan",

    "execution_results",

    "generated_files",

    "errors",

  ];

  for (const field of requiredCollections) {

    if (!Array.isArray(result[field])) {

      throw new Error(
        `The execution response contains an invalid ${field} field.`
      );

    }

  }


  // Validate execution summary.

  const summary =
    result.execution_summary;

  if (
    !summary ||
    typeof summary !== "object"
  ) {

    throw new Error(
      "The execution response is missing its execution summary."
    );

  }


  const summaryFields = [

    "total_steps",

    "completed_steps",

    "failed_steps",

    "pending_steps",

  ];

  for (const field of summaryFields) {

    if (
      !Number.isInteger(summary[field]) ||
      summary[field] < 0
    ) {

      throw new Error(
        `Invalid execution summary field: ${field}.`
      );

    }

  }


  // Verify execution summary consistency.

  const accountedSteps =
    summary.completed_steps +
    summary.failed_steps +
    summary.pending_steps;

  if (
    accountedSteps !== summary.total_steps
  ) {

    throw new Error(
      "The execution summary contains inconsistent step counts."
    );

  }


  // Validate final response.

  if (
    typeof result.final_response !== "string"
  ) {

    throw new Error(
      "The execution response contains invalid final content."
    );

  }


  // Validate execution duration.

  if (
    !Number.isFinite(
      result.execution_time_seconds
    ) ||
    result.execution_time_seconds < 0
  ) {

    throw new Error(
      "The execution response contains an invalid execution duration."
    );

  }


  return result;

}


// ========================================
// TASK EXECUTION STATE MANAGEMENT HOOK
// ========================================

export function useTasks({
  requestExecution,
} = {}) {

  // ========================================
  // EXECUTION STATE
  // ========================================

  const [isExecuting, setIsExecuting] =
    useState(false);

  const [result, setResult] =
    useState(null);

  const [error, setError] =
    useState(null);


  // ========================================
  // VALIDATION STATE
  // ========================================

  const [
    validationErrors,
    setValidationErrors,
  ] = useState({
    ...INITIAL_VALIDATION_ERRORS,
  });


  // ========================================
  // FAILED REQUEST STATE
  // ========================================

  const [
    failedRequest,
    setFailedRequest,
  ] = useState(null);


  // ========================================
  // EXECUTION TIMING STATE
  // ========================================

  const [
    elapsedSeconds,
    setElapsedSeconds,
  ] = useState(0);


  // ========================================
  // REQUEST LIFECYCLE REFERENCES
  // ========================================

  const activeRequestRef = useRef(null);

  const mountedRef = useRef(false);

  const startTimeRef = useRef(null);


  // ========================================
  // COMPONENT LIFECYCLE CLEANUP
  // ========================================

  useEffect(() => {

    mountedRef.current = true;

    return () => {

      mountedRef.current = false;

      activeRequestRef.current?.abort();

      activeRequestRef.current = null;

      startTimeRef.current = null;

    };

  }, []);


  // ========================================
  // EXECUTION ELAPSED TIME TRACKING
  // ========================================

  useEffect(() => {

    if (!isExecuting) {
      return;
    }

    const timer = setInterval(() => {

      if (
        startTimeRef.current === null
      ) {
        return;
      }

      const elapsed =
        (performance.now() -
          startTimeRef.current) / 1000;

      setElapsedSeconds(elapsed);

    }, 250);


    return () => {

      clearInterval(timer);

    };

  }, [isExecuting]);


  // ========================================
  // CLEAR VALIDATION ERRORS
  // ========================================

  const clearValidationErrors =
    useCallback((field) => {

      if (
        field === "prompt" ||
        field === "file"
      ) {

        setValidationErrors(
          (previousErrors) => ({

            ...previousErrors,

            [field]: null,

          })
        );

        return;

      }

      setValidationErrors({
        ...INITIAL_VALIDATION_ERRORS,
      });

    }, []);


  // ========================================
  // EXECUTE VALIDATED TASK REQUEST
  // ========================================

  const executeRequest = useCallback(
    async (request) => {

      // Prevent duplicate requests.

      if (
        activeRequestRef.current ||
        !mountedRef.current
      ) {

        return null;

      }


      // Create cancellation controller.

      const controller =
        new AbortController();

      activeRequestRef.current =
        controller;


      // Initialize execution state.

      startTimeRef.current =
        performance.now();

      setElapsedSeconds(0);

      setIsExecuting(true);

      setResult(null);

      setError(null);

      setFailedRequest(null);


      try {

        // Verify execution service.

        if (
          typeof requestExecution !==
          "function"
        ) {

          throw new Error(
            "Task execution service is not connected."
          );

        }


        // Execute the task.

        const response =
          await requestExecution(

            {
              prompt: request.prompt,
              file: request.file,
            },

            {
              signal: controller.signal,
            }

          );


        // Ignore cancelled or outdated requests.

        if (
          !mountedRef.current ||
          controller.signal.aborted ||
          activeRequestRef.current !== controller
        ) {

          return null;

        }


        // Validate execution response.

        const validatedResponse =
          validateTaskResponse(response);


        // Preserve all valid workflow outcomes,
        // including partially failed or failed tasks.

        setResult(validatedResponse);

        return validatedResponse;

      } catch (executionError) {

        // Ignore cancelled or outdated requests.

        if (
          !mountedRef.current ||
          controller.signal.aborted ||
          activeRequestRef.current !== controller
        ) {

          return null;

        }


        // Store execution request error.

        setError(

          executionError?.message ||
          "Unable to execute the task. Please try again."

        );


        // Preserve the request for manual retry.

        setFailedRequest(request);

        return null;

      } finally {

        // Update only the active request.

        if (
          activeRequestRef.current === controller
        ) {

          activeRequestRef.current = null;

          if (mountedRef.current) {

            if (
              startTimeRef.current !== null
            ) {

              setElapsedSeconds(

                (performance.now() -
                  startTimeRef.current) / 1000

              );

            }

            setIsExecuting(false);

          }

          startTimeRef.current = null;

        }

      }

    },
    [requestExecution]
  );


  // ========================================
  // VALIDATE AND SUBMIT NEW TASK
  // ========================================

  const executeTask = useCallback(
    async ({
      prompt = "",
      file = null,
      selectedTemplate = null,
    } = {}) => {

      if (
        activeRequestRef.current ||
        !mountedRef.current
      ) {

        return null;

      }


      // Validate the complete task request.

      const validation =
        validateTaskRequest({

          prompt,

          file,

          selectedTemplate,

        });


      setValidationErrors(
        validation.errors
      );


      // Stop invalid requests.

      if (!validation.valid) {

        return null;

      }


      // Execute the validated request.

      return executeRequest(
        validation.data
      );

    },
    [executeRequest]
  );


  // ========================================
  // RETRY FAILED REQUEST
  // ========================================

  const retryTask = useCallback(
    async () => {

      if (
        !failedRequest ||
        activeRequestRef.current ||
        !mountedRef.current
      ) {

        return null;

      }


      // Revalidate the preserved request.

      const validation =
        validateTaskRequest(
          failedRequest
        );

      setValidationErrors(
        validation.errors
      );

      if (!validation.valid) {

        return null;

      }


      // Retry the original request.

      return executeRequest(
        validation.data
      );

    },
    [
      failedRequest,
      executeRequest,
    ]
  );


  // ========================================
  // RESET EXECUTION STATE
  // ========================================

  const resetExecution =
    useCallback(() => {

      // Do not reset an active execution.

      if (activeRequestRef.current) {

        return false;

      }

      setResult(null);

      setError(null);

      setFailedRequest(null);

      setIsExecuting(false);

      setElapsedSeconds(0);

      setValidationErrors({
        ...INITIAL_VALIDATION_ERRORS,
      });

      startTimeRef.current = null;

      return true;

    }, []);


  // Discard only the deleted task's result. Do not clear unrelated
  // drafts/results or cancel a newly started workspace execution.
  const discardTaskResult = useCallback((taskId) => {
    setResult((previous) => removeDeletedTaskResult(previous, taskId));
  }, []);


  // ========================================
  // DERIVED EXECUTION STATUS
  // ========================================

  const status = isExecuting

    ? "running"

    : result

      ? result.status

      : error

        ? "request_failed"

        : "idle";


  // ========================================
  // GENERATED OUTPUT INFORMATION
  // ========================================

  const generatedFiles =
    result?.generated_files || [];

  const executionPlan =
    result?.execution_plan || [];

  const executionResults =
    result?.execution_results || [];

  const executionSummary =
    result?.execution_summary || null;


  // ========================================
  // EXPOSE TASK EXECUTION STATE
  // ========================================

  return {

    // Execution state

    isExecuting,

    status,

    result,

    error,

    elapsedSeconds: (isExecuting || result || error) ? elapsedSeconds : 0,


    // Validation state

    validationErrors,

    clearValidationErrors,


    // Execution output

    generatedFiles,

    executionPlan,

    executionResults,

    executionSummary,


    // Execution actions

    executeTask,

    retryTask,

    resetExecution,

    discardTaskResult,

    canRetry: Boolean(failedRequest),

  };

}
