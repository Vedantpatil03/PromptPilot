
import {
  useId,
} from "react";

import {
  Search,
  SlidersHorizontal,
  RefreshCw,
  RotateCcw,
  X,
  Loader2,
} from "lucide-react";

import Card from "../common/Card";
import Button from "../common/Button";

import {
  GENERATED_FILES_PAGE_SIZE,
  GENERATED_FILES_PAGE_SIZES,
  GENERATED_FILE_TYPE_OPTIONS,
  GENERATED_FILE_SORT_OPTIONS,
} from "../../utils/generatedFilesUtils";


// ========================================
// ACTIVE FILTER CHIP
// ========================================

function FilterChip({
  label,
  onRemove,
  disabled = false,
}) {

  return (
    <span
      className="
        inline-flex max-w-full
        items-center gap-2
        rounded-full
        border border-primary-500/20
        bg-primary-500/10
        px-3 py-1.5
        text-xs font-medium
        text-primary-500
      "
    >

      <span className="min-w-0 break-all">
        {label}
      </span>

      <button
        type="button"
        onClick={onRemove}
        disabled={disabled}
        aria-label={`Remove ${label}`}
        className="
          shrink-0 rounded-full p-0.5
          transition-colors
          hover:bg-primary-500/20
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-primary-500
          disabled:cursor-not-allowed
          disabled:opacity-50
        "
      >
        <X size={13} />
      </button>

    </span>
  );

}


// ========================================
// FILE FILTERS COMPONENT
// ========================================

export default function FileFilters({

  search = "",

  fileType = "all",

  sort = "newest",

  pageSize = GENERATED_FILES_PAGE_SIZE,

  isLoading = false,

  isSearching = false,

  disabled = false,

  onSearchChange,

  onFileTypeChange,

  onSortChange,

  onPageSizeChange,

  onClearFilters,

  onRefresh,

  className = "",

}) {

  // ======================================
  // ACCESSIBLE FIELD IDENTIFIERS
  // ======================================

  const searchId = useId();

  const fileTypeId = useId();

  const sortId = useId();

  const pageSizeId = useId();


  // ======================================
  // DERIVE CONTROL STATES
  // ======================================

  const normalizedSearch =
    typeof search === "string"
      ? search.trim()
      : "";

  const hasSearch =
    normalizedSearch.length > 0;

  const hasFileTypeFilter =
    fileType !== "all";

  const hasCustomSort =
    sort !== "newest";

  const hasActiveFilters =
    hasSearch ||
    hasFileTypeFilter ||
    hasCustomSort;

  const canClearFilters =
    hasActiveFilters ||
    search.length > 0;

  const isBusy =
    isLoading || isSearching;


  // ======================================
  // SELECTED OPTION LABELS
  // ======================================

  const selectedFileTypeLabel =
    GENERATED_FILE_TYPE_OPTIONS.find(
      (option) => option.value === fileType
    )?.label || "Unknown File Type";

  const selectedSortLabel =
    GENERATED_FILE_SORT_OPTIONS.find(
      (option) => option.value === sort
    )?.label || "Newest Task First";

  const searchPreview =
    normalizedSearch.length > 60

      ? `${normalizedSearch.slice(0, 60)}...`

      : normalizedSearch;


  // ======================================
  // FILE FILTER INTERFACE
  // ======================================

  return (
    <Card className={`min-w-0 ${className}`}>

      {/* Filter header */}

      <div className="flex flex-wrap items-start justify-between gap-4">

        <div className="flex min-w-0 items-start gap-3">

          <div
            className="
              flex h-10 w-10 shrink-0
              items-center justify-center
              rounded-xl bg-primary-500/10
              text-primary-500
            "
          >

            <SlidersHorizontal
              size={20}
              aria-hidden="true"
            />

          </div>

          <div className="min-w-0">

            <h2 className="text-lg font-semibold text-foreground">
              Search and Filters
            </h2>

            <p className="mt-1 text-sm text-muted">
              Find generated files using search,
              file types and sorting options.
            </p>

          </div>

        </div>


        {/* Refresh action */}

        <Button
          type="button"
          variant="secondary"
          size="sm"
          icon={RefreshCw}
          loading={isLoading}
          disabled={
            disabled ||
            isBusy ||
            typeof onRefresh !== "function"
          }
          onClick={onRefresh}
          className="shrink-0"
        >
          Refresh
        </Button>

      </div>


      {/* Search input */}

      <div className="mt-5">

        <label
          htmlFor={searchId}
          className="field-label"
        >
          Search Generated Files
        </label>

        <div className="relative">

          <Search
            size={19}
            aria-hidden="true"
            className="
              pointer-events-none
              absolute left-3 top-1/2
              -translate-y-1/2 text-muted
            "
          />

          <input
            id={searchId}
            type="search"
            value={search}
            onChange={(event) =>
              onSearchChange?.(
                event.target.value
              )
            }
            placeholder="Search filename, task ID or task prompt..."
            disabled={
              disabled ||
              typeof onSearchChange !== "function"
            }
            autoComplete="off"
            className="
              input-field w-full min-w-0
              !pl-10 !pr-12
              [&::-webkit-search-cancel-button]:hidden
            "
          />


          {/* Search status or clear action */}

          <div
            className="
              absolute right-3 top-1/2
              flex -translate-y-1/2
              items-center
            "
          >

            {isSearching ? (

              <Loader2
                size={18}
                className="animate-spin text-primary-500"
                aria-label="Waiting for search"
              />

            ) : search.length > 0 ? (

              <button
                type="button"
                onClick={() =>
                  onSearchChange?.("")
                }
                disabled={
                  disabled ||
                  typeof onSearchChange !== "function"
                }
                aria-label="Clear file search"
                className="
                  rounded-md p-1
                  text-muted
                  transition-colors
                  hover:bg-surface-hover
                  hover:text-foreground
                  focus-visible:outline-none
                  focus-visible:ring-2
                  focus-visible:ring-primary-500
                  disabled:opacity-50
                "
              >
                <X size={17} />
              </button>

            ) : null}

          </div>

        </div>

        <p className="mt-2 text-xs leading-relaxed text-muted">
          Search also includes file categories,
          original task instructions and task status.
        </p>

      </div>


      {/* Filter controls */}

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">


        {/* File type filter */}

        <div className="min-w-0">

          <label
            htmlFor={fileTypeId}
            className="field-label"
          >
            File Type
          </label>

          <select
            id={fileTypeId}
            value={fileType}
            onChange={(event) =>
              onFileTypeChange?.(
                event.target.value
              )
            }
            disabled={
              disabled ||
              typeof onFileTypeChange !== "function"
            }
            className="input-field w-full min-w-0"
          >

            {GENERATED_FILE_TYPE_OPTIONS.map(
              (option) => (

                <option
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </option>

              )
            )}

          </select>

        </div>


        {/* Sorting */}

        <div className="min-w-0">

          <label
            htmlFor={sortId}
            className="field-label"
          >
            Sort By
          </label>

          <select
            id={sortId}
            value={sort}
            onChange={(event) =>
              onSortChange?.(
                event.target.value
              )
            }
            disabled={
              disabled ||
              typeof onSortChange !== "function"
            }
            className="input-field w-full min-w-0"
          >

            {GENERATED_FILE_SORT_OPTIONS.map(
              (option) => (

                <option
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </option>

              )
            )}

          </select>

        </div>


        {/* Page size */}

        <div className="min-w-0">

          <label
            htmlFor={pageSizeId}
            className="field-label"
          >
            Files Per Page
          </label>

          <select
            id={pageSizeId}
            value={pageSize}
            onChange={(event) =>
              onPageSizeChange?.(
                Number(event.target.value)
              )
            }
            disabled={
              disabled ||
              typeof onPageSizeChange !== "function"
            }
            className="input-field w-full min-w-0"
          >

            {GENERATED_FILES_PAGE_SIZES.map(
              (size) => (

                <option
                  key={size}
                  value={size}
                >
                  {size} files
                </option>

              )
            )}

          </select>

        </div>

      </div>


      {/* Sorting information */}

      <p className="mt-3 text-xs leading-relaxed text-muted">

        Date sorting uses the associated task
        completion time. Unknown file sizes
        appear last when sorting by size.

      </p>


      {/* Active filters and reset action */}

      <div
        className="
          mt-5 flex flex-col gap-3
          border-t border-border pt-4
          sm:flex-row sm:items-center
          sm:justify-between
        "
      >

        <div className="flex min-w-0 flex-wrap items-center gap-2">

          {hasActiveFilters ? (

            <>

              <span className="text-xs font-medium text-muted">
                Active filters:
              </span>

              {hasSearch && (

                <FilterChip
                  label={`Search: ${searchPreview}`}
                  onRemove={() =>
                    onSearchChange?.("")
                  }
                  disabled={
                    disabled ||
                    typeof onSearchChange !== "function"
                  }
                />

              )}

              {hasFileTypeFilter && (

                <FilterChip
                  label={selectedFileTypeLabel}
                  onRemove={() =>
                    onFileTypeChange?.("all")
                  }
                  disabled={
                    disabled ||
                    typeof onFileTypeChange !== "function"
                  }
                />

              )}

              {hasCustomSort && (

                <FilterChip
                  label={selectedSortLabel}
                  onRemove={() =>
                    onSortChange?.("newest")
                  }
                  disabled={
                    disabled ||
                    typeof onSortChange !== "function"
                  }
                />

              )}

            </>

          ) : (

            <span className="text-xs text-muted">
              No active search or filters.
            </span>

          )}

        </div>


        {/* Clear filters */}

        <Button
          type="button"
          variant="secondary"
          size="sm"
          icon={RotateCcw}
          disabled={
            disabled ||
            !canClearFilters ||
            typeof onClearFilters !== "function"
          }
          onClick={onClearFilters}
          className="w-full shrink-0 sm:w-auto"
        >
          Clear Filters
        </Button>

      </div>


      {/* Accessible retrieval status */}

      <div
        role="status"
        aria-live="polite"
        className="sr-only"
      >

        {isSearching

          ? "Waiting for search input."

          : isLoading

            ? "Retrieving generated files."

            : "File search controls ready."}

      </div>

    </Card>
  );

}
