import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

import { apiRequest } from "../services/api";
import {
  createTaskDeletionCoordinator,
  createTaskDeletionRequest,
} from "../services/taskDeletionClient";

const requestTaskDeletion = createTaskDeletionRequest(apiRequest);

export function useTaskDeletion({ canDelete, discardResult }) {
  const coordinatorRef = useRef(null);
  const [deletingTaskId, setDeletingTaskId] = useState(null);
  const [taskDataChange, setTaskDataChange] = useState({
    revision: 0,
    taskId: null,
  });

  const onRemoved = useCallback((taskId, outcome) => {
    discardResult(taskId);
    setTaskDataChange((previous) => ({
      revision: previous.revision + 1,
      taskId,
    }));
    if (outcome === "deleted") {
      toast.success("Task and associated files deleted.");
    } else {
      toast("Task is no longer available. Refreshing records.");
    }
  }, [discardResult]);

  // This hook lives in TaskProvider, which is keyed to the verified account.
  // Navigating between private pages does not abandon an accepted deletion.
  useEffect(() => {
    const coordinator = createTaskDeletionCoordinator({
      request: requestTaskDeletion,
      onPending: setDeletingTaskId,
      onRemoved,
    });
    coordinatorRef.current = coordinator;
    return () => {
      coordinator.dispose();
      if (coordinatorRef.current === coordinator) {
        coordinatorRef.current = null;
      }
    };
  }, [onRemoved]);

  const deleteStoredTask = useCallback(async (taskId) => {
    if (!canDelete()) {
      throw new Error("Wait for the current execution to finish before deleting a task.");
    }
    const coordinator = coordinatorRef.current;
    if (!coordinator) {
      throw new DOMException("Session unavailable.", "AbortError");
    }
    try {
      return await coordinator.remove(taskId);
    } catch (error) {
      if (
        coordinatorRef.current === coordinator &&
        error?.name !== "AbortError" &&
        error?.status !== 401
      ) {
        toast.error(error?.message || "Unable to delete the task.");
      }
      throw error;
    }
  }, [canDelete]);

  return {
    deletingTaskId,
    deleteStoredTask,
    taskDataRevision: taskDataChange.revision,
    lastRemovedTaskId: taskDataChange.taskId,
  };
}
