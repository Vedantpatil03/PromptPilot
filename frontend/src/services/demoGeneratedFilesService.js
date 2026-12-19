
import {
  getDemoHistoryRecords,
} from "./demoHistoryService";

import {
  GENERATED_FILES_PAGE_SIZE,
  extractGeneratedFiles,
  getGeneratedFilesStatistics,
  filterGeneratedFiles,
  sortGeneratedFiles,
  paginateGeneratedFiles,
  isValidGeneratedFilesResponse,
  isValidGeneratedFilesStatistics,
} from "../utils/generatedFilesUtils";


// ========================================
// DEMONSTRATION CONFIGURATION
// ========================================

const DEMO_REQUEST_DELAY = 700;


// ========================================
// ABORTABLE REQUEST DELAY
// ========================================

function waitForDemoResponse(
  milliseconds,
  signal
) {

  return new Promise((resolve, reject) => {

    if (signal?.aborted) {

      reject(
        new DOMException(
          "Request aborted.",
          "AbortError"
        )
      );

      return;

    }

    let timeoutId;

    function cleanup() {

      clearTimeout(timeoutId);

      signal?.removeEventListener(
        "abort",
        handleAbort
      );

    }

    function handleAbort() {

      cleanup();

      reject(
        new DOMException(
          "Request aborted.",
          "AbortError"
        )
      );

    }

    timeoutId = setTimeout(() => {

      cleanup();

      resolve();

    }, milliseconds);

    signal?.addEventListener(
      "abort",
      handleAbort,
      { once: true }
    );

  });

}


// ========================================
// CHECK REQUEST CANCELLATION
// ========================================

function ensureRequestActive(signal) {

  if (signal?.aborted) {

    throw new DOMException(
      "Request aborted.",
      "AbortError"
    );

  }

}


// ========================================
// GET ALL DEMONSTRATION FILE RECORDS
// ========================================

export function getDemoGeneratedFileRecords() {

  const historyRecords =
    getDemoHistoryRecords();

  return extractGeneratedFiles(
    historyRecords
  );

}


// ========================================
// GET DEMONSTRATION FILE STATISTICS
// ========================================

export function getDemoGeneratedFilesStatistics(
  {
    simulateEmpty = false,
  } = {}
) {

  const files = simulateEmpty

    ? []

    : getDemoGeneratedFileRecords();

  const statistics =
    getGeneratedFilesStatistics(files);

  if (
    !isValidGeneratedFilesStatistics(
      statistics
    )
  ) {

    throw new Error(
      "Invalid generated file statistics."
    );

  }

  return statistics;

}


// ========================================
// REQUEST FILE STATISTICS
// ========================================

export async function requestDemoGeneratedFilesStatistics(
  {
    signal,
    simulateError = false,
    simulateEmpty = false,
  } = {}
) {

  await waitForDemoResponse(
    DEMO_REQUEST_DELAY,
    signal
  );

  ensureRequestActive(signal);

  if (simulateError) {

    throw new Error(
      "Unable to retrieve generated file statistics. Please try again."
    );

  }

  return getDemoGeneratedFilesStatistics({
    simulateEmpty,
  });

}


// ========================================
// GET INDIVIDUAL GENERATED FILE RECORD
// ========================================

export function getDemoGeneratedFileRecord(
  fileId
) {

  if (
    typeof fileId !== "string" ||
    !fileId.trim()
  ) {
    return null;
  }

  const files =
    getDemoGeneratedFileRecords();

  return files.find(
    (file) =>
      file.file_id === fileId.trim()
  ) || null;

}


// ========================================
// GET PAGINATED GENERATED FILES
// ========================================

export async function getDemoGeneratedFiles(

  {
    page = 1,

    pageSize =
      GENERATED_FILES_PAGE_SIZE,

    search = "",

    fileType = "all",

    sort = "newest",

  } = {},

  {
    signal,

    simulateError = false,

    simulateEmpty = false,

  } = {}

) {

  // ======================================
  // SIMULATE ASYNCHRONOUS REQUEST
  // ======================================

  await waitForDemoResponse(
    DEMO_REQUEST_DELAY,
    signal
  );

  ensureRequestActive(signal);


  // ======================================
  // OPTIONAL ERROR SIMULATION
  // ======================================

  if (simulateError) {

    throw new Error(
      "Unable to retrieve generated files. Please try again."
    );

  }


  // ======================================
  // RETRIEVE GENERATED FILE RECORDS
  // ======================================

  const records = simulateEmpty

    ? []

    : getDemoGeneratedFileRecords();


  // ======================================
  // SEARCH AND FILTER
  // ======================================

  const filteredFiles =
    filterGeneratedFiles(
      records,
      {
        search,
        fileType,
      }
    );


  // ======================================
  // APPLY SORTING
  // ======================================

  const sortedFiles =
    sortGeneratedFiles(
      filteredFiles,
      sort
    );


  // ======================================
  // APPLY PAGINATION
  // ======================================

  const response =
    paginateGeneratedFiles(
      sortedFiles,
      {
        page,
        pageSize,
      }
    );


  // ======================================
  // VALIDATE RESPONSE
  // ======================================

  if (
    !isValidGeneratedFilesResponse(
      response
    )
  ) {

    throw new Error(
      "Invalid generated files response."
    );

  }

  ensureRequestActive(signal);


  // ======================================
  // RETURN GENERATED FILE RESPONSE
  // ======================================

  return response;

}
