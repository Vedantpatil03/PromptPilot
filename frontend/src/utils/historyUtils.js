
 // ========================================
// HISTORY CONFIGURATION
// ========================================

export const HISTORY_PAGE_SIZE = 6;

export const HISTORY_PAGE_SIZES = [
  6,
  12,
  24,
];

export const HISTORY_STATUS_OPTIONS = [
  {
    value: "all",
    label: "All Statuses",
  },
  {
    value: "completed",
    label: "Completed",
  },
  {
    value: "partially_completed",
    label: "Partially Completed",
  },
  {
    value: "partially_failed",
    label: "Partially Failed",
  },
  {
    value: "failed",
    label: "Failed",
  },
];

export const HISTORY_SORT_OPTIONS = [
  {
    value: "newest",
    label: "Newest First",
  },
  {
    value: "oldest",
    label: "Oldest First",
  },
  {
    value: "duration_desc",
    label: "Longest Duration",
  },
  {
    value: "duration_asc",
    label: "Shortest Duration",
  },
];

export const VALID_HISTORY_STATUSES = [
  "completed",
  "partially_completed",
  "partially_failed",
  "failed",
];


// ========================================
// NORMALIZE HISTORY STATUS
// ========================================

export function normalizeHistoryStatus(status) {
  const normalized =
    typeof status === "string"
      ? status.trim().toLowerCase()
      : "";

  return VALID_HISTORY_STATUSES.includes(
    normalized
  )
    ? normalized
    : "unknown";
}


// ========================================
// GET STATUS LABEL
// ========================================

export function getHistoryStatusLabel(status) {
  const normalized =
    normalizeHistoryStatus(status);

  const labels = {
    completed: "Completed",

    partially_completed:
      "Partially Completed",

    partially_failed:
      "Partially Failed",

    failed: "Failed",

    unknown: "Unknown",
  };

  return labels[normalized];
}


// ========================================
// NORMALIZE STATUS FILTER
// ========================================

export function normalizeHistoryFilter(status) {
  const normalized =
    normalizeHistoryStatus(status);

  return normalized === "unknown"
    ? "all"
    : normalized;
}


// ========================================
// NORMALIZE SORT OPTION
// ========================================

export function normalizeHistorySort(sort) {
  return HISTORY_SORT_OPTIONS.some(
    (option) => option.value === sort
  )
    ? sort
    : "newest";
}


// ========================================
// GET TASK PROMPT PREVIEW
// ========================================

export function getTaskPromptPreview(
  prompt,
  maxLength = 160
) {
  if (
    typeof prompt !== "string" ||
    !prompt.trim()
  ) {
    return "Task instructions unavailable.";
  }

  const cleanPrompt = prompt
    .trim()
    .replace(/\s+/g, " ");

  const limit =
    Number.isInteger(maxLength) &&
    maxLength > 0
      ? maxLength
      : 160;

  if (cleanPrompt.length <= limit) {
    return cleanPrompt;
  }

  return `${cleanPrompt
    .slice(0, limit)
    .trimEnd()}...`;
}


// ========================================
// GET SHORT TASK ID
// ========================================

export function getShortTaskId(taskId) {
  if (
    typeof taskId !== "string" ||
    !taskId.trim()
  ) {
    return "Unknown ID";
  }

  if (taskId.length <= 16) {
    return taskId;
  }

  return `${taskId.slice(0, 8)}...${taskId.slice(-4)}`;
}


// ========================================
// FILTER HISTORY TASKS
// ========================================

export function filterHistoryTasks(
  tasks = [],
  {
    search = "",
    status = "all",
  } = {}
) {
  const records = Array.isArray(tasks)
    ? tasks
    : [];

  const normalizedStatus =
    normalizeHistoryFilter(status);

  const searchTerms =
    typeof search === "string"
      ? search
          .trim()
          .toLowerCase()
          .split(/\s+/)
          .filter(Boolean)
      : [];

  return records.filter((task) => {
    if (
      !task ||
      typeof task !== "object"
    ) {
      return false;
    }

    const matchesStatus =
      normalizedStatus === "all" ||
      normalizeHistoryStatus(
        task.status
      ) === normalizedStatus;

    const searchableText = [
      task.task_id,
      task.prompt,
      task.uploaded_file,
    ]
      .filter(
        (value) =>
          typeof value === "string"
      )
      .join(" ")
      .toLowerCase();

    const matchesSearch =
      searchTerms.every((term) =>
        searchableText.includes(term)
      );

    return (
      matchesStatus &&
      matchesSearch
    );
  });
}


// ========================================
// SAFE DATE VALUE
// ========================================

function getDateValue(value) {
  if (!value) {
    return 0;
  }

  const timestamp =
    new Date(value).getTime();

  return Number.isFinite(timestamp)
    ? timestamp
    : 0;
}


// ========================================
// SAFE DURATION VALUE
// ========================================

function getDurationValue(value) {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0
  )
    ? value
    : 0;
}


// ========================================
// SORT HISTORY TASKS
// ========================================

export function sortHistoryTasks(
  tasks = [],
  sort = "newest"
) {
  const records = Array.isArray(tasks)
    ? [...tasks]
    : [];

  const normalizedSort =
    normalizeHistorySort(sort);

  return records.sort((first, second) => {
    let difference = 0;

    const firstDate =
      getDateValue(first?.created_at);

    const secondDate =
      getDateValue(second?.created_at);

    const firstDuration =
      getDurationValue(
        first?.execution_time_seconds
      );

    const secondDuration =
      getDurationValue(
        second?.execution_time_seconds
      );

    switch (normalizedSort) {
      case "oldest":
        difference =
          firstDate - secondDate;
        break;

      case "duration_desc":
        difference =
          secondDuration - firstDuration;
        break;

      case "duration_asc":
        difference =
          firstDuration - secondDuration;
        break;

      default:
        difference =
          secondDate - firstDate;
    }

    // Stable ordering when values match.

    if (difference === 0) {
      return String(
        first?.task_id || ""
      ).localeCompare(
        String(second?.task_id || "")
      );
    }

    return difference;
  });
}


// ========================================
// CALCULATE HISTORY STATISTICS
// ========================================

export function getHistoryStatistics(
  tasks = []
) {
  const records = Array.isArray(tasks)
    ? tasks.filter(
        (task) =>
          task &&
          typeof task === "object"
      )
    : [];

  const statistics = {
    totalTasks: records.length,

    completedTasks: 0,

    partiallyCompletedTasks: 0,

    partiallyFailedTasks: 0,

    partialTasks: 0,

    failedTasks: 0,

    unknownTasks: 0,

    generatedFiles: 0,

    successRate: null,
  };

  records.forEach((task) => {
    const status =
      normalizeHistoryStatus(
        task.status
      );

    switch (status) {
      case "completed":
        statistics.completedTasks += 1;
        break;

      case "partially_completed":
        statistics.partiallyCompletedTasks += 1;
        break;

      case "partially_failed":
        statistics.partiallyFailedTasks += 1;
        break;

      case "failed":
        statistics.failedTasks += 1;
        break;

      default:
        statistics.unknownTasks += 1;
    }

    statistics.generatedFiles +=
      Array.isArray(task.generated_files)
        ? task.generated_files.length
        : 0;
  });

  statistics.partialTasks =
    statistics.partiallyCompletedTasks +
    statistics.partiallyFailedTasks;

  statistics.successRate =
    statistics.totalTasks > 0
      ? Math.round(
          (
            statistics.completedTasks /
            statistics.totalTasks
          ) * 100
        )
      : null;

  return statistics;
}


// ========================================
// VALIDATE EXECUTION SUMMARY
// ========================================

export function isValidExecutionSummary(
  summary
) {
  if (
    !summary ||
    typeof summary !== "object"
  ) {
    return false;
  }

  const values = [
    summary.total_steps,
    summary.completed_steps,
    summary.failed_steps,
    summary.pending_steps,
  ];

  const validCounts = values.every(
    (value) =>
      Number.isInteger(value) &&
      value >= 0
  );

  if (!validCounts) {
    return false;
  }

  return (
    summary.completed_steps +
    summary.failed_steps +
    summary.pending_steps ===
    summary.total_steps
  );
}


// ========================================
// GET COMPLETION PERCENTAGE
// ========================================

export function getTaskCompletionPercentage(
  task
) {
  const summary =
    task?.execution_summary;

  if (
    !isValidExecutionSummary(summary) ||
    summary.total_steps === 0
  ) {
    return null;
  }

  return Math.round(
    (
      summary.completed_steps /
      summary.total_steps
    ) * 100
  );
}


// ========================================
// NORMALIZE PAGE SIZE
// ========================================

export function normalizeHistoryPageSize(
  pageSize
) {
  const size = Number(pageSize);

  return (
    Number.isInteger(size) &&
    size >= 1 &&
    size <= 100
  )
    ? size
    : HISTORY_PAGE_SIZE;
}


// ========================================
// NORMALIZE PAGE NUMBER
// ========================================

export function normalizeHistoryPage(page) {
  const number = Number(page);

  return (
    Number.isInteger(number) &&
    number >= 1
  )
    ? number
    : 1;
}


// ========================================
// PAGINATE HISTORY TASKS
// ========================================

export function paginateHistoryTasks(
  tasks = [],
  {
    page = 1,
    pageSize = HISTORY_PAGE_SIZE,
  } = {}
) {
  const records = Array.isArray(tasks)
    ? tasks
    : [];

  const size =
    normalizeHistoryPageSize(pageSize);

  const totalTasks = records.length;

  const totalPages = Math.ceil(
    totalTasks / size
  );

  const currentPage = Math.min(
    normalizeHistoryPage(page),
    Math.max(totalPages, 1)
  );

  const startIndex =
    (currentPage - 1) * size;

  const pageTasks = records.slice(
    startIndex,
    startIndex + size
  );

  return {
    success: true,

    page: currentPage,

    page_size: size,

    total_tasks: totalTasks,

    total_pages: totalPages,

    has_next_page:
      currentPage < totalPages,

    has_previous_page:
      currentPage > 1,

    tasks: pageTasks,
  };
}


// ========================================
// VALIDATE INDIVIDUAL HISTORY RECORD
// ========================================

export function isValidHistoryTask(task) {
  if (
    !task ||
    typeof task !== "object" ||
    Array.isArray(task)
  ) {
    return false;
  }

  return (
    typeof task.task_id === "string" &&

    Boolean(task.task_id.trim()) &&

    typeof task.prompt === "string" &&

    typeof task.success === "boolean" &&

    VALID_HISTORY_STATUSES.includes(
      task.status
    ) &&

    (
      task.uploaded_file === null ||
      typeof task.uploaded_file === "string"
    ) &&

    isValidExecutionSummary(
      task.execution_summary
    ) &&

    Array.isArray(task.generated_files) &&

    typeof task.execution_time_seconds ===
      "number" &&

    Number.isFinite(
      task.execution_time_seconds
    ) &&

    task.execution_time_seconds >= 0 &&

    typeof task.created_at === "string" &&

    Number.isFinite(
      Date.parse(task.created_at)
    ) &&

    typeof task.completed_at === "string" &&

    Number.isFinite(
      Date.parse(task.completed_at)
    )
  );
}


// ========================================
// VALIDATE HISTORY RESPONSE
// ========================================

export function isValidHistoryResponse(
  response
) {
  if (
    !response ||
    typeof response !== "object" ||
    response.success !== true
  ) {
    return false;
  }

  if (
    !Number.isInteger(response.page) ||
    response.page < 1 ||

    !Number.isInteger(response.page_size) ||
    response.page_size < 1 ||
    response.page_size > 100 ||

    !Number.isInteger(response.total_tasks) ||
    response.total_tasks < 0 ||

    !Number.isInteger(response.total_pages) ||
    response.total_pages < 0 ||

    typeof response.has_next_page !==
      "boolean" ||

    typeof response.has_previous_page !==
      "boolean" ||

    !Array.isArray(response.tasks)
  ) {
    return false;
  }

  const expectedPages = Math.ceil(
    response.total_tasks /
    response.page_size
  );

  if (
    response.total_pages !== expectedPages ||

    response.tasks.length >
      response.page_size ||

    response.tasks.length >
      response.total_tasks
  ) {
    return false;
  }

  if (
    response.has_next_page !==
      (response.page < response.total_pages) ||

    response.has_previous_page !==
      (response.page > 1)
  ) {
    return false;
  }

  return response.tasks.every(
    isValidHistoryTask
  );
}
