
import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";


// ========================================
// TASK DETAILS SERVICE
// ========================================

import {
  getDemoTaskDetails,
} from "../services/demoTaskDetailsService";


// ========================================
// TASK DETAILS UTILITIES
// ========================================

import {
  TASK_DETAILS_ERROR_CODES,
  normalizeTaskId,
  isValidTaskId,
  createTaskDetailsError,
  normalizeTaskDetailsError,
  isValidTaskDetailsResponse,
  getTaskDetailsLevel,
  getTaskDetailsAvailability,
  getTaskDetailsStatistics,
} from "../utils/taskDetailsUtils";


// ========================================
// INITIAL REQUEST STATE
// ========================================

function createRequestState(
  taskId,
  refreshVersion,
  overrides = {}
) {

  return {

    taskId,

    refreshVersion,

    task: null,

    isLoading: true,

    isRefreshing: false,

    error: null,

    ...overrides,

  };

}


// ========================================
// TASK DETAILS CUSTOM HOOK
// ========================================

export function useTaskDetails(
  taskId,
  {
    requestDetails = getDemoTaskDetails,
    simulateError = false,
    simulateNotFound = false,
  } = {}
) {

  // ======================================
  // NORMALIZE TASK ID
  // ======================================

  const normalizedTaskId =
    normalizeTaskId(taskId);

  const hasValidTaskId =
    isValidTaskId(normalizedTaskId);


  // ======================================
  // REFRESH STATE
  // ======================================

  const [
    refreshVersion,
    setRefreshVersion,
  ] = useState(0);


  // ======================================
  // REQUEST STATE
  // ======================================

  const [
    requestState,
    setRequestState,
  ] = useState(() =>

    createRequestState(
      normalizedTaskId,
      0
    )

  );


  // ======================================
  // ACTIVE REQUEST REFERENCE
  // ======================================

  const activeRequestRef =
    useRef(null);


  // ======================================
  // RETRIEVE TASK DETAILS
  // ======================================

  useEffect(() => {

    // Cancel any previous request.

    activeRequestRef.current?.abort();

    activeRequestRef.current = null;


    // ====================================
    // VALIDATE TASK ID
    // ====================================

    if (!hasValidTaskId) {

      const validationError =
        createTaskDetailsError(

          "The supplied task ID is invalid.",

          TASK_DETAILS_ERROR_CODES
            .INVALID_TASK_ID,

          400

        );


      setRequestState(

        createRequestState(
          normalizedTaskId,
          refreshVersion,
          {
            isLoading: false,

            error:
              normalizeTaskDetailsError(
                validationError
              ),
          }
        )

      );

      return;

    }


    // ====================================
    // VALIDATE REQUEST FUNCTION
    // ====================================

    if (
      typeof requestDetails !== "function"
    ) {

      const configurationError =
        createTaskDetailsError(

          "The task details service is not configured correctly.",

          TASK_DETAILS_ERROR_CODES
            .REQUEST_FAILED

        );


      setRequestState(

        createRequestState(
          normalizedTaskId,
          refreshVersion,
          {
            isLoading: false,

            error:
              normalizeTaskDetailsError(
                configurationError
              ),
          }
        )

      );

      return;

    }


    // ====================================
    // CREATE REQUEST CONTROLLER
    // ====================================

    const controller =
      new AbortController();

    activeRequestRef.current =
      controller;


    // ====================================
    // PREPARE LOADING STATE
    // ====================================

    setRequestState((previous) => {

      const canPreserveTask =

        previous.taskId ===
          normalizedTaskId &&

        previous.task !== null;


      return createRequestState(

        normalizedTaskId,

        refreshVersion,

        {
          task: canPreserveTask
            ? previous.task
            : null,

          isLoading: !canPreserveTask,

          isRefreshing: canPreserveTask,

          error: null,
        }

      );

    });


    // ====================================
    // CHECK CURRENT REQUEST
    // ====================================

    function isCurrentRequest() {

      return (

        activeRequestRef.current ===
          controller &&

        !controller.signal.aborted

      );

    }


    // ====================================
    // ASYNCHRONOUS RETRIEVAL
    // ====================================

    async function retrieveTaskDetails() {

      try {

        const response =
          await requestDetails(

            normalizedTaskId,

            {
              signal: controller.signal,

              simulateError,

              simulateNotFound,
            }

          );


        // Ignore outdated or cancelled
        // responses.

        if (!isCurrentRequest()) {
          return;
        }


        // Validate the response and ensure
        // it belongs to the requested ID.

        if (
          !isValidTaskDetailsResponse(
            response,
            normalizedTaskId
          )
        ) {

          throw createTaskDetailsError(

            "The task details response is incomplete or invalid.",

            TASK_DETAILS_ERROR_CODES
              .INVALID_RESPONSE,

            500

          );

        }


        // ==================================
        // STORE SUCCESSFUL RESPONSE
        // ==================================

        setRequestState(

          createRequestState(
            normalizedTaskId,
            refreshVersion,
            {
              task: response.task,

              isLoading: false,

              isRefreshing: false,

              error: null,
            }
          )

        );

      } catch (requestError) {

        // Ignore requests cancelled by
        // navigation, refresh or unmounting.

        if (!isCurrentRequest()) {
          return;
        }


        const normalizedError =
          normalizeTaskDetailsError(
            requestError
          );


        // ==================================
        // STORE REQUEST ERROR
        // ==================================

        setRequestState((previous) => {

          // Keep previously retrieved data
          // only for retryable refresh errors.

          const canPreserveTask =

            normalizedError.retryable &&

            previous.taskId ===
              normalizedTaskId &&

            previous.task !== null;


          return createRequestState(

            normalizedTaskId,

            refreshVersion,

            {
              task: canPreserveTask
                ? previous.task
                : null,

              isLoading: false,

              isRefreshing: false,

              error: normalizedError,
            }

          );

        });

      } finally {

        if (
          activeRequestRef.current ===
          controller
        ) {

          activeRequestRef.current = null;

        }

      }

    }


    retrieveTaskDetails();


    // ====================================
    // REQUEST CLEANUP
    // ====================================

    return () => {

      controller.abort();

      if (
        activeRequestRef.current ===
        controller
      ) {

        activeRequestRef.current = null;

      }

    };

  }, [
    normalizedTaskId,
    hasValidTaskId,
    refreshVersion,
    requestDetails,
    simulateError,
    simulateNotFound,
  ]);


  // ======================================
  // REFRESH TASK DETAILS
  // ======================================

  const refreshDetails = useCallback(() => {

    if (!hasValidTaskId) {
      return;
    }


    // Cancel an existing request before
    // starting another retrieval.

    activeRequestRef.current?.abort();

    activeRequestRef.current = null;


    setRefreshVersion(
      (previous) => previous + 1
    );

  }, [
    hasValidTaskId,
  ]);


  // ======================================
  // DERIVE CURRENT REQUEST STATE
  // ======================================

  const currentState = useMemo(() => {

    // Immediately hide the previous task
    // when the route changes.

    if (!hasValidTaskId) {

      return createRequestState(

        normalizedTaskId,

        refreshVersion,

        {
          isLoading: false,

          error: normalizeTaskDetailsError(

            createTaskDetailsError(

              "The supplied task ID is invalid.",

              TASK_DETAILS_ERROR_CODES
                .INVALID_TASK_ID,

              400

            )

          ),
        }

      );

    }


    if (
      requestState.taskId !==
      normalizedTaskId
    ) {

      return createRequestState(
        normalizedTaskId,
        refreshVersion
      );

    }


    // Reflect a newly requested refresh
    // before the effect begins.

    if (
      requestState.refreshVersion !==
      refreshVersion
    ) {

      const hasExistingTask =
        requestState.task !== null;


      return createRequestState(

        normalizedTaskId,

        refreshVersion,

        {
          task: requestState.task,

          isLoading: !hasExistingTask,

          isRefreshing: hasExistingTask,

          error: null,
        }

      );

    }


    return requestState;

  }, [
    requestState,
    normalizedTaskId,
    hasValidTaskId,
    refreshVersion,
  ]);


  // ======================================
  // EXTRACT CURRENT STATE
  // ======================================

  const {
    task,
    isLoading,
    isRefreshing,
    error,
  } = currentState;


  // ======================================
  // DERIVE REQUEST STATUS
  // ======================================

  const isBusy =
    isLoading || isRefreshing;

  const hasTask =
    task !== null;

  const hasError =
    error !== null;

  const errorCode =
    error?.code ?? null;


  const isInvalidTaskId =

    errorCode ===

    TASK_DETAILS_ERROR_CODES
      .INVALID_TASK_ID;


  const isNotFound =

    errorCode ===

    TASK_DETAILS_ERROR_CODES
      .TASK_NOT_FOUND;


  const isRequestError =

    errorCode ===

    TASK_DETAILS_ERROR_CODES
      .REQUEST_FAILED;


  const isInvalidResponse =

    errorCode ===

    TASK_DETAILS_ERROR_CODES
      .INVALID_RESPONSE;


  const hasRefreshError =

    hasTask &&

    hasError &&

    !isBusy;


  const canRetry =

    !isBusy &&

    Boolean(error?.retryable);


  const canRefresh =

    hasValidTaskId &&

    !isBusy &&

    !isNotFound;


  // ======================================
  // RETRY FAILED REQUEST
  // ======================================

  const retryDetails = useCallback(() => {

    if (!canRetry) {
      return;
    }

    refreshDetails();

  }, [
    canRetry,
    refreshDetails,
  ]);


  // ======================================
  // TASK DETAILS LEVEL
  // ======================================

  const detailsLevel = useMemo(() => {

    if (!task) {
      return null;
    }

    return getTaskDetailsLevel(task);

  }, [
    task,
  ]);


  // ======================================
  // AVAILABLE TASK INFORMATION
  // ======================================

  const availability = useMemo(() => {

    return getTaskDetailsAvailability(
      task
    );

  }, [
    task,
  ]);


  // ======================================
  // EXECUTION STATISTICS
  // ======================================

  const statistics = useMemo(() => {

    return getTaskDetailsStatistics(
      task
    );

  }, [
    task,
  ]);


  // ======================================
  // EXECUTION SUMMARY
  // ======================================

  const executionSummary =
    task?.execution_summary ?? null;


  // ======================================
  // GENERATED FILE METADATA
  // ======================================

  const generatedFiles = useMemo(() => {

    return Array.isArray(
      task?.generated_files
    )
      ? task.generated_files
      : [];

  }, [
    task,
  ]);


  // ======================================
  // FULL EXECUTION INFORMATION
  // ======================================

  // Preserve null for unavailable details.
  // An unavailable execution plan is not
  // equivalent to an empty execution plan.

  const executionPlan =

    availability.hasFullDetails

      ? task.execution_plan

      : null;


  const executionResults =

    availability.hasFullDetails

      ? task.execution_results

      : null;


  const finalResponse =

    availability.hasFullDetails

      ? task.final_response

      : null;


  const executionErrors =

    availability.hasFullDetails

      ? task.errors

      : null;


  // ======================================
  // RETURN HOOK INTERFACE
  // ======================================

  return {

    // Task information

    taskId: normalizedTaskId,

    task,

    hasTask,

    hasValidTaskId,


    // Request state

    isLoading,

    isRefreshing,

    isBusy,

    error,

    errorMessage:
      error?.message ?? null,

    errorCode,

    hasError,


    // Error classification

    isInvalidTaskId,

    isNotFound,

    isRequestError,

    isInvalidResponse,

    hasRefreshError,

    canRetry,

    canRefresh,


    // Details availability

    detailsLevel,

    availability,

    hasFullDetails:
      availability.hasFullDetails,

    isSummaryOnly:
      availability.isSummaryOnly,


    // Execution information

    statistics,

    executionSummary,

    executionPlan,

    executionResults,

    finalResponse,

    executionErrors,

    generatedFiles,


    // Request actions

    refreshDetails,

    retryDetails,

  };

}
