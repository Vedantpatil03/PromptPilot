import { apiRequest } from "./api";

// Submit the prompt and optional file using the backend's
// multipart/form-data request contract.
export function executeTask({ prompt, file = null }, { signal } = {}) {
  const formData = new FormData();

  formData.append("prompt", prompt);

  if (file != null) {
    formData.append("file", file);
  }

  return apiRequest("/tasks/execute", {
    method: "POST",
    body: formData,
    signal,
  });
}

// Keep the existing createTask export for compatibility.
export const createTask = executeTask;

// Retrieve a single page of task history.
export function getTaskHistory({
  page = 1,
  pageSize = 10,
  status = null,
  signal,
} = {}) {
  const params = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
  });

  if (status && status !== "all") {
    params.set("status", status);
  }

  return apiRequest(`/tasks/history?${params.toString()}`, {
    signal,
  });
}

// Keep the existing listTasks export for compatibility.
export const listTasks = getTaskHistory;

// Returns the backend's { success, task } response.
export function getTaskDetails(taskId, { signal } = {}) {
  if (typeof taskId !== "string" || !taskId.trim()) {
    throw new Error("A valid task ID is required.");
  }

  return apiRequest(
    `/tasks/${encodeURIComponent(taskId.trim())}`,
    { signal }
  );
}
