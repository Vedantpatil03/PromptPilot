
import {
  FolderOpen,
  FileText,
  Image,
  FileSpreadsheet,
  HardDrive,
  Workflow,
  Files,
  Info,
  CircleAlert,
} from "lucide-react";

import Card from "../common/Card";
import ErrorMessage from "../common/ErrorMessage";

import {
  isValidGeneratedFilesStatistics,
} from "../../utils/generatedFilesUtils";

import {
  formatNumber,
} from "../../utils/formatters";

import {
  formatFileSize,
} from "../../utils/fileValidation";


// ========================================
// STATISTIC CARD
// ========================================

function FileStatisticCard({
  title,
  value,
  description,
  icon: Icon,
  iconClassName = "",
}) {

  return (
    <Card className="h-full min-w-0">

      <div className="flex items-start justify-between gap-3">

        <div className="min-w-0">

          <p className="text-sm font-medium text-muted">
            {title}
          </p>

          <p className="mt-2 text-3xl font-bold text-foreground">
            {formatNumber(value)}
          </p>

          <p className="mt-2 text-xs leading-relaxed text-muted">
            {description}
          </p>

        </div>

        <div
          className={`
            flex h-12 w-12 shrink-0
            items-center justify-center
            rounded-xl
            ${iconClassName}
          `}
        >
          <Icon size={23} aria-hidden="true" />
        </div>

      </div>

    </Card>
  );

}


// ========================================
// ADDITIONAL STATISTIC
// ========================================

function AdditionalStatistic({
  title,
  value,
  description,
  icon: Icon,
}) {

  return (
    <div className="flex min-w-0 items-start gap-3">

      <div
        className="
          flex h-10 w-10 shrink-0
          items-center justify-center
          rounded-xl bg-primary-500/10
          text-primary-500
        "
      >
        <Icon size={19} aria-hidden="true" />
      </div>

      <div className="min-w-0">

        <p className="text-xs font-medium text-muted">
          {title}
        </p>

        <p className="mt-1 break-words text-lg font-semibold text-foreground">
          {value}
        </p>

        {description && (
          <p className="mt-1 text-xs leading-relaxed text-muted">
            {description}
          </p>
        )}

      </div>

    </div>
  );

}


// ========================================
// STATISTICS LOADING SKELETON
// ========================================

function FileStatsSkeleton() {

  return (
    <div
      className="space-y-4"
      role="status"
      aria-label="Loading generated file statistics"
    >

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {Array.from({ length: 4 }, (_, index) => (

          <Card key={index}>

            <div className="animate-pulse space-y-4">

              <div className="flex items-start justify-between gap-3">

                <div className="h-4 w-24 rounded bg-surface-hover" />

                <div className="h-12 w-12 rounded-xl bg-surface-hover" />

              </div>

              <div className="h-8 w-16 rounded bg-surface-hover" />

              <div className="h-3 w-32 max-w-full rounded bg-surface-hover" />

            </div>

          </Card>

        ))}

      </div>

      <Card>

        <div className="grid animate-pulse grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

          {Array.from({ length: 4 }, (_, index) => (

            <div
              key={index}
              className="flex items-center gap-3"
            >

              <div className="h-10 w-10 shrink-0 rounded-xl bg-surface-hover" />

              <div className="flex-1 space-y-2">

                <div className="h-3 w-24 max-w-full rounded bg-surface-hover" />

                <div className="h-5 w-16 max-w-full rounded bg-surface-hover" />

              </div>

            </div>

          ))}

        </div>

      </Card>

      <span className="sr-only">
        Retrieving file statistics...
      </span>

    </div>
  );

}


// ========================================
// FILE STATISTICS COMPONENT
// ========================================

export default function FileStats({
  statistics = null,
  loading = false,
  error = null,
  onRetry,
  demoMode = true,
  className = "",
}) {

  // ======================================
  // LOADING STATE
  // ======================================

  if (loading) {

    return (
      <section className={className}>
        <FileStatsSkeleton />
      </section>
    );

  }


  // ======================================
  // ERROR STATE
  // ======================================

  if (error) {

    return (
      <section className={className}>

        <ErrorMessage
          title="Unable to load file statistics"
          message={error}
          onRetry={onRetry}
          retryLabel="Retry Statistics"
        />

      </section>
    );

  }


  // ======================================
  // VALIDATE STATISTICS
  // ======================================

  if (
    !isValidGeneratedFilesStatistics(statistics)
  ) {

    return (
      <section className={className}>

        <Card>

          <div className="flex items-start gap-3">

            <CircleAlert
              size={21}
              className="shrink-0 text-warning"
            />

            <div>

              <h3 className="font-semibold text-foreground">
                File Statistics Unavailable
              </h3>

              <p className="mt-1 text-sm text-muted">
                Valid file statistics could not be retrieved.
              </p>

            </div>

          </div>

        </Card>

      </section>
    );

  }


  // ======================================
  // STORAGE INFORMATION
  // ======================================

  const hasKnownSizes =
    statistics.knownSizeFiles > 0;

  const hasUnknownSizes =
    statistics.unknownSizeFiles > 0;

  const knownStorageSize =
    statistics.totalFiles === 0

      ? "0 Bytes"

      : hasKnownSizes

        ? formatFileSize(
            statistics.totalKnownSizeBytes
          )

        : "Unavailable";

  const storageDescription =
    statistics.totalFiles === 0

      ? "No generated file records"

      : !hasKnownSizes

        ? "Actual file sizes are unavailable"

        : hasUnknownSizes

          ? "Includes known file sizes only"

          : "Combined recorded file sizes";


  // ======================================
  // STATISTIC CARD CONFIGURATION
  // ======================================

  const statisticCards = [

    {
      title: "Total Files",
      value: statistics.totalFiles,
      description: "All generated file records",
      icon: FolderOpen,
      iconClassName:
        "bg-primary-500/10 text-primary-500",
    },

    {
      title: "Documents",
      value: statistics.documents,
      description: "PDF, TXT and Word documents",
      icon: FileText,
      iconClassName:
        "bg-blue-500/10 text-blue-500",
    },

    {
      title: "Images & Charts",
      value: statistics.images,
      description: "PNG and JPEG image files",
      icon: Image,
      iconClassName:
        "bg-purple-500/10 text-purple-500",
    },

    {
      title: "Datasets",
      value: statistics.datasets,
      description: "CSV and Excel spreadsheets",
      icon: FileSpreadsheet,
      iconClassName:
        "bg-green-500/10 text-green-500",
    },

  ];


  // ======================================
  // STATISTICS INTERFACE
  // ======================================

  return (
    <section
      className={`space-y-4 ${className}`}
      aria-label="Generated file statistics"
    >

      {/* Main statistics */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {statisticCards.map((statistic) => (

          <FileStatisticCard
            key={statistic.title}
            {...statistic}
          />

        ))}

      </div>


      {/* Additional statistics */}

      <Card>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

          <AdditionalStatistic
            title="Associated Tasks"
            value={formatNumber(
              statistics.associatedTasks
            )}
            description="Tasks with generated files"
            icon={Workflow}
          />

          <AdditionalStatistic
            title="Other Files"
            value={formatNumber(
              statistics.otherFiles
            )}
            description="Other file categories"
            icon={Files}
          />

          <AdditionalStatistic
            title="Known File Size"
            value={knownStorageSize}
            description={storageDescription}
            icon={HardDrive}
          />

          <AdditionalStatistic
            title="Unknown File Sizes"
            value={formatNumber(
              statistics.unknownSizeFiles
            )}
            description="Records without known sizes"
            icon={CircleAlert}
          />

        </div>


        {/* Statistics information */}

        <div className="mt-5 border-t border-border pt-4">

          <div className="flex items-start gap-2">

            <Info
              size={16}
              className="mt-0.5 shrink-0 text-primary-500"
            />

            <div className="space-y-1 text-xs leading-relaxed text-muted">

              <p>

                {demoMode

                  ? "Statistics represent all demonstration file records."

                  : "Statistics represent all retrieved generated file records."}

                {" "}Search, filtering and pagination do not change these overall counts.

              </p>

              {hasUnknownSizes && (

                <p>

                  Some file sizes are unavailable.
                  The recorded size total does not
                  necessarily represent actual storage usage.

                </p>

              )}

            </div>

          </div>

        </div>

      </Card>

    </section>
  );

}
