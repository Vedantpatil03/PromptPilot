import {
  getFileExtension,
  formatFileSize,
} from "./fileValidation";


// ========================================
// BACKEND API CONFIGURATION
// ========================================

import { API_BASE_URL } from "../config/appConfig";


// ========================================
// SUPPORTED IMAGE EXTENSIONS
// ========================================

const IMAGE_EXTENSIONS = [
  "png",
  "jpg",
  "jpeg",
];


// ========================================
// RESOLVE GENERATED FILE URL
// ========================================

export function resolveGeneratedFileUrl(downloadUrl) {

  if (
    typeof downloadUrl !== "string" ||
    !downloadUrl.trim()
  ) {
    return null;
  }

  try {

    const apiBase = new URL(API_BASE_URL);

    const resolvedUrl = new URL(
      downloadUrl,
      `${apiBase.href.replace(/\/+$/, "")}/`
    );

    const downloadPrefix =
      `${apiBase.pathname.replace(/\/+$/, "")}/files/download/`;

    // Allow only HTTP or HTTPS URLs.

    if (
      !["http:", "https:"].includes(
        resolvedUrl.protocol
      )
    ) {
      return null;
    }

    // Allow only the configured backend.

    if (
      resolvedUrl.origin !== apiBase.origin ||
      resolvedUrl.username ||
      resolvedUrl.password
    ) {
      return null;
    }

    // Allow only generated file download endpoints.

    if (
      !resolvedUrl.pathname.startsWith(
        downloadPrefix
      ) ||
      resolvedUrl.pathname === downloadPrefix
    ) {
      return null;
    }

    return resolvedUrl.href;

  } catch {

    return null;

  }

}


// ========================================
// CHECK IMAGE FILE
// ========================================

export function isImageFile(file) {

  const extension = getFileExtension(
    file?.file_name || ""
  );

  return IMAGE_EXTENSIONS.includes(
    extension
  );

}


// ========================================
// GET GENERATED FILE TYPE
// ========================================

export function getGeneratedFileType(file) {

  const extension = getFileExtension(
    file?.file_name || ""
  );

  const labels = {

    pdf: "PDF Document",

    png: "PNG Image",

    jpg: "JPEG Image",

    jpeg: "JPEG Image",

    csv: "CSV Dataset",

    xlsx: "Excel Spreadsheet",

    txt: "Text Document",

    docx: "Word Document",

  };

  return labels[extension] ||
    "Generated File";

}


// ========================================
// FORMAT GENERATED FILE SIZE
// ========================================

export function getGeneratedFileSize(file) {

  const size = file?.file_size_bytes;

  if (
    !Number.isFinite(size) ||
    size <= 0
  ) {
    return "Size unavailable";
  }

  return formatFileSize(size);

}
