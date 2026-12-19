
import {
  FolderOpen,
  FileText,
  FileSpreadsheet,
  FileImage,
  File,
  Download,
  Info,
  CircleAlert,
} from "lucide-react";


// ========================================
// REUSABLE COMPONENTS
// ========================================

import Card from "../common/Card";

import Button from "../common/Button";


// ========================================
// UTILITIES
// ========================================

import {
  isValidTaskDetails,
  getTaskDetailsAvailability,
} from "../../utils/taskDetailsUtils";

import {
  formatFileSize,
} from "../../utils/fileValidation";


// ========================================
// FILE TYPE CONFIGURATION
// ========================================

const FILE_TYPE_CONFIG = {

  pdf: {
    label: "PDF Document",
    icon: FileText,
    color: "text-red-500",
    background: "bg-red-500/10",
  },

  csv: {
    label: "CSV Dataset",
    icon: FileSpreadsheet,
    color: "text-green-500",
    background: "bg-green-500/10",
  },

  xlsx: {
    label: "Excel Spreadsheet",
    icon: FileSpreadsheet,
    color: "text-green-500",
    background: "bg-green-500/10",
  },

  png: {
    label: "PNG Image",
    icon: FileImage,
    color: "text-purple-500",
    background: "bg-purple-500/10",
  },

  jpg: {
    label: "JPEG Image",
    icon: FileImage,
    color: "text-purple-500",
    background: "bg-purple-500/10",
  },

  jpeg: {
    label: "JPEG Image",
    icon: FileImage,
    color: "text-purple-500",
    background: "bg-purple-500/10",
  },

  txt: {
    label: "Text Document",
    icon: FileText,
    color: "text-blue-500",
    background: "bg-blue-500/10",
  },

  docx: {
    label: "Word Document",
    icon: FileText,
    color: "text-blue-500",
    background: "bg-blue-500/10",
  },

};


const DEFAULT_FILE_CONFIG = {

  label: "Generated File",

  icon: File,

  color: "text-muted",

  background: "bg-surface-hover",

};


// ========================================
// GET FILE CONFIGURATION
// ========================================

function getFileConfiguration(fileName) {

  if (
    typeof fileName !== "string" ||
    !fileName.includes(".")
  ) {

    return DEFAULT_FILE_CONFIG;

  }


  const extension = fileName
    .split(".")
    .pop()
    .toLowerCase();


  return (

    FILE_TYPE_CONFIG[extension] ||

    DEFAULT_FILE_CONFIG

  );

}


// ========================================
// GENERATED FILE METADATA CARD
// ========================================

function HistoricalFileCard({
  file,
  demoMode = true,
}) {

  const fileName =

    typeof file?.file_name === "string" &&

    file.file_name.trim()

      ? file.file_name

      : "Unknown filename";


  const config =
    getFileConfiguration(fileName);


  const Icon = config.icon;


  const fileSize =
    file?.file_size_bytes;


  const hasKnownSize =

    typeof fileSize === "number" &&

    Number.isFinite(fileSize) &&

    fileSize >= 0 &&

    !(demoMode && fileSize === 0);


  return (

    <div
      className="
        flex min-w-0 flex-col gap-4
        rounded-xl
        border border-border
        bg-background p-4
      "
    >

      {/* FILE INFORMATION */}

      <div className="flex items-start gap-3">

        <div
          className={`
            flex h-12 w-12 shrink-0
            items-center justify-center
            rounded-xl
            ${config.background}
            ${config.color}
          `}
        >

          <Icon size={24} />

        </div>


        <div className="min-w-0 flex-1 space-y-1">

          <h3
            className="
              break-all
              text-sm font-semibold
              text-foreground
            "
            title={fileName}
          >

            {fileName}

          </h3>


          <p className="text-xs text-muted">

            {config.label}

          </p>


          <p className="text-xs text-muted">

            {hasKnownSize

              ? formatFileSize(fileSize)

              : "Size unavailable"}

          </p>

        </div>

      </div>


      {/* FILE AVAILABILITY */}

      <div className="mt-auto space-y-2">

        <Button
          variant="secondary"
          size="sm"
          icon={Download}
          fullWidth
          disabled
        >

          Download Unavailable

        </Button>


        <p className="text-center text-xs text-muted">

          {demoMode

            ? "Demonstration metadata only"

            : "Download requires a complete task record"}

        </p>

      </div>

    </div>

  );

}


// ========================================
// GENERATED FILES COMPONENT
// ========================================

export default function TaskDetailsFiles({
  task = null,
  demoMode = true,
  className = "",
}) {

  // ======================================
  // VALIDATE TASK
  // ======================================

  if (!isValidTaskDetails(task)) {

    return (

      <Card className={className}>

        <div
          role="status"
          className="flex items-start gap-3"
        >

          <CircleAlert
            size={22}
            className="shrink-0 text-amber-500"
          />

          <div className="space-y-1">

            <h2 className="font-semibold">

              Generated File Information Unavailable

            </h2>

            <p className="text-sm text-muted">

              Valid file metadata could not be
              retrieved for this task.

            </p>

          </div>

        </div>

      </Card>

    );

  }


  // ======================================
  // AVOID DUPLICATE FILE SECTIONS
  // ======================================

  const availability =
    getTaskDetailsAvailability(task);


  // Complete execution records already
  // display files through ResultViewer.

  if (availability.hasFullDetails) {

    return null;

  }


  // ======================================
  // GENERATED FILE METADATA
  // ======================================

  const files = task.generated_files;


  const isDemoRecord =

    demoMode ||

    task.task_id.startsWith("demo-history-");


  return (

    <Card className={className}>

      <section className="min-w-0 space-y-5">

        {/* SECTION HEADING */}

        <div
          className="
            flex flex-wrap
            items-center
            justify-between gap-3
          "
        >

          <div className="flex items-center gap-3">

            <div
              className="
                flex h-11 w-11 shrink-0
                items-center justify-center
                rounded-xl
                bg-primary-500/10
                text-primary-500
              "
            >

              <FolderOpen size={22} />

            </div>


            <div className="min-w-0">

              <h2 className="text-lg font-semibold">

                Generated Files

              </h2>

              <p className="text-xs text-muted">

                Historical generated file metadata

              </p>

            </div>

          </div>


          <span
            className="
              rounded-full
              bg-surface-hover
              px-3 py-1
              text-xs font-medium
              text-muted
            "
          >

            {files.length}
            {" "}
            {files.length === 1
              ? "record"
              : "records"}

          </span>

        </div>


        {/* EMPTY GENERATED FILE STATE */}

        {files.length === 0 ? (

          <div
            className="
              flex flex-col items-center
              gap-3 rounded-xl
              border border-dashed border-border
              bg-background
              px-4 py-8
              text-center
            "
          >

            <FolderOpen
              size={36}
              className="text-muted"
            />

            <h3 className="font-medium">

              No Generated Files Recorded

            </h3>

            <p className="max-w-md text-sm text-muted">

              No generated file metadata is
              associated with this historical
              task record.

            </p>

          </div>

        ) : (

          <>

            {/* GENERATED FILE CARDS */}

            <div
              className="
                grid grid-cols-1
                gap-3
                sm:grid-cols-2
                xl:grid-cols-3
              "
            >

              {files.map((file, index) => (

                <HistoricalFileCard
                  key={`${file?.file_name}-${index}`}
                  file={file}
                  demoMode={isDemoRecord}
                />

              ))}

            </div>


            {/* FILE AVAILABILITY NOTICE */}

            <div
              className="
                flex items-start gap-3
                rounded-xl
                border border-amber-500/20
                bg-amber-500/10
                p-4
              "
            >

              <Info
                size={18}
                className="
                  mt-0.5 shrink-0
                  text-amber-500
                "
              />

              <p className="text-xs leading-relaxed text-muted">

                {isDemoRecord

                  ? "These demonstration records contain file metadata only. Actual file contents and downloads are unavailable."

                  : "This summary-only record does not provide complete file access. Retrieve the complete execution record to access supported downloads."}

              </p>

            </div>

          </>

        )}

      </section>

    </Card>

  );

}
