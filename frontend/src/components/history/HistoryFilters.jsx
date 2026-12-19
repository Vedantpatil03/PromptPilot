
import { useId } from "react";

import {
  Search,
  ListFilter,
  ArrowUpDown,
  Layers,
  RotateCcw,
  RefreshCw,
  X,
  Loader2,
  Info,
} from "lucide-react";

import Card from "../common/Card";
import Button from "../common/Button";

import {
  HISTORY_PAGE_SIZE,
  HISTORY_PAGE_SIZES,
  HISTORY_STATUS_OPTIONS,
  HISTORY_SORT_OPTIONS,
  getHistoryStatusLabel,
} from "../../utils/historyUtils";


// ========================================
// REUSABLE FILTER SELECT COMPONENT
// ========================================

function FilterSelect({
  id,
  label,
  value,
  options = [],
  onChange,
  icon: Icon,
  disabled = false,
}) {
  return (
    <div className="min-w-0 space-y-2">

      <label
        htmlFor={id}
        className="field-label"
      >
        {label}
      </label>

      <div className="relative min-w-0">

        {Icon && (

          <Icon
            size={17}
            className="
              pointer-events-none absolute
              left-3 top-1/2
              -translate-y-1/2
              text-muted
            "
            aria-hidden="true"
          />

        )}

        <select
          id={id}
          value={value}
          onChange={(event) =>
            onChange?.(event.target.value)
          }
          disabled={disabled}
          className={`
            input-field w-full min-w-0
            ${Icon ? "!pl-10" : ""}
            !pr-8
            disabled:cursor-not-allowed
            disabled:opacity-60
          `}
        >

          {options.map((option) => (

            <option
              key={option.value}
              value={option.value}
              className="bg-surface text-foreground"
            >
              {option.label}
            </option>

          ))}

        </select>

      </div>

    </div>
  );
}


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
        inline-flex max-w-full min-w-0
        items-center gap-2
        rounded-lg border border-primary-500/20
        bg-primary-500/10
        px-2.5 py-1.5
        text-xs font-medium
        text-primary-700
        dark:text-primary-300
      "
    >

      <span
        className="min-w-0 break-all"
        title={label}
      >
        {label}
      </span>

      {typeof onRemove === "function" && (

        <button
          type="button"
          disabled={disabled}
          onClick={onRemove}
          aria-label={`Remove ${label} filter`}
          className="
            shrink-0 rounded
            p-0.5
            transition-colors
            hover:bg-primary-500/20
            focus-visible:outline
            focus-visible:outline-2
            focus-visible:outline-primary-500
            disabled:opacity-50
          "
        >
          <X size={13} aria-hidden="true" />
        </button>

      )}

    </span>
  );
}


// ========================================
// MAIN HISTORY FILTERS COMPONENT
// ========================================

export default function HistoryFilters({
  search = "",

  status = "all",

  sort = "newest",

  pageSize = HISTORY_PAGE_SIZE,

  isLoading = false,

  isSearching = false,

  disabled = false,

  onSearchChange,

  onStatusChange,

  onSortChange,

  onPageSizeChange,

  onClearFilters,

  onRefresh,

  className = "",
}) {

  // ======================================
  // ACCESSIBLE FIELD IDENTIFIERS
  // ======================================

  const componentId = useId();

  const searchId = `${componentId}-search`;

  const statusId = `${componentId}-status`;

  const sortId = `${componentId}-sort`;

  const pageSizeId = `${componentId}-page-size`;

  const searchHelpId = `${componentId}-search-help`;


  // ======================================
  // PREPARE FILTER STATE
  // ======================================

  const searchValue =
    typeof search === "string"
      ? search
      : "";

  const hasSearch =
    Boolean(searchValue.trim());

  const hasStatusFilter =
    status !== "all";

  const hasCustomSort =
    sort !== "newest";

  const hasActiveFilters =
    hasSearch ||
    hasStatusFilter ||
    hasCustomSort;

  const isBusy =
    isLoading || isSearching;


  const activeFilterCount =
    Number(hasSearch) +
    Number(hasStatusFilter) +
    Number(hasCustomSort);


  const selectedSortLabel =
    HISTORY_SORT_OPTIONS.find(
      (option) => option.value === sort
    )?.label || "Newest First";


  const pageSizeOptions =
    HISTORY_PAGE_SIZES.map((size) => ({
      value: String(size),

      label: `${size} tasks`,
    }));


  // Preserve an externally supplied valid
  // page size if it is not a default option.

  if (
    Number.isInteger(pageSize) &&
    pageSize >= 1 &&
    pageSize <= 100 &&
    !HISTORY_PAGE_SIZES.includes(pageSize)
  ) {
    pageSizeOptions.push({
      value: String(pageSize),

      label: `${pageSize} tasks`,
    });
  }


  // ======================================
  // EVENT HANDLERS
  // ======================================

  function handleSearchChange(event) {
    if (disabled) {
      return;
    }

    onSearchChange?.(event.target.value);
  }


  function handleClearSearch() {
    if (disabled) {
      return;
    }

    onSearchChange?.("");
  }


  function handlePageSizeChange(value) {
    if (disabled) {
      return;
    }

    const nextPageSize = Number(value);

    if (
      Number.isInteger(nextPageSize) &&
      nextPageSize >= 1 &&
      nextPageSize <= 100
    ) {
      onPageSizeChange?.(nextPageSize);
    }
  }


  function handleClearFilters() {
    if (disabled) {
      return;
    }

    onClearFilters?.();
  }


  function handleRefresh() {
    if (disabled || isBusy) {
      return;
    }

    onRefresh?.();
  }


  // ======================================
  // RENDER COMPONENT
  // ======================================

  return (
    <Card
      title="Search and Filters"
      description="Find previous tasks and organize your task history."
      icon={ListFilter}
      className={`min-w-0 ${className}`}
    >

      <div className="min-w-0 space-y-5">

        {/* ============================= */}
        {/* SEARCH INPUT                  */}
        {/* ============================= */}

        <div className="min-w-0 space-y-2">

          <label
            htmlFor={searchId}
            className="field-label"
          >
            Search Tasks
          </label>

          <div className="relative min-w-0">

            <Search
              size={19}
              className="
                pointer-events-none absolute
                left-3.5 top-1/2
                -translate-y-1/2
                text-muted
              "
              aria-hidden="true"
            />

            <input
              id={searchId}
              type="search"
              value={searchValue}
              onChange={handleSearchChange}
              disabled={disabled}
              placeholder="Search by prompt, task ID or filename..."
              autoComplete="off"
              aria-describedby={searchHelpId}
              className="
                input-field w-full min-w-0
                !pl-11 !pr-20
                [&::-webkit-search-cancel-button]:appearance-none
                disabled:cursor-not-allowed
                disabled:opacity-60
              "
            />


            {/* Search activity and clear button */}

            <div
              className="
                absolute right-3 top-1/2
                flex -translate-y-1/2
                items-center gap-2
              "
            >

              {isSearching && (

                <Loader2
                  size={17}
                  className="
                    text-primary-500
                    motion-safe:animate-spin
                  "
                  aria-hidden="true"
                />

              )}

              {searchValue.length > 0 && (

                <button
                  type="button"
                  onClick={handleClearSearch}
                  disabled={
                    disabled ||
                    typeof onSearchChange !== "function"
                  }
                  aria-label="Clear task search"
                  title="Clear search"
                  className="
                    rounded-lg p-1.5
                    text-muted
                    transition-colors
                    hover:bg-surface-hover
                    hover:text-foreground
                    focus-visible:outline
                    focus-visible:outline-2
                    focus-visible:outline-primary-500
                    disabled:opacity-50
                  "
                >
                  <X size={17} />
                </button>

              )}

            </div>

          </div>

          <p
            id={searchHelpId}
            className="text-xs leading-relaxed text-muted"
          >
            Search results update automatically
            after you stop typing.
          </p>

        </div>


        {/* ============================= */}
        {/* FILTER AND SORT CONTROLS      */}
        {/* ============================= */}

        <div
          className="
            grid min-w-0 grid-cols-1 gap-4
            sm:grid-cols-2
            lg:grid-cols-3
          "
        >

          <FilterSelect
            id={statusId}
            label="Execution Status"
            value={status}
            options={HISTORY_STATUS_OPTIONS}
            onChange={onStatusChange}
            icon={ListFilter}
            disabled={
              disabled ||
              typeof onStatusChange !== "function"
            }
          />

          <FilterSelect
            id={sortId}
            label="Sort By"
            value={sort}
            options={HISTORY_SORT_OPTIONS}
            onChange={onSortChange}
            icon={ArrowUpDown}
            disabled={
              disabled ||
              typeof onSortChange !== "function"
            }
          />

          <FilterSelect
            id={pageSizeId}
            label="Tasks Per Page"
            value={String(pageSize)}
            options={pageSizeOptions}
            onChange={handlePageSizeChange}
            icon={Layers}
            disabled={
              disabled ||
              typeof onPageSizeChange !== "function"
            }
          />

        </div>


        {/* ============================= */}
        {/* ACTIVE FILTERS               */}
        {/* ============================= */}

        {hasActiveFilters && (

          <div
            className="
              flex min-w-0 flex-wrap
              items-center gap-2
              rounded-xl border border-border
              bg-background/50 p-3
            "
          >

            <span className="text-xs font-medium text-muted">
              Active controls:
            </span>

            {hasSearch && (

              <FilterChip
                label={`Search: ${searchValue.trim()}`}
                onRemove={
                  typeof onSearchChange === "function"
                    ? () => onSearchChange("")
                    : undefined
                }
                disabled={disabled}
              />

            )}

            {hasStatusFilter && (

              <FilterChip
                label={getHistoryStatusLabel(status)}
                onRemove={
                  typeof onStatusChange === "function"
                    ? () => onStatusChange("all")
                    : undefined
                }
                disabled={disabled}
              />

            )}

            {hasCustomSort && (

              <FilterChip
                label={selectedSortLabel}
                onRemove={
                  typeof onSortChange === "function"
                    ? () => onSortChange("newest")
                    : undefined
                }
                disabled={disabled}
              />

            )}

          </div>

        )}


        {/* ============================= */}
        {/* FILTER ACTIONS                */}
        {/* ============================= */}

        <div
          className="
            flex min-w-0 flex-col gap-3
            border-t border-border pt-4
            sm:flex-row sm:flex-wrap
            sm:items-center
            sm:justify-between
          "
        >

          <div
            role="status"
            aria-live="polite"
            className="
              flex min-w-0 items-center
              gap-2 text-xs text-muted
            "
          >

            {isBusy ? (

              <Loader2
                size={16}
                className="
                  shrink-0 text-primary-500
                  motion-safe:animate-spin
                "
                aria-hidden="true"
              />

            ) : (

              <Info
                size={16}
                className="shrink-0"
                aria-hidden="true"
              />

            )}

            <span className="min-w-0 break-words">

              {isSearching
                ? "Waiting for search input..."
                : isLoading
                  ? "Updating task history..."
                  : hasActiveFilters
                    ? `${activeFilterCount} active search, filter or sort controls`
                    : "No search or status filters applied"}

            </span>

          </div>


          <div
            className="
              flex flex-col gap-2
              sm:flex-row sm:flex-wrap
            "
          >

            <Button
              variant="secondary"
              size="sm"
              icon={RotateCcw}
              onClick={handleClearFilters}
              disabled={
                disabled ||
                !hasActiveFilters ||
                typeof onClearFilters !== "function"
              }
            >
              Clear Filters
            </Button>

            <Button
              variant="secondary"
              size="sm"
              icon={RefreshCw}
              onClick={handleRefresh}
              disabled={
                disabled ||
                isBusy ||
                typeof onRefresh !== "function"
              }
            >
              Refresh
            </Button>

          </div>

        </div>

      </div>

    </Card>
  );
}
