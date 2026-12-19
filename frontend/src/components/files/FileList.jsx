
import {
  FolderOpen,
  SearchX,
  RefreshCw,
  Info,
  CircleAlert,
} from "lucide-react";

import Card from "../common/Card";
import Button from "../common/Button";
import EmptyState from "../common/EmptyState";
import ErrorMessage from "../common/ErrorMessage";

import FileCard from "./FileCard";

import {
  GENERATED_FILES_PAGE_SIZE,
  isValidGeneratedFileRecord,
} from "../../utils/generatedFilesUtils";

import {
  formatNumber,
} from "../../utils/formatters";


// ========================================
// FILE CARD LOADING SKELETON
// ========================================

function FileCardSkeleton() {

  return (
    <Card className="h-full min-w-0">

      <div className="animate-pulse space-y-5">

        {/* File header skeleton */}

        <div className="flex items-start gap-3">

          <div className="h-12 w-12 shrink-0 rounded-xl bg-surface-hover" />

          <div className="min-w-0 flex-1 space-y-3">

            <div className="h-4 w-3/4 rounded bg-surface-hover" />

            <div className="h-5 w-24 max-w-full rounded bg-surface-hover" />

          </div>

        </div>


        {/* File metadata skeleton */}

        <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-2">

          {Array.from(
            { length: 2 },
            (_, index) => (

              <div
                key={index}
                className="space-y-2"
              >

                <div className="h-3 w-20 max-w-full rounded bg-surface-hover" />

                <div className="h-4 w-28 max-w-full rounded bg-surface-hover" />

              </div>

            )
          )}

        </div>


        {/* Associated task skeleton */}

        <div className="space-y-4 rounded-xl border border-border p-3">

          <div className="flex items-center justify-between gap-3">

            <div className="h-4 w-28 max-w-full rounded bg-surface-hover" />

            <div className="h-5 w-16 shrink-0 rounded-full bg-surface-hover" />

          </div>

          <div className="h-3 w-16 rounded bg-surface-hover" />

          <div className="h-4 w-3/4 rounded bg-surface-hover" />

          <div className="space-y-2">

            <div className="h-3 w-full rounded bg-surface-hover" />

            <div className="h-3 w-full rounded bg-surface-hover" />

            <div className="h-3 w-2/3 rounded bg-surface-hover" />

          </div>

        </div>


        {/* Action skeleton */}

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">

          <div className="h-9 rounded-lg bg-surface-hover" />

          <div className="h-9 rounded-lg bg-surface-hover" />

        </div>

        <div className="h-9 rounded-lg bg-surface-hover" />

      </div>

    </Card>
  );

}


// ========================================
// FILE LIST HEADER
// ========================================

function FileListHeader({
  pagination = null,
  loading = false,
  isSearching = false,
}) {

  const hasValidCount =
    Number.isInteger(pagination?.totalFiles) &&
    pagination.totalFiles >= 0;

  const totalFiles =
    hasValidCount
      ? pagination.totalFiles
      : null;

  const countLabel =
    totalFiles === 1
      ? "file"
      : "files";

  return (
    <div className="flex flex-wrap items-start justify-between gap-3">

      <div className="min-w-0">

        <h2 className="text-xl font-semibold text-foreground">
          Generated File Records
        </h2>

        <p className="mt-1 text-sm text-muted">
          Explore files associated with historical task executions.
        </p>

      </div>

      <div
        role="status"
        aria-live="polite"
        className="
          rounded-lg border border-border
          bg-surface px-3 py-2
          text-xs font-medium text-muted
        "
      >

        {isSearching

          ? "Searching..."

          : loading

            ? "Loading files..."

            : totalFiles === null

              ? "Count unavailable"

              : `${formatNumber(totalFiles)} ${countLabel}`}

      </div>

    </div>
  );

}


// ========================================
// FILE LIST COMPONENT
// ========================================

export default function FileList({

  files = [],

  pagination = null,

  loading = false,

  isSearching = false,

  error = null,

  hasFilters = false,

  hasNoFiles = false,

  onRetry,

  onClearFilters,

  onCreateTask,

  onViewDetails,

  onViewTask,

  demoMode = true,

  disabled = false,

  className = "",

}) {

  // ======================================
  // LOADING AND SEARCHING STATE
  // ======================================

  if (loading || isSearching) {

    const requestedPageSize =
      pagination?.pageSize;

    const skeletonCount =
      Number.isInteger(requestedPageSize) &&
      requestedPageSize > 0

        ? Math.min(requestedPageSize, 6)

        : GENERATED_FILES_PAGE_SIZE;

    return (
      <section
        className={`space-y-4 ${className}`}
        aria-busy="true"
      >

        <FileListHeader
          pagination={pagination}
          loading={loading}
          isSearching={isSearching}
        />

        <div
          className="
            grid grid-cols-1 gap-4
            xl:grid-cols-2
            2xl:grid-cols-3
          "
          aria-hidden="true"
        >

          {Array.from(
            { length: skeletonCount },
            (_, index) => (

              <FileCardSkeleton key={index} />

            )
          )}

        </div>

      </section>
    );

  }


  // ======================================
  // REQUEST ERROR STATE
  // ======================================

  if (error) {

    return (
      <section className={`space-y-4 ${className}`}>

        <FileListHeader />

        <ErrorMessage
          title="Unable to load generated files"
          message={error}
          onRetry={onRetry}
          retryLabel="Retry Files"
        />

      </section>
    );

  }


  // ======================================
  // VALIDATE FILE COLLECTION
  // ======================================

  const hasValidFiles =
    Array.isArray(files) &&
    files.every(
      isValidGeneratedFileRecord
    );

  const hasUniqueIds =
    hasValidFiles &&
    new Set(
      files.map((file) => file.file_id)
    ).size === files.length;

  if (!hasValidFiles || !hasUniqueIds) {

    return (
      <section className={`space-y-4 ${className}`}>

        <FileListHeader />

        <ErrorMessage
          title="Invalid generated file records"
          message="The retrieved file collection could not be validated."
          onRetry={onRetry}
          retryLabel="Reload Files"
        />

      </section>
    );

  }


  // ======================================
  // VALIDATE PAGINATION INFORMATION
  // ======================================

  const hasValidPagination =
    pagination !== null &&

    Number.isInteger(pagination.totalFiles) &&
    pagination.totalFiles >= 0 &&

    Number.isInteger(pagination.page) &&
    pagination.page >= 1 &&

    Number.isInteger(pagination.pageSize) &&
    pagination.pageSize >= 1 &&

    Number.isInteger(pagination.totalPages) &&
    pagination.totalPages === Math.ceil(
      pagination.totalFiles /
      pagination.pageSize
    ) &&

    Number.isInteger(pagination.startIndex) &&

    Number.isInteger(pagination.endIndex) &&

    typeof pagination.hasNextPage === "boolean" &&

    typeof pagination.hasPreviousPage === "boolean";

  const expectedStartIndex =
    hasValidPagination &&
    pagination.totalFiles > 0

      ? (pagination.page - 1) *
          pagination.pageSize + 1

      : 0;

  const expectedEndIndex =
    hasValidPagination &&
    pagination.totalFiles > 0

      ? Math.min(
          pagination.page *
          pagination.pageSize,
          pagination.totalFiles
        )

      : 0;

  const expectedFileCount =
    hasValidPagination &&
    pagination.totalFiles > 0

      ? expectedEndIndex -
        expectedStartIndex + 1

      : 0;

  const hasConsistentPagination =
    hasValidPagination &&

    pagination.page <=
      Math.max(1, pagination.totalPages) &&

    pagination.startIndex ===
      expectedStartIndex &&

    pagination.endIndex ===
      expectedEndIndex &&

    pagination.hasNextPage ===
      (pagination.page < pagination.totalPages) &&

    pagination.hasPreviousPage ===
      (pagination.page > 1) &&

    files.length === expectedFileCount;

  if (!hasConsistentPagination) {

    return (
      <section className={`space-y-4 ${className}`}>

        <FileListHeader />

        <Card>

          <div className="flex items-start gap-3">

            <CircleAlert
              size={22}
              className="shrink-0 text-warning"
            />

            <div className="min-w-0 flex-1">

              <h3 className="font-semibold text-foreground">
                File List Information Unavailable
              </h3>

              <p className="mt-1 text-sm text-muted">
                The file records and pagination
                information could not be reconciled.
              </p>

              {typeof onRetry === "function" && (

                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  icon={RefreshCw}
                  onClick={onRetry}
                  disabled={disabled}
                  className="mt-3"
                >
                  Reload Files
                </Button>

              )}

            </div>

          </div>

        </Card>

      </section>
    );

  }


  // ======================================
  // EMPTY FILE COLLECTION
  // ======================================

  if (files.length === 0) {

    const showNoMatchingFiles =
      hasFilters && !hasNoFiles;

    return (
      <section className={`space-y-4 ${className}`}>

        <FileListHeader
          pagination={pagination}
        />

        {showNoMatchingFiles ? (

          <EmptyState
            icon={SearchX}
            title="No Matching Files"
            description="No generated files match your current search or file type. Try changing or clearing the filters."
            actionLabel={
              !disabled &&
              typeof onClearFilters === "function"

                ? "Clear Filters"

                : undefined
            }
            onAction={
              disabled
                ? undefined
                : onClearFilters
            }
          />

        ) : (

          <EmptyState
            icon={FolderOpen}
            title="No Generated Files Yet"
            description={
              demoMode

                ? "No demonstration file records are available."

                : "Generated files will appear here when recorded task executions produce file outputs."
            }
            actionLabel={
              !disabled &&
              typeof onCreateTask === "function"

                ? "Go to Task Workspace"

                : undefined
            }
            onAction={
              disabled
                ? undefined
                : onCreateTask
            }
          />

        )}

      </section>
    );

  }


  // ======================================
  // GENERATED FILE RECORDS
  // ======================================

  return (
    <section
      className={`space-y-4 ${className}`}
      aria-label="Generated file records"
    >

      <FileListHeader
        pagination={pagination}
      />


      {/* File range information */}

      <p className="text-xs text-muted">

        Showing{" "}

        <span className="font-medium text-foreground">
          {formatNumber(
            pagination.startIndex
          )}
          {"–"}
          {formatNumber(
            pagination.endIndex
          )}
        </span>

        {" "}of{" "}

        <span className="font-medium text-foreground">
          {formatNumber(
            pagination.totalFiles
          )}
        </span>

        {" "}matching file records.

      </p>


      {/* Responsive file card grid */}

      <div
        role="list"
        className="
          grid grid-cols-1 gap-4
          xl:grid-cols-2
          2xl:grid-cols-3
        "
      >

        {files.map((file) => (

          <div
            key={file.file_id}
            role="listitem"
            className="min-w-0"
          >

            <FileCard
              file={file}
              onViewDetails={onViewDetails}
              onViewTask={onViewTask}
              demoMode={demoMode}
              disabled={disabled}
            />

          </div>

        ))}

      </div>


      {/* File record information */}

      <div
        className="
          flex items-start gap-2
          rounded-xl border border-border
          bg-surface/50 p-3
        "
      >

        <Info
          size={17}
          aria-hidden="true"
          className="mt-0.5 shrink-0 text-primary-500"
        />

        <div className="space-y-1 text-xs leading-relaxed text-muted">

          <p>

            File records are associated with
            historical task executions, including
            partially completed and partially
            failed tasks.

          </p>

          {demoMode && (

            <p>

              Demonstration records contain file
              metadata only. Newly executed demo
              tasks are not automatically added
              to this collection.

            </p>

          )}

        </div>

      </div>

    </section>
  );

}
