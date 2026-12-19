
import {
  validateFile,
  getFileExtension,
} from "./fileValidation";

import {
  MAX_PROMPT_LENGTH,
} from "../config/appConfig";


// ========================================
// BACKWARD-COMPATIBLE CONFIGURATION EXPORT
// ========================================

export { MAX_PROMPT_LENGTH };


// ========================================
// VALIDATE TASK REQUEST
// ========================================

export function validateTaskRequest({
  prompt = "",
  file = null,
  selectedTemplate = null,
} = {}) {

  const errors = {
    prompt: null,
    file: null,
  };


  // ========================================
  // VALIDATE TASK PROMPT
  // ========================================

  const cleanPrompt =
    typeof prompt === "string"
      ? prompt.trim()
      : "";

  if (!cleanPrompt) {

    errors.prompt =
      "Please enter task instructions.";

  } else if (
    prompt.length > MAX_PROMPT_LENGTH
  ) {

    errors.prompt =
      `Task instructions cannot exceed ${MAX_PROMPT_LENGTH.toLocaleString("en-IN")} characters.`;

  }


  // ========================================
  // VALIDATE ATTACHMENT
  // ========================================

  if (file) {

    const fileValidation =
      validateFile(file);

    if (!fileValidation.valid) {

      errors.file =
        fileValidation.error;

    }

  }


  // ========================================
  // VALIDATE TEMPLATE REQUIREMENTS
  // ========================================

  if (
    selectedTemplate?.requiresFile &&
    !errors.file
  ) {

    if (!file) {

      errors.file =
        `Please attach a file for the ${selectedTemplate.title} template.`;

    } else {

      const acceptedExtensions =
        selectedTemplate.acceptedExtensions || [];

      const extension =
        getFileExtension(file.name);

      if (
        acceptedExtensions.length > 0 &&
        !acceptedExtensions.includes(extension)
      ) {

        const supportedFormats =
          acceptedExtensions
            .map((item) => item.toUpperCase())
            .join(" / ");

        errors.file =
          `This template requires a ${supportedFormats} file.`;

      }

    }

  }


  // ========================================
  // RETURN VALIDATION RESULT
  // ========================================

  return {

    valid:
      !errors.prompt &&
      !errors.file,

    errors,

    data: {
      prompt: cleanPrompt,
      file,
    },

  };

}
