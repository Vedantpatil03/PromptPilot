
import {
  ALLOWED_FILE_EXTENSIONS,
  getFileExtension,
} from "./fileValidation";

// ========================================
// HISTORICAL ATTACHMENT REQUIREMENTS
// ========================================

export function getHistoricalAttachmentRequirements(
  task = null
) {
  const originalFileName =
    typeof task?.uploaded_file === "string"
      ? task.uploaded_file.trim()
      : "";

  // ======================================
  // NO ORIGINAL ATTACHMENT
  // ======================================

  if (!originalFileName) {
    return {
      originalFileName: null,
      requiresFile: false,
      acceptedExtensions: [],
      fileLabel: "No attachment required",
    };
  }

  // ======================================
  // EXTRACT ORIGINAL FILE EXTENSION
  // ======================================

  const originalExtension =
    getFileExtension(originalFileName);

  // ======================================
  // DETERMINE COMPATIBLE FORMATS
  // ======================================

  // Preserve the original attachment format
  // when it is supported by the workspace.
  //
  // Otherwise, allow currently supported
  // upload formats as a fallback.

  const acceptedExtensions =
    ALLOWED_FILE_EXTENSIONS.includes(
      originalExtension
    )
      ? [originalExtension]
      : [...ALLOWED_FILE_EXTENSIONS];

  // ======================================
  // GENERATE ATTACHMENT LABEL
  // ======================================

  const extensionLabel =
    acceptedExtensions
      .map((extension) =>
        extension.toUpperCase()
      )
      .join(" / ");

  return {
    originalFileName,
    requiresFile: true,
    acceptedExtensions,
    fileLabel:
      `Required attachment: ${extensionLabel}`,
  };
}

// ========================================
// CREATE HISTORICAL TASK TEMPLATE
// ========================================

export function createHistoricalTemplate(
  task,
  prompt
) {
  // The calling component must validate
  // the task ID and prompt before reuse.

  const taskId =
    typeof task?.task_id === "string"
      ? task.task_id.trim()
      : "";

  const normalizedPrompt =
    typeof prompt === "string"
      ? prompt.trim()
      : "";

  // ======================================
  // GET ATTACHMENT REQUIREMENTS
  // ======================================

  const {
    originalFileName,
    requiresFile,
    acceptedExtensions,
    fileLabel,
  } = getHistoricalAttachmentRequirements(task);

  // ======================================
  // RETURN HISTORICAL TEMPLATE
  // ======================================

  return {
    id: `history-${taskId}`,

    title: "Reused Task Instructions",

    prompt: normalizedPrompt,

    requiresFile,

    acceptedExtensions,

    fileLabel,

    source: "history",

    originalTaskId: taskId,

    originalFileName,
  };
}
