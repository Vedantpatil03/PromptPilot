
import {
  MAX_FILE_SIZE,
  MAX_FILE_SIZE_MB,
  ALLOWED_FILE_EXTENSIONS,
  ACCEPTED_FILE_TYPES,
} from "../config/appConfig";


// ========================================
// BACKWARD-COMPATIBLE CONFIGURATION EXPORTS
// ========================================

export {
  MAX_FILE_SIZE,
  ALLOWED_FILE_EXTENSIONS,
  ACCEPTED_FILE_TYPES,
};


// ========================================
// GET FILE EXTENSION
// ========================================

export function getFileExtension(filename = "") {

  const lastDotIndex =
    filename.lastIndexOf(".");

  if (
    lastDotIndex <= 0 ||
    lastDotIndex === filename.length - 1
  ) {
    return "";
  }

  return filename
    .slice(lastDotIndex + 1)
    .toLowerCase();

}


// ========================================
// FORMAT FILE SIZE
// ========================================

export function formatFileSize(bytes) {

  if (
    !Number.isFinite(bytes) ||
    bytes < 0
  ) {
    return "Unknown size";
  }

  if (bytes === 0) {
    return "0 B";
  }

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {

    return `${(bytes / 1024).toFixed(2)} KB`;

  }

  return `${(
    bytes / (1024 * 1024)
  ).toFixed(2)} MB`;

}


// ========================================
// GET FILE TYPE LABEL
// ========================================

export function getFileTypeLabel(filename) {

  const extension =
    getFileExtension(filename);

  const labels = {

    pdf: "PDF Document",

    csv: "CSV Dataset",

    xlsx: "Excel Spreadsheet",

  };

  return labels[extension] || "Unknown File";

}


// ========================================
// VALIDATE UPLOADED FILE
// ========================================

export function validateFile(file) {

  if (
    !file ||
    typeof File === "undefined" ||
    !(file instanceof File)
  ) {

    return {
      valid: false,
      error: "Please select a valid file.",
    };

  }


  // Validate file extension.

  const extension =
    getFileExtension(file.name);

  if (
    !ALLOWED_FILE_EXTENSIONS.includes(
      extension
    )
  ) {

    const supportedFormats =
      ALLOWED_FILE_EXTENSIONS
        .map((item) => item.toUpperCase())
        .join(", ");

    return {
      valid: false,
      error:
        `Unsupported file format. Supported formats: ${supportedFormats}.`,
    };

  }


  // Reject empty files.

  if (file.size === 0) {

    return {
      valid: false,
      error: "The selected file is empty.",
    };

  }


  // Validate maximum file size.

  if (file.size > MAX_FILE_SIZE) {

    return {
      valid: false,
      error:
        `File size exceeds the maximum allowed limit of ${MAX_FILE_SIZE_MB} MB.`,
    };

  }


  // File passed frontend validation.

  return {
    valid: true,
    error: null,
  };

}
