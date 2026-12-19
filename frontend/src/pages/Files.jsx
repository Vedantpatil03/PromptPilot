import {
  useState,
  useEffect,
  useRef,
} from "react";

import { useNavigate } from "react-router-dom";

import {
  FolderOpen,
  Plus,
  Info,
  ArrowRight,
} from "lucide-react";

import toast from "react-hot-toast";


// ========================================
// GENERATED FILE COMPONENTS
// ========================================

import FileStats from "../components/files/FileStats";

import FileFilters from "../components/files/FileFilters";

import FileList from "../components/files/FileList";

import FileDetailsModal from "../components/files/FileDetailsModal";


// ========================================
// COMMON COMPONENTS
// ========================================

import Card from "../components/common/Card";

import Button from "../components/common/Button";

import Pagination from "../components/common/Pagination";


// ========================================
// CUSTOM HOOKS AND CONTEXT
// ========================================

import {
  useGeneratedFiles,
} from "../hooks/useGeneratedFiles";

import {
  useTaskContext,
} from "../context/TaskContext";


// ========================================
// VALIDATION UTILITIES
// ========================================

import {
  isValidGeneratedFileRecord,
} from "../utils/generatedFilesUtils";

import {
  isValidTaskId,
} from "../utils/taskDetailsUtils";


// ========================================
// PAGE CONFIGURATION
// ========================================

import { FILES_DEMO_MODE } from "../config/appConfig";

import {
  getLiveGeneratedFiles,
  getLiveGeneratedFilesStatistics,
} from "../services/generatedFilesService";


// ========================================
// GENERATED FILES PREVIEW NOTICE
// ========================================

function GeneratedFilesPreviewNotice() {

  return (

    <Card className="border-primary-500/20">

      <div className="flex min-w-0 items-start gap-3">

        <div
          className="flex h-10 w-10 shrink-0
                     items-center justify-center
                     rounded-xl bg-primary-500/10
                     text-primary-500"
        >

          <Info
            size={21}
            aria-hidden="true"
          />

        </div>

        <div className="min-w-0 space-y-2">

          <h2 className="text-sm font-semibold text-foreground">

            Demonstration Mode

          </h2>

          <p className="text-sm leading-relaxed text-muted">

            This page displays sample generated
            file records associated with
            demonstration task history.

            Search, filtering, sorting,
            pagination and file details
            are available.

          </p>

          <p className="text-xs leading-relaxed text-muted">

            Actual file content, file sizes
            and downloads are unavailable
            in demonstration mode.

            Newly executed demo tasks are
            not automatically added to
            this collection.

            Live records and downloads
            will be connected during
            backend integration.

          </p>

        </div>

      </div>

    </Card>

  );

}


// ========================================
// ACTIVE EXECUTION NOTICE
// ========================================

function ActiveExecutionNotice({

  onOpenWorkspace,

}) {

  return (

    <div
      role="status"
      className="flex min-w-0 items-start
                 gap-3 rounded-xl border
                 border-primary-500/20
                 bg-primary-500/5 p-4"
    >

      <Info
        size={20}
        className="mt-0.5 shrink-0
                   text-primary-500"
        aria-hidden="true"
      />

      <div className="min-w-0 flex-1 space-y-2">

        <p className="text-sm font-semibold text-foreground">

          Task Execution in Progress

        </p>

        <p className="text-xs leading-relaxed text-muted">

          You can continue browsing generated
          files, viewing file information and
          exploring associated task records.

          Starting a new task is unavailable
          until the current execution finishes.

        </p>

        <Button

          type="button"

          variant="ghost"

          size="sm"

          icon={ArrowRight}

          onClick={onOpenWorkspace}

        >

          View Active Task

        </Button>

      </div>

    </div>

  );

}


// ========================================
// GENERATED FILES PAGE
// ========================================

export default function Files() {

  // ======================================
  // NAVIGATION AND TASK CONTEXT
  // ======================================

  const navigate = useNavigate();

  const {

    startNewTask,

    isExecuting,
    taskDataRevision,

  } = useTaskContext();


  // ======================================
  // GENERATED FILES CUSTOM HOOK
  // ======================================

  const generatedFiles = useGeneratedFiles({
    requestFiles: FILES_DEMO_MODE ? undefined : getLiveGeneratedFiles,
    requestStatistics: FILES_DEMO_MODE
      ? undefined
      : getLiveGeneratedFilesStatistics,
  });

  // Refresh the stored files if a workspace task finishes while this
  // page is open.
  const wasExecutingRef = useRef(isExecuting);
  const refreshFiles = generatedFiles.refreshFiles;

  useEffect(() => {
    const wasExecuting = wasExecutingRef.current;
    wasExecutingRef.current = isExecuting;

    if (!FILES_DEMO_MODE && wasExecuting && !isExecuting) {
      refreshFiles();
    }
  }, [isExecuting, refreshFiles]);


  // ======================================
  // SELECTED FILE STATE
  // ======================================

  const [
    selectedFile,
    setSelectedFile,
  ] = useState(null);

  const seenDeletionRevision = useRef(taskDataRevision);
  useEffect(() => {
    if (seenDeletionRevision.current === taskDataRevision) return;
    seenDeletionRevision.current = taskDataRevision;
    if (!FILES_DEMO_MODE) {
      setSelectedFile(null);
      refreshFiles();
    }
  }, [taskDataRevision, refreshFiles]);


  // ======================================
  // FILE LIST SCROLL REFERENCES
  // ======================================

  const fileListRef =
    useRef(null);

  const shouldScrollToListRef =
    useRef(false);


  // ======================================
  // SCROLL AFTER PAGE CHANGE
  // ======================================

  useEffect(() => {

    if (
      !shouldScrollToListRef.current ||
      generatedFiles.isBusy
    ) {
      return;
    }

    shouldScrollToListRef.current =
      false;


    // Do not scroll automatically
    // when the file request has failed.

    if (generatedFiles.hasError) {
      return;
    }


    const prefersReducedMotion =
      window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;


    fileListRef.current?.scrollIntoView({

      behavior: prefersReducedMotion
        ? "auto"
        : "smooth",

      block: "start",

    });

  }, [

    generatedFiles.isBusy,

    generatedFiles.page,

    generatedFiles.hasError,

  ]);


  // ======================================
  // CREATE NEW TASK
  // ======================================

  function handleCreateTask() {

    // Request a fresh workspace through
    // the centralized TaskContext.
    //
    // TaskContext prevents resetting
    // an actively executing task.

    const wasStarted =
      startNewTask();


    // Do not navigate when the
    // workspace reset is rejected.

    if (!wasStarted) {

      return false;

    }


    // Close any selected file details
    // only after the reset succeeds.

    setSelectedFile(null);


    navigate("/tasks");


    return true;

  }


  // ======================================
  // OPEN EXISTING TASK WORKSPACE
  // ======================================

  function handleOpenWorkspace() {

    // Ordinary navigation preserves
    // workspace instructions, attachments,
    // templates and execution results.

    setSelectedFile(null);

    navigate("/tasks");

  }


  // ======================================
  // OPEN FILE DETAILS
  // ======================================

  function handleViewFileDetails(file) {

    // Prevent opening stale file records
    // while the file list is refreshing.

    if (generatedFiles.isBusy) {

      return false;

    }


    // Validate the selected file record.

    if (
      !isValidGeneratedFileRecord(file)
    ) {

      toast.error(
        "Unable to open invalid file information."
      );

      return false;

    }


    // File details remain accessible
    // during active task execution.

    setSelectedFile(file);


    return true;

  }


  // ======================================
  // CLOSE FILE DETAILS
  // ======================================

  function handleCloseFileDetails() {

    setSelectedFile(null);

  }


  // ======================================
  // VIEW ASSOCIATED TASK
  // ======================================

  function handleViewTask(taskId) {

    const normalizedTaskId =
      typeof taskId === "string"
        ? taskId.trim()
        : "";


    // Validate both demonstration and
    // backend-generated task identifiers.

    if (
      !isValidTaskId(normalizedTaskId)
    ) {

      toast.error(
        "The associated task ID is invalid."
      );

      return false;

    }


    // Viewing historical task details
    // does not replace the active workspace.
    //
    // Therefore, navigation is permitted
    // during active task execution.

    setSelectedFile(null);


    navigate(
      `/history/${encodeURIComponent(
        normalizedTaskId
      )}`
    );


    return true;

  }


  // ======================================
  // HANDLE PAGINATION
  // ======================================

  function handlePageChange(nextPage) {

    if (

      generatedFiles.isBusy ||

      generatedFiles.hasError ||

      !Number.isInteger(nextPage) ||

      nextPage < 1 ||

      nextPage > generatedFiles.totalPages ||

      nextPage === generatedFiles.page

    ) {

      return;

    }


    shouldScrollToListRef.current =
      true;


    generatedFiles.setPage(nextPage);

  }


  // ======================================
  // REFRESH GENERATED FILES
  // ======================================

  function handleRefreshFiles() {

    if (

      generatedFiles.isBusy ||

      generatedFiles.isStatisticsLoading

    ) {

      return;

    }


    setSelectedFile(null);


    generatedFiles.refreshFiles();

  }


  // ======================================
  // GENERATED FILES PAGE INTERFACE
  // ======================================

  return (

    <div className="min-w-0 space-y-6">

      {/* =================================
          PAGE HEADER
      ================================= */}

      <div
        className="flex min-w-0 flex-col gap-4
                   sm:flex-row sm:items-start
                   sm:justify-between"
      >

        <div className="flex min-w-0 items-start gap-3">

          <div
            className="flex h-12 w-12 shrink-0
                       items-center justify-center
                       rounded-2xl bg-primary-500/10
                       text-primary-500"
          >

            <FolderOpen

              size={25}

              aria-hidden="true"

            />

          </div>

          <div className="min-w-0">

            <h1 className="page-title">

              Generated Files

            </h1>

            <p className="page-description">

              View and manage files generated
              by your AI agents.

            </p>

          </div>

        </div>


        {/* Create New Task action */}

        <Button

          type="button"

          variant="primary"

          icon={Plus}

          onClick={handleCreateTask}

          className="w-full shrink-0 sm:w-auto"

        >

          Create New Task

        </Button>

      </div>


      {/* =================================
          FILE COLLECTION MODE NOTICE
      ================================= */}

      {FILES_DEMO_MODE ? (
        <GeneratedFilesPreviewNotice />
      ) : (
        <Card className="border-primary-500/20">
          <div className="flex min-w-0 items-start gap-3">
            <Info
              size={21}
              className="mt-0.5 shrink-0 text-primary-500"
              aria-hidden="true"
            />
            <div className="min-w-0 space-y-1">
              <h2 className="text-sm font-semibold text-foreground">
                Live Generated Files
              </h2>
              <p className="text-xs leading-relaxed text-muted">
                Files are retrieved from stored task records. Download
                available reports and charts or view their associated
                task details.
              </p>
            </div>
          </div>
        </Card>
      )}


      {/* =================================
          ACTIVE EXECUTION NOTICE
      ================================= */}

      {isExecuting && (

        <ActiveExecutionNotice

          onOpenWorkspace={
            handleOpenWorkspace
          }

        />

      )}


      {/* =================================
          GENERATED FILE STATISTICS
      ================================= */}

      <FileStats

        statistics={
          generatedFiles.statistics
        }

        loading={
          generatedFiles.isStatisticsLoading
        }

        error={
          generatedFiles.statisticsError
        }

        onRetry={
          generatedFiles.retryStatistics
        }

        demoMode={FILES_DEMO_MODE}

      />


      {/* =================================
          SEARCH AND FILTER CONTROLS
      ================================= */}

      <FileFilters

        search={
          generatedFiles.search
        }

        fileType={
          generatedFiles.fileType
        }

        sort={
          generatedFiles.sort
        }

        pageSize={
          generatedFiles.pageSize
        }

        isLoading={
          generatedFiles.isLoading
        }

        isSearching={
          generatedFiles.isSearching
        }

        onSearchChange={
          generatedFiles.setSearch
        }

        onFileTypeChange={
          generatedFiles.setFileType
        }

        onSortChange={
          generatedFiles.setSort
        }

        onPageSizeChange={
          generatedFiles.setPageSize
        }

        onClearFilters={
          generatedFiles.clearFilters
        }

        onRefresh={
          generatedFiles.isStatisticsLoading
            ? undefined
            : handleRefreshFiles
        }

      />


      {/* =================================
          GENERATED FILE LIST
      ================================= */}

      <div

        ref={fileListRef}

        className="min-w-0 scroll-mt-4"

      >

        <FileList

          files={
            generatedFiles.files
          }

          pagination={
            generatedFiles.pagination
          }

          loading={
            generatedFiles.isLoading
          }

          isSearching={
            generatedFiles.isSearching
          }

          error={
            generatedFiles.error
          }

          hasFilters={
            generatedFiles.hasFilters
          }

          hasNoFiles={
            generatedFiles.hasNoFiles
          }

          onRetry={
            generatedFiles.retryFiles
          }

          onClearFilters={
            generatedFiles.clearFilters
          }

          onCreateTask={
            handleCreateTask
          }

          onViewDetails={
            handleViewFileDetails
          }

          onViewTask={
            handleViewTask
          }

          demoMode={FILES_DEMO_MODE}

          disabled={
            generatedFiles.isBusy
          }

        />

      </div>


      {/* =================================
          PAGINATION
      ================================= */}

      {!generatedFiles.hasError && (

        <Pagination

          pagination={
            generatedFiles.paginationForComponent
          }

          onPageChange={
            handlePageChange
          }

          loading={
            generatedFiles.isBusy
          }

          itemLabel="files"

          showWhenSinglePage={true}

        />

      )}


      {/* =================================
          FILE DETAILS MODAL
      ================================= */}

      {selectedFile !== null && (

        <FileDetailsModal

          key={selectedFile.file_id}

          open={true}

          file={selectedFile}

          onClose={
            handleCloseFileDetails
          }

          onViewTask={
            handleViewTask
          }

          demoMode={FILES_DEMO_MODE}

        />

      )}

    </div>

  );

}
