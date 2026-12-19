/** Private task deletion contract and session-scoped request coordination. */

const FINISHED_STATUSES = new Set([
  "completed", "partially_completed", "partially_failed", "failed",
]);

export function isStoredTaskId(taskId) {
  return typeof taskId === "string" && taskId.length === 32 && /^[0-9a-f]{32}$/.test(taskId);
}

export function canDeleteStoredTask(task) {
  return isStoredTaskId(task?.task_id) && FINISHED_STATUSES.has(task?.status);
}

export function removeDeletedTaskResult(result, taskId) {
  return isStoredTaskId(taskId) && result?.task_id === taskId ? null : result;
}

export function createTaskDeletionRequest(apiRequest) {
  if (typeof apiRequest !== "function") {
    throw new TypeError("The private API transport is required.");
  }
  return async function requestTaskDeletion(taskId, { signal } = {}) {
    if (!isStoredTaskId(taskId)) {
      throw new Error("Invalid task ID.");
    }
    signal?.throwIfAborted();
    // The existing authenticated transport supplies session cookies and
    // rejects responses from a revoked account session.
    const response = await apiRequest(
      `/tasks/${taskId}`,
      { method: "DELETE", signal }
    );
    signal?.throwIfAborted();
    if (response !== null) {
      throw new Error("The backend did not confirm task deletion.");
    }
  };
}

// One active mutation per signed-in provider. Disposing the coordinator
// cancels client-side waiting, not work already accepted by the server.
export function createTaskDeletionCoordinator({
  request,
  onPending = () => {},
  onRemoved = () => {},
}) {
  let active = null;
  let disposed = false;

  async function remove(taskId) {
    if (!isStoredTaskId(taskId)) throw new Error("Invalid task ID.");
    if (disposed) throw new DOMException("Session unavailable.", "AbortError");
    if (active) throw new Error("Another task deletion is in progress.");

    const controller = new AbortController();
    active = controller;
    onPending(taskId);

    try {
      try {
        await request(taskId, { signal: controller.signal });
        controller.signal.throwIfAborted();
      } catch (error) {
        controller.signal.throwIfAborted();
        // A 404 is not a successful deletion. It does tell us that this
        // formerly listed record is unavailable to the current session.
        if (error?.status === 404 && !disposed && active === controller) {
          onRemoved(taskId, "unavailable");
          return { outcome: "unavailable" };
        }
        throw error;
      }

      if (disposed || active !== controller) {
        throw new DOMException("Session changed.", "AbortError");
      }
      onRemoved(taskId, "deleted");
      return { outcome: "deleted" };
    } finally {
      if (active === controller) {
        active = null;
        if (!disposed) onPending(null);
      }
    }
  }

  function dispose() {
    disposed = true;
    active?.abort();
    active = null;
  }

  return { remove, dispose };
}
