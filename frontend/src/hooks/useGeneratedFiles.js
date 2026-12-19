
import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";

import {
  getDemoGeneratedFiles,
  requestDemoGeneratedFilesStatistics,
} from "../services/demoGeneratedFilesService";

import {
  GENERATED_FILES_PAGE_SIZE,
  normalizeGeneratedFileFilter,
  normalizeGeneratedFileSort,
  normalizeGeneratedFilesPage,
  normalizeGeneratedFilesPageSize,
  isValidGeneratedFilesResponse,
  isValidGeneratedFilesStatistics,
} from "../utils/generatedFilesUtils";


// ========================================
// SEARCH CONFIGURATION
// ========================================

const SEARCH_DEBOUNCE_DELAY = 350;


// ========================================
// DEFAULT FILTER CONFIGURATION
// ========================================

const DEFAULT_FILTERS = {
  search: "",
  fileType: "all",
  sort: "newest",
  page: 1,
  pageSize: GENERATED_FILES_PAGE_SIZE,
};


// ========================================
// CREATE EMPTY PAGINATION
// ========================================

function createEmptyPagination(
  pageSize = GENERATED_FILES_PAGE_SIZE
) {
  return {
    page: 1,
    pageSize,
    totalFiles: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
    startIndex: 0,
    endIndex: 0,
  };
}


// ========================================
// NORMALIZE ERROR MESSAGE
// ========================================

function getErrorMessage(error, fallback) {
  return (
    typeof error?.message === "string" &&
    error.message.trim()
  )
    ? error.message
    : fallback;
}


// ========================================
// GENERATED FILES CUSTOM HOOK
// ========================================

export function useGeneratedFiles({
  requestFiles = getDemoGeneratedFiles,
  requestStatistics =
    requestDemoGeneratedFilesStatistics,
  simulateError = false,
  simulateEmpty = false,
} = {}) {

  // ======================================
  // FILTER AND SEARCH STATE
  // ======================================

  const [filters, setFilters] = useState(
    () => ({ ...DEFAULT_FILTERS })
  );

  const [debouncedSearch, setDebouncedSearch] =
    useState("");

  const {
    search,
    fileType,
    sort,
    page,
    pageSize,
  } = filters;


  // ======================================
  // GENERATED FILES STATE
  // ======================================

  const [fileResponse, setFileResponse] =
    useState(null);

  const [isLoading, setIsLoading] =
    useState(true);

  const [error, setError] =
    useState(null);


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
  // REFRESH STATE
  // ======================================

  const [filesRefreshVersion, setFilesRefreshVersion] =
    useState(0);

  const [
    statisticsRefreshVersion,
    setStatisticsRefreshVersion,
  ] = useState(0);


  // ======================================
  // ACTIVE REQUEST REFERENCES
  // ======================================

  const activeFilesRequestRef =
    useRef(null);

  const activeStatisticsRequestRef =
    useRef(null);


  // ======================================
  // CANCEL ACTIVE FILE REQUEST
  // ======================================

  const cancelFilesRequest = useCallback(() => {
    activeFilesRequestRef.current?.abort();
    activeFilesRequestRef.current = null;
  }, []);


  // ======================================
  // CANCEL ACTIVE STATISTICS REQUEST
  // ======================================

  const cancelStatisticsRequest = useCallback(() => {
    activeStatisticsRequestRef.current?.abort();
    activeStatisticsRequestRef.current = null;
  }, []);


  // ======================================
  // SEARCH DEBOUNCING
  // ======================================

  const normalizedSearch = search.trim();

  const isSearching =
    normalizedSearch !== debouncedSearch;

  useEffect(() => {

    if (normalizedSearch === debouncedSearch) {
      return;
    }

    const timeoutId = setTimeout(() => {

      setDebouncedSearch(normalizedSearch);

    }, SEARCH_DEBOUNCE_DELAY);

    return () => {
      clearTimeout(timeoutId);
    };

  }, [normalizedSearch, debouncedSearch]);


  // ======================================
  // RETRIEVE GENERATED FILE RECORDS
  // ======================================

  useEffect(() => {

    // Cancel any previous file request.

    cancelFilesRequest();

    // Wait until the search input settles.

    if (isSearching) {
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();

    activeFilesRequestRef.current =
      controller;

    setIsLoading(true);
    setError(null);
    setFileResponse(null);


    async function loadGeneratedFiles() {

      try {

        if (typeof requestFiles !== "function") {
          throw new Error(
            "Generated files service is unavailable."
          );
        }

        const response = await requestFiles(
          {
            page,
            pageSize,
            search: debouncedSearch,
            fileType,
            sort,
          },
          {
            signal: controller.signal,
            simulateError,
            simulateEmpty,
          }
        );


        // Ignore cancelled or outdated requests.

        if (
          controller.signal.aborted ||
          activeFilesRequestRef.current !==
            controller
        ) {
          return;
        }


        // Validate the returned response.

        if (
          !isValidGeneratedFilesResponse(response)
        ) {
          throw new Error(
            "Invalid generated files response."
          );
        }

        const expectedPage =
          response.total_pages === 0
            ? 1
            : Math.min(
                page,
                response.total_pages
              );

        if (
          response.page_size !== pageSize ||
          response.page !== expectedPage
        ) {
          throw new Error(
            "Generated files pagination does not match the request."
          );
        }


        // Store the validated response.

        setFileResponse(response);

      } catch (requestError) {

        if (
          controller.signal.aborted ||
          activeFilesRequestRef.current !==
            controller
        ) {
          return;
        }

        setFileResponse(null);

        setError(
          getErrorMessage(
            requestError,
            "Unable to retrieve generated files."
          )
        );

      } finally {

        if (
          activeFilesRequestRef.current ===
          controller
        ) {

          activeFilesRequestRef.current = null;

          if (!controller.signal.aborted) {
            setIsLoading(false);
          }

        }

      }

    }

    loadGeneratedFiles();


    // Cancel request during cleanup.

    return () => {

      controller.abort();

      if (
        activeFilesRequestRef.current ===
        controller
      ) {
        activeFilesRequestRef.current = null;
      }

    };

  }, [
    page,
    pageSize,
    debouncedSearch,
    fileType,
    sort,
    isSearching,
    filesRefreshVersion,
    requestFiles,
    simulateError,
    simulateEmpty,
    cancelFilesRequest,
  ]);


  // ======================================
  // RETRIEVE OVERALL FILE STATISTICS
  // ======================================

  useEffect(() => {

    cancelStatisticsRequest();

    const controller = new AbortController();

    activeStatisticsRequestRef.current =
      controller;

    setIsStatisticsLoading(true);
    setStatisticsError(null);
    setStatistics(null);


    async function loadStatistics() {

      try {

        if (
          typeof requestStatistics !== "function"
        ) {
          throw new Error(
            "File statistics service is unavailable."
          );
        }

        const response = await requestStatistics({
          signal: controller.signal,
          simulateError,
          simulateEmpty,
        });


        // Ignore outdated statistics responses.

        if (
          controller.signal.aborted ||
          activeStatisticsRequestRef.current !==
            controller
        ) {
          return;
        }


        // Validate statistics.

        if (
          !isValidGeneratedFilesStatistics(response)
        ) {
          throw new Error(
            "Invalid generated file statistics."
          );
        }

        setStatistics(response);

      } catch (requestError) {

        if (
          controller.signal.aborted ||
          activeStatisticsRequestRef.current !==
            controller
        ) {
          return;
        }

        setStatistics(null);

        setStatisticsError(
          getErrorMessage(
            requestError,
            "Unable to retrieve file statistics."
          )
        );

      } finally {

        if (
          activeStatisticsRequestRef.current ===
          controller
        ) {

          activeStatisticsRequestRef.current = null;

          if (!controller.signal.aborted) {
            setIsStatisticsLoading(false);
          }

        }

      }

    }

    loadStatistics();


    // Cancel statistics request during cleanup.

    return () => {

      controller.abort();

      if (
        activeStatisticsRequestRef.current ===
        controller
      ) {
        activeStatisticsRequestRef.current = null;
      }

    };

  }, [
    statisticsRefreshVersion,
    requestStatistics,
    simulateError,
    simulateEmpty,
    cancelStatisticsRequest,
  ]);


  // ======================================
  // DERIVE GENERATED FILE RECORDS
  // ======================================

  const files = useMemo(() => {

    if (
      isLoading ||
      isSearching ||
      error ||
      !fileResponse
    ) {
      return [];
    }

    return fileResponse.files;

  }, [
    fileResponse,
    isLoading,
    isSearching,
    error,
  ]);


  // ======================================
  // DERIVE PAGINATION INFORMATION
  // ======================================

  const pagination = useMemo(() => {

    if (
      !fileResponse ||
      isLoading ||
      isSearching ||
      error
    ) {
      return createEmptyPagination(pageSize);
    }

    const totalFiles =
      fileResponse.total_files;

    const currentPage =
      fileResponse.page;

    const currentPageSize =
      fileResponse.page_size;

    const startIndex =
      totalFiles === 0
        ? 0
        : (currentPage - 1) *
            currentPageSize + 1;

    const endIndex =
      totalFiles === 0
        ? 0
        : Math.min(
            currentPage * currentPageSize,
            totalFiles
          );

    return {

      page: currentPage,

      pageSize: currentPageSize,

      totalFiles,

      totalPages:
        fileResponse.total_pages,

      hasNextPage:
        fileResponse.has_next_page,

      hasPreviousPage:
        fileResponse.has_previous_page,

      startIndex,

      endIndex,

    };

  }, [
    fileResponse,
    pageSize,
    isLoading,
    isSearching,
    error,
  ]);


  // ======================================
  // SHARED PAGINATION ADAPTER
  // ======================================

  const paginationForComponent = useMemo(() => {

    return {
      ...pagination,

      // Existing Pagination.jsx uses totalTasks.
      // Adapt the file count without modifying it.

      totalTasks: pagination.totalFiles,
    };

  }, [pagination]);


  // ======================================
  // DERIVE UI STATES
  // ======================================

  const isBusy =
    isLoading || isSearching;

  const hasFilters =
    normalizedSearch.length > 0 ||
    fileType !== "all";

  const hasCustomSort =
    sort !== "newest";

  const hasActiveControls =
    hasFilters || hasCustomSort;

  const hasError =
    error !== null;

  const hasStatisticsError =
    statisticsError !== null;

  const hasStatistics =
    statistics !== null &&
    !isStatisticsLoading &&
    !hasStatisticsError;

  const isEmpty =
    !isBusy &&
    !hasError &&
    fileResponse !== null &&
    pagination.totalFiles === 0;

  const hasNoMatchingFiles =
    isEmpty &&
    hasFilters &&
    !(
      hasStatistics &&
      statistics.totalFiles === 0
    );

  const hasNoFiles =
    isEmpty &&
    (
      !hasFilters ||
      (
        hasStatistics &&
        statistics.totalFiles === 0
      )
    );


  // ======================================
  // PREPARE FILE REQUEST UPDATE
  // ======================================

  const prepareFilesUpdate = useCallback(() => {

    cancelFilesRequest();

    setFileResponse(null);
    setError(null);
    setIsLoading(true);

  }, [cancelFilesRequest]);


  // ======================================
  // UPDATE SEARCH
  // ======================================

  const setSearch = useCallback((value) => {

    const nextSearch =
      typeof value === "string"
        ? value
        : "";

    if (nextSearch === search) {
      return;
    }

    // Whitespace-only changes do not require
    // another data request.

    if (
      nextSearch.trim() === search.trim()
    ) {

      setFilters((previous) => ({
        ...previous,
        search: nextSearch,
      }));

      return;

    }

    prepareFilesUpdate();

    setFilters((previous) => ({
      ...previous,
      search: nextSearch,
      page: 1,
    }));

  }, [search, prepareFilesUpdate]);


  // ======================================
  // UPDATE FILE TYPE FILTER
  // ======================================

  const setFileType = useCallback((value) => {

    const nextFileType =
      normalizeGeneratedFileFilter(value);

    if (nextFileType === fileType) {
      return;
    }

    prepareFilesUpdate();

    setFilters((previous) => ({
      ...previous,
      fileType: nextFileType,
      page: 1,
    }));

  }, [fileType, prepareFilesUpdate]);


  // ======================================
  // UPDATE SORT OPTION
  // ======================================

  const setSort = useCallback((value) => {

    const nextSort =
      normalizeGeneratedFileSort(value);

    if (nextSort === sort) {
      return;
    }

    prepareFilesUpdate();

    setFilters((previous) => ({
      ...previous,
      sort: nextSort,
      page: 1,
    }));

  }, [sort, prepareFilesUpdate]);


  // ======================================
  // UPDATE CURRENT PAGE
  // ======================================

  const setPage = useCallback((value) => {

    if (
      isBusy ||
      hasError ||
      pagination.totalPages === 0
    ) {
      return;
    }

    const requestedPage =
      normalizeGeneratedFilesPage(value);

    const nextPage = Math.min(
      requestedPage,
      pagination.totalPages
    );

    if (nextPage === pagination.page) {
      return;
    }

    prepareFilesUpdate();

    setFilters((previous) => ({
      ...previous,
      page: nextPage,
    }));

  }, [
    isBusy,
    hasError,
    pagination,
    prepareFilesUpdate,
  ]);


  // ======================================
  // UPDATE PAGE SIZE
  // ======================================

  const setPageSize = useCallback((value) => {

    const nextPageSize =
      normalizeGeneratedFilesPageSize(value);

    if (nextPageSize === pageSize) {
      return;
    }

    prepareFilesUpdate();

    setFilters((previous) => ({
      ...previous,
      pageSize: nextPageSize,
      page: 1,
    }));

  }, [pageSize, prepareFilesUpdate]);


  // ======================================
  // CLEAR SEARCH AND FILTERS
  // ======================================

  const clearFilters = useCallback(() => {

    const requiresRequest =
      search.trim() !== "" ||
      debouncedSearch !== "" ||
      fileType !== "all" ||
      sort !== "newest" ||
      page !== 1;

    if (requiresRequest) {

      prepareFilesUpdate();

      // Force retrieval even when clearing
      // an unfinished debounced search.

      setFilesRefreshVersion(
        (previous) => previous + 1
      );

    }

    setDebouncedSearch("");

    setFilters((previous) => ({
      ...previous,
      search: "",
      fileType: "all",
      sort: "newest",
      page: 1,
    }));

  }, [
    search,
    debouncedSearch,
    fileType,
    sort,
    page,
    prepareFilesUpdate,
  ]);


  // ======================================
  // RESET ALL CONTROLS
  // ======================================

  const resetFilters = useCallback(() => {

    const requiresRequest =
      search.trim() !== "" ||
      debouncedSearch !== "" ||
      fileType !== "all" ||
      sort !== "newest" ||
      page !== 1 ||
      pageSize !== GENERATED_FILES_PAGE_SIZE;

    if (requiresRequest) {

      prepareFilesUpdate();

      setFilesRefreshVersion(
        (previous) => previous + 1
      );

    }

    setDebouncedSearch("");

    setFilters({
      ...DEFAULT_FILTERS,
    });

  }, [
    search,
    debouncedSearch,
    fileType,
    sort,
    page,
    pageSize,
    prepareFilesUpdate,
  ]);


  // ======================================
  // PREVIOUS PAGE
  // ======================================

  const goToPreviousPage = useCallback(() => {

    if (pagination.hasPreviousPage) {
      setPage(pagination.page - 1);
    }

  }, [pagination, setPage]);


  // ======================================
  // NEXT PAGE
  // ======================================

  const goToNextPage = useCallback(() => {

    if (pagination.hasNextPage) {
      setPage(pagination.page + 1);
    }

  }, [pagination, setPage]);


  // ======================================
  // RETRY FILE RETRIEVAL
  // ======================================

  const retryFiles = useCallback(() => {

    prepareFilesUpdate();

    setFilesRefreshVersion(
      (previous) => previous + 1
    );

  }, [prepareFilesUpdate]);


  // ======================================
  // RETRY STATISTICS RETRIEVAL
  // ======================================

  const retryStatistics = useCallback(() => {

    cancelStatisticsRequest();

    setStatistics(null);
    setStatisticsError(null);
    setIsStatisticsLoading(true);

    setStatisticsRefreshVersion(
      (previous) => previous + 1
    );

  }, [cancelStatisticsRequest]);


  // ======================================
  // REFRESH GENERATED FILES PAGE
  // ======================================

  const refreshFiles = useCallback(() => {

    retryFiles();

    retryStatistics();

  }, [retryFiles, retryStatistics]);


  // ======================================
  // RETURN CUSTOM HOOK INTERFACE
  // ======================================

  return {

    // Generated file data

    fileResponse,
    files,
    statistics,

    // Loading states

    isLoading,
    isSearching,
    isBusy,
    isStatisticsLoading,

    // Error states

    error,
    statisticsError,
    hasError,
    hasStatisticsError,
    hasStatistics,

    // Current controls

    search,
    fileType,
    sort,
    page: pagination.page,
    pageSize,

    // Filter states

    hasFilters,
    hasCustomSort,
    hasActiveControls,

    // Pagination

    pagination,
    paginationForComponent,

    totalFiles:
      pagination.totalFiles,

    totalPages:
      pagination.totalPages,

    hasNextPage:
      pagination.hasNextPage,

    hasPreviousPage:
      pagination.hasPreviousPage,

    // Empty states

    isEmpty,
    hasNoMatchingFiles,
    hasNoFiles,

    // Control actions

    setSearch,
    setFileType,
    setSort,
    setPage,
    setPageSize,

    clearFilters,
    resetFilters,

    goToPreviousPage,
    goToNextPage,

    // Request actions

    refreshFiles,
    retryFiles,
    retryStatistics,

  };

}
