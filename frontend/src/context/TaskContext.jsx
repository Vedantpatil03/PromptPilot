import {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  useRef,
} from "react";

import toast from "react-hot-toast";

import { useTasks } from "../hooks/useTasks";
import { useTaskDeletion } from "../hooks/useTaskDeletion";
import { executeDemoTask } from "../services/demoTaskService";
import { executeTask as executeLiveTask } from "../services/taskService";
import { TASK_DEMO_MODE } from "../config/appConfig";
import { validateFile } from "../utils/fileValidation";
import { MAX_PROMPT_LENGTH } from "../utils/taskValidation";

// ========================================
// CREATE TASK CONTEXT
// ========================================

const TaskContext = createContext(undefined);

// ========================================
// EMPTY WORKSPACE
// ========================================

function createEmptyWorkspace() {
  return {
    prompt: "",
    file: null,
    selectedTemplate: null,
  };
}

// ========================================
// NORMALIZE TEMPLATE METADATA
// ========================================

function normalizeTemplate(template) {
  if (
    !template ||
    typeof template !== "object" ||
    typeof template.id !== "string" ||
    typeof template.prompt !== "string"
  ) {
    return null;
  }

  const acceptedExtensions = Array.isArray(
    template.acceptedExtensions
  )
    ? [
        ...new Set(
          template.acceptedExtensions
            .filter(
              (extension) =>
                typeof extension === "string"
            )
            .map((extension) =>
              extension
                .trim()
                .toLowerCase()
                .replace(/^\./, "")
            )
            .filter(Boolean)
        ),
      ]
    : [];

  return {
    ...template,
    requiresFile: Boolean(template.requiresFile),
    acceptedExtensions,
  };
}

// ========================================
// TASK CONTEXT PROVIDER
// ========================================

export function TaskProvider({ children }) {
  // Single source of truth for workspace inputs.

  const [workspaceDraft, setWorkspaceDraft] =
    useState(createEmptyWorkspace);

  // Used to reset attachment input controls.

  const [workspaceVersion, setWorkspaceVersion] =
    useState(0);

  // Prevent replacement during active submission.

  const submissionRef = useRef(false);

  // ======================================
  // CENTRALIZED EXECUTION STATE
  // ======================================

  const taskExecution = useTasks({
    requestExecution: TASK_DEMO_MODE
      ? executeDemoTask
      : executeLiveTask,
  });

  const {
    isExecuting,
    resetExecution,
    discardTaskResult,
    executeTask,
    retryTask,
    clearValidationErrors,
  } = taskExecution;

  // Keep stored-task deletion within the authenticated provider, so
  // its result can refresh whichever private page is currently mounted.
  const canDeleteStoredTask = useCallback(
    () => !TASK_DEMO_MODE && !isExecuting && !submissionRef.current,
    [isExecuting]
  );
  const {
    deletingTaskId,
    deleteStoredTask,
    taskDataRevision,
    lastRemovedTaskId,
  } = useTaskDeletion({
    canDelete: canDeleteStoredTask,
    discardResult: discardTaskResult,
  });

  // ======================================
  // CHECK WORKSPACE AVAILABILITY
  // ======================================

  const canReplaceWorkspace = useCallback(() => {
    if (isExecuting || submissionRef.current) {
      toast.error(
        "A task is currently executing. Please wait until it finishes."
      );

      return false;
    }

    return true;
  }, [isExecuting]);

  // ======================================
  // PREPARE TRANSFERRED TASK
  // ======================================

  const prepareTaskDraft = useCallback(
    ({
      prompt = "",
      file = null,
      selectedTemplate = null,
    } = {}) => {
      if (!canReplaceWorkspace()) {
        return false;
      }

      const cleanPrompt =
        typeof prompt === "string"
          ? prompt.trim()
          : "";

      if (cleanPrompt.length > MAX_PROMPT_LENGTH) {
        toast.error(
          "The transferred task exceeds the prompt character limit."
        );

        return false;
      }

      if (file) {
        const validation = validateFile(file);

        if (!validation.valid) {
          toast.error(
            validation.error ||
              "The transferred attachment is invalid."
          );

          return false;
        }
      }

      const draft = {
        prompt: cleanPrompt,
        file: file || null,
        selectedTemplate:
          normalizeTemplate(selectedTemplate),
      };

      if (!resetExecution()) {
        return false;
      }

      setWorkspaceDraft(draft);

      setWorkspaceVersion(
        (previous) => previous + 1
      );

      return true;
    },
    [canReplaceWorkspace, resetExecution]
  );

  // ======================================
  // UPDATE WORKSPACE PROMPT
  // ======================================

  const updateWorkspacePrompt = useCallback(
    (value) => {
      if (isExecuting || submissionRef.current) {
        return;
      }

      if (typeof value !== "string") {
        return;
      }

      setWorkspaceDraft((previous) => {
        const preserveTemplate =
          previous.selectedTemplate?.source === "agent" ||
          previous.selectedTemplate?.source === "history";

        return {
          ...previous,
          prompt: value,
          selectedTemplate: preserveTemplate
            ? previous.selectedTemplate
            : null,
        };
      });

      clearValidationErrors();
    },
    [isExecuting, clearValidationErrors]
  );

  // ======================================
  // UPDATE WORKSPACE ATTACHMENT
  // ======================================

  const updateWorkspaceFile = useCallback(
    (file) => {
      if (isExecuting || submissionRef.current) {
        return;
      }

      if (file) {
        const validation = validateFile(file);

        if (!validation.valid) {
          toast.error(
            validation.error ||
              "Invalid attachment."
          );

          return;
        }
      }

      setWorkspaceDraft((previous) => ({
        ...previous,
        file: file || null,
      }));

      clearValidationErrors("file");
    },
    [isExecuting, clearValidationErrors]
  );

  // ======================================
  // SELECT WORKSPACE TEMPLATE
  // ======================================

  const selectWorkspaceTemplate = useCallback(
    (template) => {
      if (isExecuting || submissionRef.current) {
        return false;
      }

      const normalizedTemplate =
        normalizeTemplate(template);

      if (!normalizedTemplate) {
        return false;
      }

      if (
        normalizedTemplate.prompt.length >
        MAX_PROMPT_LENGTH
      ) {
        toast.error(
          "The selected template exceeds the prompt character limit."
        );

        return false;
      }

      setWorkspaceDraft((previous) => ({
        ...previous,
        prompt: normalizedTemplate.prompt,
        selectedTemplate: normalizedTemplate,
      }));

      clearValidationErrors();

      return true;
    },
    [isExecuting, clearValidationErrors]
  );

  // ======================================
  // REMOVE TEMPLATE REQUIREMENTS
  // ======================================

  const removeWorkspaceTemplate = useCallback(() => {
    if (isExecuting || submissionRef.current) {
      return false;
    }

    setWorkspaceDraft((previous) => ({
      ...previous,
      selectedTemplate: null,
    }));

    clearValidationErrors();

    return true;
  }, [isExecuting, clearValidationErrors]);

  // ======================================
  // RESET WORKSPACE
  // ======================================

  const resetWorkspace = useCallback(() => {
    if (!canReplaceWorkspace()) {
      return false;
    }

    if (!resetExecution()) {
      return false;
    }

    setWorkspaceDraft(createEmptyWorkspace());

    setWorkspaceVersion(
      (previous) => previous + 1
    );

    return true;
  }, [canReplaceWorkspace, resetExecution]);

  // ======================================
  // START NEW TASK
  // ======================================

  const startNewTask = useCallback(() => {
    return resetWorkspace();
  }, [resetWorkspace]);

  // ======================================
  // EXECUTE CURRENT WORKSPACE
  // ======================================

  const executeWorkspaceTask = useCallback(async () => {
    if (isExecuting || submissionRef.current) {
      return null;
    }

    submissionRef.current = true;

    try {
      return await executeTask({
        prompt: workspaceDraft.prompt,
        file: workspaceDraft.file,
        selectedTemplate:
          workspaceDraft.selectedTemplate,
      });
    } finally {
      submissionRef.current = false;
    }
  }, [isExecuting, executeTask, workspaceDraft]);

  // ======================================
  // RETRY WORKSPACE EXECUTION
  // ======================================

  const retryWorkspaceTask = useCallback(async () => {
    if (isExecuting || submissionRef.current) {
      return null;
    }

    submissionRef.current = true;

    try {
      return await retryTask();
    } finally {
      submissionRef.current = false;
    }
  }, [isExecuting, retryTask]);

  // ======================================
  // CONTEXT VALUE
  // ======================================

  const contextValue = useMemo(
    () => ({
      prepareTaskDraft,

      workspaceDraft,
      workspaceVersion,

      updateWorkspacePrompt,
      updateWorkspaceFile,
      selectWorkspaceTemplate,
      removeWorkspaceTemplate,

      resetWorkspace,
      startNewTask,

      taskExecution,
      executeWorkspaceTask,
      retryWorkspaceTask,

      deleteStoredTask,
      deletingTaskId,
      taskDataRevision,
      lastRemovedTaskId,

      isExecuting,
    }),
    [
      prepareTaskDraft,
      workspaceDraft,
      workspaceVersion,
      updateWorkspacePrompt,
      updateWorkspaceFile,
      selectWorkspaceTemplate,
      removeWorkspaceTemplate,
      resetWorkspace,
      startNewTask,
      taskExecution,
      executeWorkspaceTask,
      retryWorkspaceTask,
      deleteStoredTask,
      deletingTaskId,
      taskDataRevision,
      lastRemovedTaskId,
      isExecuting,
    ]
  );

  return (
    <TaskContext.Provider value={contextValue}>
      {children}
    </TaskContext.Provider>
  );
}

// ========================================
// CUSTOM TASK CONTEXT HOOK
// ========================================

export function useTaskContext() {
  const context = useContext(TaskContext);

  if (context === undefined) {
    throw new Error(
      "useTaskContext must be used within a TaskProvider."
    );
  }

  return context;
}
