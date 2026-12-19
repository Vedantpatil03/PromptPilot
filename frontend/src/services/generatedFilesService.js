import { getAllTaskHistory } from "./historyService";

import {
  GENERATED_FILES_PAGE_SIZE,
  extractGeneratedFiles,
  getGeneratedFilesStatistics,
  filterGeneratedFiles,
  sortGeneratedFiles,
  paginateGeneratedFiles,
} from "../utils/generatedFilesUtils";

// Actual generated-file metadata is embedded in backend task records.
// Reuse the history paging service and the existing file-record mapper.
export async function getLiveGeneratedFileRecords({ signal } = {}) {
  const history = await getAllTaskHistory({ signal });
  signal?.throwIfAborted();

  return extractGeneratedFiles(history);
}

// Match the existing generated files hook's service contract.
export async function getLiveGeneratedFiles(
  {
    page = 1,
    pageSize = GENERATED_FILES_PAGE_SIZE,
    search = "",
    fileType = "all",
    sort = "newest",
  } = {},
  { signal } = {}
) {
  const files = await getLiveGeneratedFileRecords({ signal });
  const filtered = filterGeneratedFiles(files, { search, fileType });
  const sorted = sortGeneratedFiles(filtered, sort);

  return paginateGeneratedFiles(sorted, { page, pageSize });
}

// Global statistics are independent of the selected file filters.
export async function getLiveGeneratedFilesStatistics({ signal } = {}) {
  const files = await getLiveGeneratedFileRecords({ signal });

  return getGeneratedFilesStatistics(files);
}
