import {
  getTaskDetails,
  getTaskHistory,
} from "./taskService";

// The API has no standalone GET /files listing endpoint.
// Preserve the file metadata and associate it with its parent task.
// These timestamps are explicitly task timestamps, not file creation times.
function filesFromTask(task) {
  if (!Array.isArray(task?.generated_files)) {
    return [];
  }

  return task.generated_files.map((file) => ({
    ...file,
    task_id: task.task_id,
    task_prompt: task.prompt,
    task_created_at: task.created_at,
    task_completed_at: task.completed_at,
  }));
}

// Retrieve generated files belonging to one page of task history.
// Pagination metadata describes tasks, not individual files.
export async function listGeneratedFilesPage({
  page = 1,
  pageSize = 100,
  signal,
} = {}) {
  const history = await getTaskHistory({
    page,
    pageSize,
    signal,
  });

  if (!Array.isArray(history?.tasks)) {
    throw new Error("Invalid task history response.");
  }

  return {
    success: history.success,
    files: history.tasks.flatMap(filesFromTask),
    task_history_page: history.page,
    task_history_page_size: history.page_size,
    total_task_pages: history.total_pages,
    has_next_task_page: history.has_next_page,
  };
}

// Existing name retained; the return value is one task-history page.
export const listFiles = listGeneratedFilesPage;

// Retrieve all generated-file metadata for a specific task.
export async function listTaskFiles(taskId, { signal } = {}) {
  const response = await getTaskDetails(taskId, { signal });

  if (!response?.task) {
    throw new Error("Invalid task detail response.");
  }

  return filesFromTask(response.task);
}

// Binary downloads continue to use the existing DownloadButton and
// generated-file URL validator, rather than the JSON API request helper.
