import { getTaskHistory } from "./taskService";

import {
  filterHistoryTasks,
  sortHistoryTasks,
  paginateHistoryTasks,
  getHistoryStatistics,
  isValidHistoryResponse,
} from "../utils/historyUtils";

const FETCH_PAGE_SIZE = 100;

// The backend supports page, page_size and status, but not global
// search or duration sorting. Fetch every page before applying the
// existing client-side search, sorting and statistics utilities.
export async function getAllTaskHistory({ signal } = {}) {
  const records = [];
  const seenIds = new Set();
  let expectedTotal = null;
  let expectedPages = null;

  for (let page = 1; ; page += 1) {
    signal?.throwIfAborted();

    const response = await getTaskHistory({
      page,
      pageSize: FETCH_PAGE_SIZE,
      signal,
    });

    signal?.throwIfAborted();

    if (
      !isValidHistoryResponse(response) ||
      response.page !== page ||
      response.page_size !== FETCH_PAGE_SIZE
    ) {
      throw new Error("The backend returned an invalid task history page.");
    }

    if (page === 1) {
      expectedTotal = response.total_tasks;
      expectedPages = response.total_pages;
    } else if (
      response.total_tasks !== expectedTotal ||
      response.total_pages !== expectedPages
    ) {
      throw new Error("Task history changed while loading. Please refresh.");
    }

    for (const task of response.tasks) {
      if (seenIds.has(task.task_id)) {
        throw new Error("Task history changed while loading. Please refresh.");
      }

      seenIds.add(task.task_id);
      records.push(task);
    }

    if (!response.has_next_page || page >= expectedPages) {
      break;
    }
  }

  if (records.length !== expectedTotal) {
    throw new Error("Task history is incomplete. Please refresh.");
  }

  return records;
}

// Match the existing history hook's service signature.
export async function getLiveTaskHistory(
  { page = 1, pageSize, search = "", status = "all", sort = "newest" } = {},
  { signal } = {}
) {
  const records = await getAllTaskHistory({ signal });

  const filtered = filterHistoryTasks(records, { search, status });
  const sorted = sortHistoryTasks(filtered, sort);

  return paginateHistoryTasks(sorted, { page, pageSize });
}

// Statistics are calculated across all stored tasks, not only the
// currently visible page or active search filter.
export async function getLiveHistoryStatistics({ signal } = {}) {
  const records = await getAllTaskHistory({ signal });
  return getHistoryStatistics(records);
}
