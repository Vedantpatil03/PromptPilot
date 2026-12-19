import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";


// ========================================
// HISTORY SERVICES
// ========================================

import {
  getDemoTaskHistory,
  getDemoHistoryStatistics,
} from "../services/demoHistoryService";


// ========================================
// HISTORY UTILITIES
// ========================================

import {
  HISTORY_PAGE_SIZE,
  normalizeHistoryFilter,
  normalizeHistorySort,
  normalizeHistoryPage,
  normalizeHistoryPageSize,
  isValidHistoryResponse,
} from "../utils/historyUtils";


// ========================================
// HOOK CONFIGURATION
// ========================================

const SEARCH_DEBOUNCE_DELAY = 350;

const DEFAULT_STATUS = "all";

const DEFAULT_SORT = "newest";


// ========================================
// EMPTY HISTORY STATISTICS
// ========================================

function createEmptyStatistics() {
  return {
    totalTasks: 0,

    completedTasks: 0,

    partiallyCompletedTasks: 0,

    partiallyFailedTasks: 0,

    partialTasks: 0,

    failedTasks: 0,

    unknownTasks: 0,

    generatedFiles: 0,

    successRate: null,
  };
}


// ========================================
// DEFAULT FILTER CONFIGURATION
// ========================================

function createDefaultFilters() {
  return {
    search: "",

    status: DEFAULT_STATUS,

    sort: DEFAULT_SORT,

    page: 1,

    pageSize: HISTORY_PAGE_SIZE,
  };
}


// ========================================
// TASK HISTORY CUSTOM HOOK
// ========================================

export function useTaskHistory({
  requestHistory = getDemoTaskHistory,

  requestStatistics = getDemoHistoryStatistics,

  simulateError = false,

  simulateEmpty = false,
} = {}) {

  // ======================================
  // FILTER STATE
  // ======================================

  const [filters, setFilters] = useState(
    createDefaultFilters
  );

  const [
    debouncedSearch,
    setDebouncedSearch,
  ] = useState("");

  const {
    search,
    status,
    sort,
    page,
    pageSize,
  } = filters;


  // ======================================
  // REQUEST STATE
  // ======================================

  const [history, setHistory] =
    useState(null);

  const [isLoading, setIsLoading] =
    useState(true);

  const [error, setError] =
    useState(null);

  const [
    refreshVersion,
    setRefreshVersion,
  ] = useState(0);


  // ======================================
  // STATISTICS STATE
  // ======================================

  const [statistics, setStatistics] =
    useState(null);

  const [
    isStatisticsLoading,
    setIsStatisticsLoading,
  ] = useState(true);

  const [
    statisticsError,
    setStatisticsError,
  ] = useState(null);


  // ======================================
  // REQUEST REFERENCES
  // ======================================

  const activeRequestRef =
    useRef(null);

  const activeStatisticsRequestRef =
    useRef(null);


  // ======================================
  // SEARCH DEBOUNCING
  // ======================================

  const normalizedSearch =
    search.trim();

  const isSearching =
    normalizedSearch !== debouncedSearch;

  useEffect(() => {

    if (
      normalizedSearch === debouncedSearch
    ) {
      return;
    }

    const timeoutId = setTimeout(() => {

      setDebouncedSearch(
        normalizedSearch
      );

    }, SEARCH_DEBOUNCE_DELAY);

    return () => {

      clearTimeout(timeoutId);

    };

  }, [
    normalizedSearch,
    debouncedSearch,
  ]);


  // ======================================
  // LOAD TASK HISTORY
  // ======================================

  useEffect(() => {

    // Wait until the user finishes typing
    // before requesting filtered history.

    if (isSearching) {

      setIsLoading(true);

      setError(null);

      setHistory(null);

      return;
    }


    // Validate the request function.

    if (
      typeof requestHistory !== "function"
    ) {

      setHistory(null);

      setError(
        "The task history service is unavailable."
      );

      setIsLoading(false);

      return;
    }


    // Cancel any previous active request.

    activeRequestRef.current?.abort();

    const controller =
      new AbortController();

    activeRequestRef.current =
      controller;


    // Prepare the loading state.

    setIsLoading(true);

    setError(null);

    setHistory(null);


    // Check whether this request is
    // still the current active request.

    function isCurrentRequest() {
      return (
        activeRequestRef.current ===
          controller &&

        !controller.signal.aborted
      );
    }


    // ====================================
    // ASYNCHRONOUS HISTORY REQUEST
    // ====================================

    async function loadHistory() {

      try {

        const response =
          await requestHistory(
            {
              page,

              pageSize,

              status,

              search: debouncedSearch,

              sort,
            },
            {
              signal: controller.signal,

              simulateError,

              simulateEmpty,
            }
          );


        // Ignore outdated responses.

        if (!isCurrentRequest()) {
          return;
        }


        // Validate the service response.

        if (
          !isValidHistoryResponse(response)
        ) {

          throw new Error(
            "The history service returned an invalid response."
          );

        }


        // Store the validated history.

        setHistory(response);

      } catch (requestError) {

        if (!isCurrentRequest()) {
          return;
        }

        const message =
          requestError instanceof Error &&
          requestError.message
            ? requestError.message
            : "Unable to retrieve task history.";

        setHistory(null);

        setError(message);

      } finally {

        if (isCurrentRequest()) {

          activeRequestRef.current =
            null;

          setIsLoading(false);

        }

      }

    }


    loadHistory();


    // Cancel the request when filters
    // change or the component unmounts.

    return () => {

      controller.abort();

      if (
        activeRequestRef.current ===
        controller
      ) {

        activeRequestRef.current =
          null;

      }

    };

  }, [

    requestHistory,

    page,

    pageSize,

    status,

    debouncedSearch,

    sort,

    isSearching,

    refreshVersion,

    simulateError,

    simulateEmpty,

  ]);


  // ======================================
  // LOAD HISTORY STATISTICS
  // ======================================

  useEffect(() => {

    activeStatisticsRequestRef.current
      ?.abort();

    const controller =
      new AbortController();

    activeStatisticsRequestRef.current =
      controller;

    setIsStatisticsLoading(true);

    setStatisticsError(null);

    setStatistics(null);


    function isCurrentRequest() {

      return (
        activeStatisticsRequestRef.current ===
          controller &&

        !controller.signal.aborted
      );

    }


    async function loadStatistics() {

      try {

        if (simulateError) {

          throw new Error(
            "Unable to retrieve demonstration statistics."
          );

        }

        if (simulateEmpty) {

          if (isCurrentRequest()) {

            setStatistics(
              createEmptyStatistics()
            );

          }

          return;
        }


        if (
          typeof requestStatistics !==
          "function"
        ) {

          throw new Error(
            "The history statistics service is unavailable."
          );

        }


        const response =
          await requestStatistics({
            signal: controller.signal,
          });


        if (!isCurrentRequest()) {
          return;
        }


        // Validate the statistics structure.

        const countFields = [
          "totalTasks",

          "completedTasks",

          "partiallyCompletedTasks",

          "partiallyFailedTasks",

          "partialTasks",

          "failedTasks",

          "unknownTasks",

          "generatedFiles",
        ];

        const validCounts =
          response &&
          typeof response === "object" &&
          countFields.every((field) =>

            Number.isInteger(
              response[field]
            ) &&

            response[field] >= 0

          );

        if (!validCounts) {

          throw new Error(
            "The history statistics response is invalid."
          );

        }


        const validPartialCount =
          response.partialTasks ===
            response.partiallyCompletedTasks +
            response.partiallyFailedTasks;

        const validTotalCount =
          response.totalTasks ===
            response.completedTasks +
            response.partialTasks +
            response.failedTasks +
            response.unknownTasks;

        const expectedSuccessRate =
          response.totalTasks > 0
            ? Math.round(
                (
                  response.completedTasks /
                  response.totalTasks
                ) * 100
              )
            : null;

        if (
          !validPartialCount ||

          !validTotalCount ||

          response.successRate !==
            expectedSuccessRate
        ) {

          throw new Error(
            "The history statistics contain inconsistent values."
          );

        }

        setStatistics(response);

      } catch (requestError) {

        if (!isCurrentRequest()) {
          return;
        }

        setStatistics(null);

        setStatisticsError(
          requestError instanceof Error
            ? requestError.message
            : "Unable to retrieve history statistics."
        );

      } finally {

        if (isCurrentRequest()) {

          activeStatisticsRequestRef.current =
            null;

          setIsStatisticsLoading(false);

        }

      }

    }


    loadStatistics();


    return () => {

      controller.abort();

      if (
        activeStatisticsRequestRef.current ===
        controller
      ) {

        activeStatisticsRequestRef.current =
          null;

      }

    };

  }, [

    requestStatistics,

    refreshVersion,

    simulateError,

    simulateEmpty,

  ]);


  // ======================================
  // HANDLE SEARCH CHANGE
  // ======================================

  const setSearch = useCallback(
    (value) => {

      const nextSearch =
        typeof value === "string"
          ? value
          : "";

      setFilters((previous) => {

        if (
          previous.search === nextSearch
        ) {
          return previous;
        }

        return {
          ...previous,

          search: nextSearch,

          page: 1,
        };

      });

    },
    []
  );


  // ======================================
  // HANDLE STATUS FILTER
  // ======================================

  const setStatus = useCallback(
    (value) => {

      const nextStatus =
        normalizeHistoryFilter(value);

      setFilters((previous) => {

        if (
          previous.status === nextStatus
        ) {
          return previous;
        }

        return {
          ...previous,

          status: nextStatus,

          page: 1,
        };

      });

    },
    []
  );


  // ======================================
  // HANDLE SORT CHANGE
  // ======================================

  const setSort = useCallback(
    (value) => {

      const nextSort =
        normalizeHistorySort(value);

      setFilters((previous) => {

        if (
          previous.sort === nextSort
        ) {
          return previous;
        }

        return {
          ...previous,

          sort: nextSort,

          page: 1,
        };

      });

    },
    []
  );


  // ======================================
  // HANDLE PAGE SIZE CHANGE
  // ======================================

  const setPageSize = useCallback(
    (value) => {

      const nextPageSize =
        normalizeHistoryPageSize(value);

      setFilters((previous) => {

        if (
          previous.pageSize ===
          nextPageSize
        ) {
          return previous;
        }

        return {
          ...previous,

          pageSize: nextPageSize,

          page: 1,
        };

      });

    },
    []
  );


  // ======================================
  // HANDLE PAGE CHANGE
  // ======================================

  const setPage = useCallback(
    (value) => {

      if (
        isLoading ||
        isSearching ||
        error ||
        !history
      ) {
        return;
      }

      const nextPage = Math.min(

        normalizeHistoryPage(value),

        Math.max(
          history.total_pages,
          1
        )

      );

      setFilters((previous) => {

        if (
          previous.page === nextPage
        ) {
          return previous;
        }

        return {
          ...previous,

          page: nextPage,
        };

      });

    },
    [
      isLoading,
      isSearching,
      error,
      history,
    ]
  );


  // ======================================
  // PREVIOUS PAGE
  // ======================================

  const goToPreviousPage = useCallback(
    () => {

      if (
        history?.has_previous_page
      ) {

        setPage(
          history.page - 1
        );

      }

    },
    [
      history,
      setPage,
    ]
  );


  // ======================================
  // NEXT PAGE
  // ======================================

  const goToNextPage = useCallback(
    () => {

      if (
        history?.has_next_page
      ) {

        setPage(
          history.page + 1
        );

      }

    },
    [
      history,
      setPage,
    ]
  );


  // ======================================
  // CLEAR SEARCH AND FILTERS
  // ======================================

  const clearFilters = useCallback(
    () => {

      setDebouncedSearch("");

      setFilters((previous) => ({
        ...previous,

        search: "",

        status: DEFAULT_STATUS,

        sort: DEFAULT_SORT,

        page: 1,
      }));

    },
    []
  );


  // ======================================
  // RESET ALL HISTORY CONTROLS
  // ======================================

  const resetFilters = useCallback(
    () => {

      setDebouncedSearch("");

      setFilters(
        createDefaultFilters()
      );

    },
    []
  );


  // ======================================
  // REFRESH HISTORY
  // ======================================

  const refreshHistory = useCallback(
    (options) => {

      // A deletion may remove the last item on the last page.
      // Reset to page one while retaining search and status filters.
      if (options?.resetPage === true) {
        setFilters((previous) => ({ ...previous, page: 1 }));
      }

      activeRequestRef.current?.abort();

      activeStatisticsRequestRef.current
        ?.abort();

      setIsLoading(true);

      setIsStatisticsLoading(true);

      setError(null);

      setStatisticsError(null);

      setRefreshVersion(
        (previous) => previous + 1
      );

    },
    []
  );


  // ======================================
  // RETRY FAILED REQUEST
  // ======================================

  const retryHistory = useCallback(
    () => {

      refreshHistory();

    },
    [
      refreshHistory,
    ]
  );


  // ======================================
  // DERIVED TASK RECORDS
  // ======================================

  const tasks = useMemo(
    () => {

      return Array.isArray(
        history?.tasks
      )
        ? history.tasks
        : [];

    },
    [
      history,
    ]
  );


  // ======================================
  // DERIVED PAGINATION
  // ======================================

  const pagination = useMemo(
    () => {

      if (!history) {

        return {
          page,

          pageSize,

          totalTasks: 0,

          totalPages: 0,

          hasNextPage: false,

          hasPreviousPage: false,

          startIndex: 0,

          endIndex: 0,
        };

      }

      const hasRecords =
        history.tasks.length > 0;

      const offset =
        (history.page - 1) *
        history.page_size;

      return {

        page: history.page,

        pageSize: history.page_size,

        totalTasks: history.total_tasks,

        totalPages: history.total_pages,

        hasNextPage:
          history.has_next_page,

        hasPreviousPage:
          history.has_previous_page,

        startIndex: hasRecords
          ? offset + 1
          : 0,

        endIndex: hasRecords
          ? offset + history.tasks.length
          : 0,

      };

    },
    [
      history,
      page,
      pageSize,
    ]
  );


  // ======================================
  // DERIVED UI STATES
  // ======================================

  const hasFilters =
    Boolean(normalizedSearch) ||
    status !== DEFAULT_STATUS;

  const hasCustomSort =
    sort !== DEFAULT_SORT;

  const isBusy =
    isLoading || isSearching;

  const isEmpty =
    !isBusy &&
    !error &&
    history !== null &&
    history.total_tasks === 0;

  const hasNoMatchingTasks =
    isEmpty && hasFilters;

  const hasNoHistory =
    isEmpty && !hasFilters;


  // ======================================
  // RETURN HOOK INTERFACE
  // ======================================

  return {

    // Task data

    history,

    tasks,

    statistics,


    // Request state

    isLoading,

    isSearching,

    isBusy,

    error,

    isStatisticsLoading,

    statisticsError,


    // Filter state

    search,

    status,

    sort,

    page: pagination.page,

    pageSize,

    hasFilters,

    hasCustomSort,


    // Pagination state

    pagination,

    totalTasks: pagination.totalTasks,

    totalPages: pagination.totalPages,

    hasNextPage:
      pagination.hasNextPage,

    hasPreviousPage:
      pagination.hasPreviousPage,


    // Empty states

    isEmpty,

    hasNoMatchingTasks,

    hasNoHistory,


    // Filter actions

    setSearch,

    setStatus,

    setSort,

    setPage,

    setPageSize,

    clearFilters,

    resetFilters,


    // Pagination actions

    goToPreviousPage,

    goToNextPage,


    // Request actions

    refreshHistory,

    retryHistory,

  };

}
