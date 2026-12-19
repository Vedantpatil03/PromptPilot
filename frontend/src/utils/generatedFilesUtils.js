
import {
  getFileExtension,
} from "./fileValidation";

import {
  isValidHistoryTask,
} from "./historyUtils";


// ========================================
// PAGINATION CONFIGURATION
// ========================================

export const GENERATED_FILES_PAGE_SIZE = 6;

export const GENERATED_FILES_PAGE_SIZES = [
  6,
  12,
  24,
];


// ========================================
// FILE TYPE OPTIONS
// ========================================

export const GENERATED_FILE_TYPE_OPTIONS = [
  { value: "all", label: "All File Types" },
  { value: "pdf", label: "PDF Documents" },
  { value: "png", label: "PNG Images" },
  { value: "jpeg", label: "JPEG Images" },
  { value: "txt", label: "Text Documents" },
  { value: "csv", label: "CSV Datasets" },
  { value: "xlsx", label: "Excel Spreadsheets" },
  { value: "docx", label: "Word Documents" },
  { value: "other", label: "Other Files" },
];


// ========================================
// FILE SORT OPTIONS
// ========================================

export const GENERATED_FILE_SORT_OPTIONS = [
  { value: "newest", label: "Newest Task First" },
  { value: "oldest", label: "Oldest Task First" },
  { value: "name_asc", label: "Filename A-Z" },
  { value: "name_desc", label: "Filename Z-A" },
  { value: "size_desc", label: "Largest First" },
  { value: "size_asc", label: "Smallest First" },
];


// ========================================
// FILE CATEGORY CONFIGURATION
// ========================================

export const GENERATED_FILE_CATEGORIES = {
  documents: ["pdf", "txt", "docx"],
  images: ["png", "jpeg"],
  datasets: ["csv", "xlsx"],
};

const SUPPORTED_FILE_TYPES = [
  "pdf",
  "png",
  "jpeg",
  "txt",
  "csv",
  "xlsx",
  "docx",
];


// ========================================
// NORMALIZE FILE TYPE
// ========================================

export function normalizeGeneratedFileType(value) {

  if (typeof value !== "string") {
    return "other";
  }

  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/^\./, "");

  if (normalized === "jpg") {
    return "jpeg";
  }

  return SUPPORTED_FILE_TYPES.includes(normalized)
    ? normalized
    : "other";

}


// ========================================
// GET FILE CATEGORY
// ========================================

export function getGeneratedFileCategory(fileType) {

  const normalizedType =
    normalizeGeneratedFileType(fileType);

  for (const [category, extensions] of Object.entries(
    GENERATED_FILE_CATEGORIES
  )) {

    if (extensions.includes(normalizedType)) {
      return category;
    }

  }

  return "other";

}


// ========================================
// NORMALIZE FILE FILTER
// ========================================

export function normalizeGeneratedFileFilter(value) {

  const normalized =
    typeof value === "string"
      ? value.trim().toLowerCase()
      : "all";

  if (normalized === "jpg") {
    return "jpeg";
  }

  return GENERATED_FILE_TYPE_OPTIONS.some(
    (option) => option.value === normalized
  )
    ? normalized
    : "all";

}


// ========================================
// NORMALIZE SORT OPTION
// ========================================

export function normalizeGeneratedFileSort(value) {

  return GENERATED_FILE_SORT_OPTIONS.some(
    (option) => option.value === value
  )
    ? value
    : "newest";

}


// ========================================
// VALIDATE RAW FILE METADATA
// ========================================

export function isValidGeneratedFileMetadata(file) {

  return Boolean(
    file &&
    typeof file === "object" &&
    !Array.isArray(file) &&

    typeof file.file_name === "string" &&
    file.file_name.trim().length > 0 &&

    typeof file.file_type === "string" &&
    file.file_type.trim().length > 0 &&

    Number.isInteger(file.file_size_bytes) &&
    file.file_size_bytes >= 0 &&

    typeof file.download_url === "string"
  );

}


// ========================================
// CHECK KNOWN FILE SIZE
// ========================================

export function hasKnownGeneratedFileSize(file) {

  return (
    Number.isInteger(file?.file_size_bytes) &&
    file.file_size_bytes > 0
  );

}


// ========================================
// EXTRACT FILES FROM TASK HISTORY
// ========================================

export function extractGeneratedFiles(tasks = []) {

  if (!Array.isArray(tasks)) {
    throw new Error(
      "Invalid task history collection."
    );
  }

  const files = [];

  const seenTaskIds = new Set();

  for (const task of tasks) {

    if (!isValidHistoryTask(task)) {
      throw new Error(
        "Invalid task history record."
      );
    }

    if (seenTaskIds.has(task.task_id)) {
      throw new Error(
        "Duplicate task history record detected."
      );
    }

    seenTaskIds.add(task.task_id);

    task.generated_files.forEach((file, index) => {

      if (!isValidGeneratedFileMetadata(file)) {
        throw new Error(
          "Invalid generated file metadata."
        );
      }

      const extension = getFileExtension(
        file.file_name
      );

      const normalizedType =
        normalizeGeneratedFileType(
          extension || file.file_type
        );

      files.push({

        // Frontend record identifier.
        // This is not a backend file ID.

        file_id:
          `${task.task_id}:file:${index}`,

        file_name: file.file_name,

        file_type: file.file_type,

        file_size_bytes:
          file.file_size_bytes,

        download_url:
          file.download_url,

        normalized_type:
          normalizedType,

        category:
          getGeneratedFileCategory(
            normalizedType
          ),

        task_id:
          task.task_id,

        task_prompt:
          task.prompt,

        task_status:
          task.status,

        task_created_at:
          task.created_at,

        task_completed_at:
          task.completed_at,

        is_demo:
          task.task_id.startsWith(
            "demo-history-"
          ),

      });

    });

  }

  return files;

}


// ========================================
// VALIDATE GENERATED FILE RECORD
// ========================================

export function isValidGeneratedFileRecord(file) {

  if (!isValidGeneratedFileMetadata(file)) {
    return false;
  }

  const expectedType =
    normalizeGeneratedFileType(
      getFileExtension(file.file_name) ||
      file.file_type
    );

  const validStatuses = [
    "completed",
    "partially_completed",
    "partially_failed",
    "failed",
  ];

  return (

    typeof file.file_id === "string" &&
    file.file_id.trim().length > 0 &&

    typeof file.task_id === "string" &&
    file.task_id.trim().length > 0 &&

    typeof file.task_prompt === "string" &&

    validStatuses.includes(
      file.task_status
    ) &&

    typeof file.task_created_at === "string" &&
    Number.isFinite(
      Date.parse(file.task_created_at)
    ) &&

    typeof file.task_completed_at === "string" &&
    Number.isFinite(
      Date.parse(file.task_completed_at)
    ) &&

    file.normalized_type === expectedType &&

    file.category ===
      getGeneratedFileCategory(expectedType) &&

    typeof file.is_demo === "boolean"

  );

}


// ========================================
// CALCULATE GENERATED FILE STATISTICS
// ========================================

export function getGeneratedFilesStatistics(
  files = []
) {

  const statistics = {

    totalFiles: 0,

    documents: 0,

    images: 0,

    datasets: 0,

    otherFiles: 0,

    totalKnownSizeBytes: 0,

    knownSizeFiles: 0,

    unknownSizeFiles: 0,

    associatedTasks: 0,

  };

  const taskIds = new Set();

  for (const file of files) {

    if (!isValidGeneratedFileRecord(file)) {
      throw new Error(
        "Invalid generated file record."
      );
    }

    statistics.totalFiles += 1;

    taskIds.add(file.task_id);

    switch (file.category) {

      case "documents":
        statistics.documents += 1;
        break;

      case "images":
        statistics.images += 1;
        break;

      case "datasets":
        statistics.datasets += 1;
        break;

      default:
        statistics.otherFiles += 1;

    }

    if (hasKnownGeneratedFileSize(file)) {

      statistics.knownSizeFiles += 1;

      statistics.totalKnownSizeBytes +=
        file.file_size_bytes;

    } else {

      statistics.unknownSizeFiles += 1;

    }

  }

  statistics.associatedTasks =
    taskIds.size;

  return statistics;

}


// ========================================
// VALIDATE FILE STATISTICS
// ========================================

export function isValidGeneratedFilesStatistics(
  statistics
) {

  if (
    !statistics ||
    typeof statistics !== "object" ||
    Array.isArray(statistics)
  ) {
    return false;
  }

  const fields = [
    "totalFiles",
    "documents",
    "images",
    "datasets",
    "otherFiles",
    "totalKnownSizeBytes",
    "knownSizeFiles",
    "unknownSizeFiles",
    "associatedTasks",
  ];

  if (!fields.every(
    (field) =>
      Number.isInteger(statistics[field]) &&
      statistics[field] >= 0
  )) {
    return false;
  }

  return (

    statistics.documents +
    statistics.images +
    statistics.datasets +
    statistics.otherFiles ===
      statistics.totalFiles &&

    statistics.knownSizeFiles +
    statistics.unknownSizeFiles ===
      statistics.totalFiles &&

    statistics.associatedTasks <=
      statistics.totalFiles &&

    (
      statistics.totalFiles === 0
        ? statistics.associatedTasks === 0
        : statistics.associatedTasks > 0
    ) &&

    (
      statistics.knownSizeFiles === 0
        ? statistics.totalKnownSizeBytes === 0
        : statistics.totalKnownSizeBytes >=
          statistics.knownSizeFiles
    )

  );

}


// ========================================
// SEARCH AND FILTER GENERATED FILES
// ========================================

export function filterGeneratedFiles(
  files = [],
  {
    search = "",
    fileType = "all",
  } = {}
) {

  const normalizedFilter =
    normalizeGeneratedFileFilter(fileType);

  const searchTerms =
    typeof search === "string"
      ? search
          .trim()
          .toLowerCase()
          .split(/\s+/)
          .filter(Boolean)
      : [];

  return files.filter((file) => {

    const matchesType =

      normalizedFilter === "all" ||

      file.normalized_type ===
        normalizedFilter;

    if (!matchesType) {
      return false;
    }

    if (searchTerms.length === 0) {
      return true;
    }

    const searchableText = [
      file.file_name,
      file.file_type,
      file.normalized_type,
      file.category,
      file.task_id,
      file.task_prompt,
      file.task_status,
    ]
      .join(" ")
      .toLowerCase();

    return searchTerms.every(
      (term) => searchableText.includes(term)
    );

  });

}


// ========================================
// SORT GENERATED FILES
// ========================================

export function sortGeneratedFiles(
  files = [],
  sort = "newest"
) {

  const normalizedSort =
    normalizeGeneratedFileSort(sort);

  return [...files].sort((first, second) => {

    let comparison = 0;

    switch (normalizedSort) {

      case "oldest":

        comparison =
          Date.parse(first.task_completed_at) -
          Date.parse(second.task_completed_at);

        break;


      case "name_asc":

        comparison =
          first.file_name.localeCompare(
            second.file_name,
            undefined,
            { sensitivity: "base" }
          );

        break;


      case "name_desc":

        comparison =
          second.file_name.localeCompare(
            first.file_name,
            undefined,
            { sensitivity: "base" }
          );

        break;


      case "size_desc":
      case "size_asc": {

        const firstKnown =
          hasKnownGeneratedFileSize(first);

        const secondKnown =
          hasKnownGeneratedFileSize(second);

        // Unknown sizes always appear last.

        if (firstKnown !== secondKnown) {
          return firstKnown ? -1 : 1;
        }

        if (firstKnown && secondKnown) {

          comparison =
            normalizedSort === "size_desc"

              ? second.file_size_bytes -
                first.file_size_bytes

              : first.file_size_bytes -
                second.file_size_bytes;

        }

        break;

      }


      case "newest":
      default:

        comparison =
          Date.parse(second.task_completed_at) -
          Date.parse(first.task_completed_at);

    }

    // Deterministic ordering for equal values.

    return (
      comparison ||
      first.file_id.localeCompare(
        second.file_id
      )
    );

  });

}


// ========================================
// NORMALIZE PAGINATION
// ========================================

export function normalizeGeneratedFilesPageSize(
  value
) {

  const pageSize = Number(value);

  return (
    Number.isInteger(pageSize) &&
    pageSize >= 1 &&
    pageSize <= 100
  )
    ? pageSize
    : GENERATED_FILES_PAGE_SIZE;

}


export function normalizeGeneratedFilesPage(
  value
) {

  const page = Number(value);

  return (
    Number.isInteger(page) &&
    page >= 1
  )
    ? page
    : 1;

}


// ========================================
// PAGINATE GENERATED FILES
// ========================================

export function paginateGeneratedFiles(
  files = [],
  {
    page = 1,
    pageSize = GENERATED_FILES_PAGE_SIZE,
  } = {}
) {

  const normalizedPageSize =
    normalizeGeneratedFilesPageSize(
      pageSize
    );

  const requestedPage =
    normalizeGeneratedFilesPage(page);

  const totalFiles =
    files.length;

  const totalPages =
    Math.ceil(
      totalFiles / normalizedPageSize
    );

  const currentPage =
    totalPages === 0

      ? 1

      : Math.min(
          requestedPage,
          totalPages
        );

  const startIndex =
    (currentPage - 1) *
    normalizedPageSize;

  const endIndex =
    startIndex + normalizedPageSize;

  return {

    success: true,

    page: currentPage,

    page_size:
      normalizedPageSize,

    total_files:
      totalFiles,

    total_pages:
      totalPages,

    has_next_page:
      currentPage < totalPages,

    has_previous_page:
      currentPage > 1,

    files:
      files.slice(
        startIndex,
        endIndex
      ),

  };

}


// ========================================
// VALIDATE PAGINATED RESPONSE
// ========================================

export function isValidGeneratedFilesResponse(
  response
) {

  if (
    !response ||
    typeof response !== "object" ||
    response.success !== true ||
    !Array.isArray(response.files)
  ) {
    return false;
  }

  const {
    page,
    page_size,
    total_files,
    total_pages,
    has_next_page,
    has_previous_page,
    files,
  } = response;

  if (
    !Number.isInteger(page) ||
    page < 1 ||

    !Number.isInteger(page_size) ||
    page_size < 1 ||
    page_size > 100 ||

    !Number.isInteger(total_files) ||
    total_files < 0 ||

    !Number.isInteger(total_pages) ||
    total_pages < 0 ||

    typeof has_next_page !== "boolean" ||

    typeof has_previous_page !== "boolean"
  ) {
    return false;
  }

  if (
    total_pages !==
      Math.ceil(total_files / page_size)
  ) {
    return false;
  }

  if (total_files === 0) {

    return (
      page === 1 &&
      total_pages === 0 &&
      files.length === 0 &&
      !has_next_page &&
      !has_previous_page
    );

  }

  if (page > total_pages) {
    return false;
  }

  const expectedFileCount =
    Math.min(
      page_size,
      total_files -
      (page - 1) * page_size
    );

  if (
    files.length !== expectedFileCount ||

    has_next_page !==
      (page < total_pages) ||

    has_previous_page !==
      (page > 1)
  ) {
    return false;
  }

  const uniqueIds = new Set(
    files.map((file) => file?.file_id)
  );

  return (

    uniqueIds.size === files.length &&

    files.every(
      isValidGeneratedFileRecord
    )

  );

}
