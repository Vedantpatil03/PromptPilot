
import { useMemo } from "react";

import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Loader2,
} from "lucide-react";

import Card from "./Card";


// ========================================
// PAGINATION CONFIGURATION
// ========================================

const MAX_VISIBLE_PAGES = 7;


// ========================================
// GENERATE PAGE NUMBERS
// ========================================

function getVisiblePages(
  currentPage,
  totalPages
) {

  if (totalPages <= 0) {
    return [];
  }


  // Display every page when the total
  // number of pages is small.

  if (totalPages <= MAX_VISIBLE_PAGES) {

    return Array.from(
      { length: totalPages },
      (_, index) => index + 1
    );

  }


  // Current page is near the beginning.

  if (currentPage <= 4) {

    return [
      1,
      2,
      3,
      4,
      5,
      "end-ellipsis",
      totalPages,
    ];

  }


  // Current page is near the end.

  if (currentPage >= totalPages - 3) {

    return [
      1,
      "start-ellipsis",
      totalPages - 4,
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];

  }


  // Current page is in the middle.

  return [
    1,
    "start-ellipsis",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "end-ellipsis",
    totalPages,
  ];

}


// ========================================
// FORMAT RECORD COUNTS
// ========================================

function formatCount(value) {

  if (
    !Number.isInteger(value) ||
    value < 0
  ) {
    return "—";
  }

  return value.toLocaleString("en-IN");

}


// ========================================
// VALIDATE PAGINATION INFORMATION
// ========================================

function isValidPagination(pagination) {

  if (
    !pagination ||
    typeof pagination !== "object"
  ) {
    return false;
  }


  const {
    page,
    pageSize,
    totalTasks,
    totalPages,
    startIndex,
    endIndex,
    hasNextPage,
    hasPreviousPage,
  } = pagination;


  // Validate numeric values.

  const validNumbers =
    Number.isInteger(page) &&
    page >= 1 &&

    Number.isInteger(pageSize) &&
    pageSize >= 1 &&

    Number.isInteger(totalTasks) &&
    totalTasks >= 0 &&

    Number.isInteger(totalPages) &&
    totalPages >= 0 &&

    Number.isInteger(startIndex) &&
    startIndex >= 0 &&

    Number.isInteger(endIndex) &&
    endIndex >= 0;


  if (!validNumbers) {
    return false;
  }


  // Validate navigation flags.

  if (
    typeof hasNextPage !== "boolean" ||
    typeof hasPreviousPage !== "boolean"
  ) {
    return false;
  }


  // Validate total page calculation.

  const expectedTotalPages =
    Math.ceil(totalTasks / pageSize);

  if (totalPages !== expectedTotalPages) {
    return false;
  }


  // Handle an empty dataset.

  if (totalTasks === 0) {

    return (
      page === 1 &&
      totalPages === 0 &&
      startIndex === 0 &&
      endIndex === 0 &&
      !hasNextPage &&
      !hasPreviousPage
    );

  }


  // Validate current page boundaries.

  if (
    page > totalPages ||
    startIndex < 1 ||
    endIndex < startIndex ||
    endIndex > totalTasks
  ) {
    return false;
  }


  // Validate the displayed record range.

  const expectedStartIndex =
    (page - 1) * pageSize + 1;

  const expectedEndIndex =
    Math.min(
      page * pageSize,
      totalTasks
    );

  if (
    startIndex !== expectedStartIndex ||
    endIndex !== expectedEndIndex
  ) {
    return false;
  }


  // Validate navigation availability.

  if (
    hasPreviousPage !== (page > 1) ||
    hasNextPage !== (page < totalPages)
  ) {
    return false;
  }


  return true;

}


// ========================================
// REUSABLE PAGINATION BUTTON
// ========================================

function PaginationButton({
  children,

  icon: Icon,

  label,

  active = false,

  disabled = false,

  onClick,

  className = "",
}) {

  return (
    <button
      type="button"
      aria-label={label}
      aria-current={
        active ? "page" : undefined
      }
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={`
        inline-flex h-10 min-w-10
        shrink-0 items-center
        justify-center gap-1.5
        rounded-lg border px-2.5
        text-sm font-medium
        tabular-nums
        transition-colors

        focus-visible:outline
        focus-visible:outline-2
        focus-visible:outline-offset-2
        focus-visible:outline-primary-500

        ${
          active
            ? `
              border-primary-600
              bg-primary-600
              text-white
            `
            : `
              border-border
              bg-surface
              text-muted
              hover:bg-surface-hover
              hover:text-foreground
            `
        }

        disabled:cursor-not-allowed
        disabled:opacity-50

        ${className}
      `}
    >

      {Icon && (

        <Icon
          size={17}
          aria-hidden="true"
        />

      )}

      {children}

    </button>
  );

}


// ========================================
// PAGINATION ELLIPSIS
// ========================================

function PaginationEllipsis() {

  return (
    <span
      aria-hidden="true"
      className="
        inline-flex h-10 min-w-7
        shrink-0 items-center
        justify-center
        text-sm text-muted
      "
    >
      ...
    </span>
  );

}


// ========================================
// MAIN PAGINATION COMPONENT
// ========================================

export default function Pagination({
  pagination = null,

  onPageChange,

  loading = false,

  disabled = false,

  itemLabel = "tasks",

  showWhenSinglePage = true,

  className = "",
}) {

  // ======================================
  // VALIDATE PAGINATION DATA
  // ======================================

  const validPagination =
    isValidPagination(pagination);


  // ======================================
  // PREPARE PAGINATION VALUES
  // ======================================

  const currentPage =
    validPagination
      ? pagination.page
      : 1;

  const totalPages =
    validPagination
      ? pagination.totalPages
      : 0;

  const totalTasks =
    validPagination
      ? pagination.totalTasks
      : 0;

  const startIndex =
    validPagination
      ? pagination.startIndex
      : 0;

  const endIndex =
    validPagination
      ? pagination.endIndex
      : 0;


  // ======================================
  // GENERATE VISIBLE PAGE NUMBERS
  // ======================================

  const visiblePages = useMemo(
    () =>
      getVisiblePages(
        currentPage,
        totalPages
      ),
    [
      currentPage,
      totalPages,
    ]
  );


  // ======================================
  // PREPARE NAVIGATION STATE
  // ======================================

  const isDisabled =
    disabled ||
    loading ||
    !validPagination ||
    typeof onPageChange !== "function";

  const canGoPrevious =
    !isDisabled &&
    currentPage > 1 &&
    pagination?.hasPreviousPage;

  const canGoNext =
    !isDisabled &&
    currentPage < totalPages &&
    pagination?.hasNextPage;


  // ======================================
  // HANDLE PAGE NAVIGATION
  // ======================================

  function handlePageChange(nextPage) {

    if (
      isDisabled ||
      !Number.isInteger(nextPage) ||
      nextPage < 1 ||
      nextPage > totalPages ||
      nextPage === currentPage
    ) {
      return;
    }

    onPageChange(nextPage);

  }


  // ======================================
  // LOADING STATE
  // ======================================

  if (loading) {

    return (
      <Card
        className={`min-w-0 ${className}`}
      >

        <div
          role="status"
          aria-live="polite"
          className="
            flex items-center
            justify-center gap-2
            py-2 text-sm text-muted
          "
        >

          <Loader2
            size={18}
            className="
              shrink-0 text-primary-500
              motion-safe:animate-spin
            "
            aria-hidden="true"
          />

          Updating page information...

        </div>

      </Card>
    );

  }


  // ======================================
  // HIDE UNAVAILABLE PAGINATION
  // ======================================

  if (
    !validPagination ||
    totalTasks === 0 ||
    totalPages === 0
  ) {
    return null;
  }


  // Optionally hide pagination when
  // every record fits on one page.

  if (
    totalPages === 1 &&
    !showWhenSinglePage
  ) {
    return null;
  }


  // ======================================
  // RENDER PAGINATION
  // ======================================

  return (
    <Card
      className={`min-w-0 ${className}`}
    >

      <div
        className="
          flex min-w-0 flex-col gap-4
          2xl:flex-row
          2xl:items-center
          2xl:justify-between
        "
      >

        {/* ============================= */}
        {/* RECORD RANGE INFORMATION      */}
        {/* ============================= */}

        <div
          aria-live="polite"
          className="min-w-0 space-y-1"
        >

          <p
            className="
              break-words text-sm
              leading-relaxed text-muted
            "
          >

            Showing{" "}

            <span
              className="
                font-semibold
                tabular-nums text-foreground
              "
            >
              {formatCount(startIndex)}
              {"–"}
              {formatCount(endIndex)}
            </span>

            {" "}of{" "}

            <span
              className="
                font-semibold
                tabular-nums text-foreground
              "
            >
              {formatCount(totalTasks)}
            </span>

            {" "}{itemLabel}

          </p>

          <p className="text-xs text-muted">

            Page {formatCount(currentPage)}
            {" "}of{" "}
            {formatCount(totalPages)}

          </p>

        </div>


        {/* ============================= */}
        {/* PAGE NAVIGATION               */}
        {/* ============================= */}

        {totalPages > 1 && (

          <nav
            aria-label="Pagination"
            className="min-w-0"
          >

            {/* ========================= */}
            {/* DESKTOP PAGINATION        */}
            {/* ========================= */}

            <div
              className="
                hidden flex-wrap
                items-center gap-1.5
                md:flex
              "
            >

              {/* First page */}

              <PaginationButton
                icon={ChevronsLeft}
                label="First page"
                disabled={!canGoPrevious}
                onClick={() =>
                  handlePageChange(1)
                }
              />


              {/* Previous page */}

              <PaginationButton
                icon={ChevronLeft}
                label="Previous page"
                disabled={!canGoPrevious}
                onClick={() =>
                  handlePageChange(
                    currentPage - 1
                  )
                }
              />


              {/* Numbered pages */}

              {visiblePages.map((item) => {

                if (typeof item === "string") {

                  return (
                    <PaginationEllipsis
                      key={item}
                    />
                  );

                }


                const isActive =
                  item === currentPage;

                return (
                  <PaginationButton
                    key={item}
                    label={
                      isActive
                        ? `Page ${item}, current page`
                        : `Go to page ${item}`
                    }
                    active={isActive}
                    disabled={isDisabled}
                    onClick={() =>
                      handlePageChange(item)
                    }
                  >
                    {item}
                  </PaginationButton>
                );

              })}


              {/* Next page */}

              <PaginationButton
                icon={ChevronRight}
                label="Next page"
                disabled={!canGoNext}
                onClick={() =>
                  handlePageChange(
                    currentPage + 1
                  )
                }
              />


              {/* Last page */}

              <PaginationButton
                icon={ChevronsRight}
                label="Last page"
                disabled={!canGoNext}
                onClick={() =>
                  handlePageChange(
                    totalPages
                  )
                }
              />

            </div>


            {/* ========================= */}
            {/* MOBILE PAGINATION         */}
            {/* ========================= */}

            <div className="space-y-3 md:hidden">

              <div
                className="
                  grid grid-cols-2 gap-2
                "
              >

                <PaginationButton
                  icon={ChevronLeft}
                  label="Previous page"
                  disabled={!canGoPrevious}
                  onClick={() =>
                    handlePageChange(
                      currentPage - 1
                    )
                  }
                  className="w-full"
                >
                  Previous
                </PaginationButton>

                <PaginationButton
                  label="Next page"
                  disabled={!canGoNext}
                  onClick={() =>
                    handlePageChange(
                      currentPage + 1
                    )
                  }
                  className="w-full"
                >
                  Next

                  <ChevronRight
                    size={17}
                    aria-hidden="true"
                  />

                </PaginationButton>

              </div>


              <div
                className="
                  flex min-w-0
                  items-center
                  justify-between gap-2
                "
              >

                <PaginationButton
                  icon={ChevronsLeft}
                  label="First page"
                  disabled={!canGoPrevious}
                  onClick={() =>
                    handlePageChange(1)
                  }
                />


                <span
                  aria-current="page"
                  className="
                    min-w-0 break-words
                    text-center text-xs
                    font-medium text-muted
                  "
                >

                  Page{" "}

                  <span className="text-foreground">
                    {formatCount(currentPage)}
                  </span>

                  {" "}of{" "}
                  {formatCount(totalPages)}

                </span>


                <PaginationButton
                  icon={ChevronsRight}
                  label="Last page"
                  disabled={!canGoNext}
                  onClick={() =>
                    handlePageChange(
                      totalPages
                    )
                  }
                />

              </div>

            </div>

          </nav>

        )}

      </div>

    </Card>
  );

}
