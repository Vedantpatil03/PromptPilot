
import {
  File,
  FileText,
  FileImage,
  FileSpreadsheet,
  Workflow,
  CalendarDays,
  HardDrive,
  ArrowUpRight,
  Info,
  Eye,
  CircleAlert,
} from "lucide-react";

import Card from "../common/Card";
import Button from "../common/Button";
import StatusBadge from "../common/StatusBadge";

import DownloadButton from "../results/DownloadButton";

import {
  isValidGeneratedFileRecord,
} from "../../utils/generatedFilesUtils";

import {
  getGeneratedFileType,
  getGeneratedFileSize,
} from "../../utils/generatedFileUtils";

import {
  getTaskPromptPreview,
} from "../../utils/historyUtils";

import {
  formatDateTime,
} from "../../utils/formatters";


// ========================================
// FILE TYPE CONFIGURATION
// ========================================

const FILE_TYPE_CONFIG = {

  pdf: {
    icon: FileText,
    label: "PDF",
    className: "bg-red-500/10 text-red-500",
  },

  png: {
    icon: FileImage,
    label: "PNG",
    className: "bg-purple-500/10 text-purple-500",
  },

  jpeg: {
    icon: FileImage,
    label: "JPEG",
    className: "bg-purple-500/10 text-purple-500",
  },

  txt: {
    icon: FileText,
    label: "TXT",
    className: "bg-blue-500/10 text-blue-500",
  },

  csv: {
    icon: FileSpreadsheet,
    label: "CSV",
    className: "bg-green-500/10 text-green-500",
  },

  xlsx: {
    icon: FileSpreadsheet,
    label: "XLSX",
    className: "bg-emerald-500/10 text-emerald-500",
  },

  docx: {
    icon: FileText,
    label: "DOCX",
    className: "bg-indigo-500/10 text-indigo-500",
  },

  other: {
    icon: File,
    label: "FILE",
    className: "bg-surface-hover text-muted",
  },

};


// ========================================
// FILE METADATA ITEM
// ========================================

function FileMetadataItem({
  label,
  value,
  icon: Icon,
}) {

  return (
    <div className="flex min-w-0 items-start gap-2">

      <Icon
        size={16}
        aria-hidden="true"
        className="mt-0.5 shrink-0 text-muted"
      />

      <div className="min-w-0">

        <p className="text-xs text-muted">
          {label}
        </p>

        <p className="mt-1 break-words text-sm font-medium text-foreground [overflow-wrap:anywhere]">
          {value}
        </p>

      </div>

    </div>
  );

}


// ========================================
// FILE CARD COMPONENT
// ========================================

export default function FileCard({

  file = null,

  onViewDetails,

  onViewTask,

  demoMode = true,

  disabled = false,

  className = "",

}) {

  // ======================================
  // VALIDATE FILE RECORD
  // ======================================

  if (!isValidGeneratedFileRecord(file)) {

    return (
      <Card className={`h-full min-w-0 ${className}`}>

        <div className="flex items-start gap-3">

          <CircleAlert
            size={21}
            className="shrink-0 text-warning"
          />

          <div>

            <h3 className="font-semibold text-foreground">
              File Information Unavailable
            </h3>

            <p className="mt-1 text-sm text-muted">
              This generated file record is invalid.
            </p>

          </div>

        </div>

      </Card>
    );

  }


  // ======================================
  // RESOLVE FILE INFORMATION
  // ======================================

  const fileConfig =
    FILE_TYPE_CONFIG[file.normalized_type] ||
    FILE_TYPE_CONFIG.other;

  const FileIcon = fileConfig.icon;

  const fileType =
    getGeneratedFileType(file);

  const fileSize =
    getGeneratedFileSize(file);

  const taskPromptPreview =
    getTaskPromptPreview(
      file.task_prompt,
      150
    );

  const isDemoRecord =
    demoMode || file.is_demo;

  const canViewDetails =
    !disabled &&
    typeof onViewDetails === "function";

  const canViewTask =
    !disabled &&
    typeof onViewTask === "function";


  // ======================================
  // FILE CARD INTERFACE
  // ======================================

  return (
    <Card
      className={`
        flex h-full min-w-0 flex-col
        ${className}
      `}
    >

      {/* File header */}

      <div className="flex min-w-0 items-start gap-3">

        <div
          className={`
            flex h-12 w-12 shrink-0
            items-center justify-center
            rounded-xl
            ${fileConfig.className}
          `}
        >

          <FileIcon
            size={25}
            aria-hidden="true"
          />

        </div>

        <div className="min-w-0 flex-1">

          <h3
            className="
              break-words text-base
              font-semibold text-foreground
              [overflow-wrap:anywhere]
            "
            title={file.file_name}
          >
            {file.file_name}
          </h3>

          <div className="mt-2 flex flex-wrap items-center gap-2">

            <span
              className={`
                rounded-md px-2 py-1
                text-xs font-semibold
                ${fileConfig.className}
              `}
            >
              {fileConfig.label}
            </span>

            <span className="text-xs text-muted">
              {fileType}
            </span>

          </div>

        </div>

      </div>


      {/* File metadata */}

      <div className="mt-5 grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-2">

        <FileMetadataItem
          label="File Size"
          value={fileSize}
          icon={HardDrive}
        />

        <FileMetadataItem
          label="Task Completed At"
          value={formatDateTime(
            file.task_completed_at
          )}
          icon={CalendarDays}
        />

      </div>


      {/* Associated task information */}

      <div
        className="
          mt-5 min-w-0 space-y-3
          rounded-xl border border-border
          bg-background/50 p-3
        "
      >

        <div className="flex flex-wrap items-center justify-between gap-2">

          <div className="flex items-center gap-2">

            <Workflow
              size={17}
              aria-hidden="true"
              className="shrink-0 text-primary-500"
            />

            <h4 className="text-sm font-semibold text-foreground">
              Associated Task
            </h4>

          </div>

          <StatusBadge
            status={file.task_status}
          />

        </div>

        <div>

          <p className="text-xs text-muted">
            Task ID
          </p>

          <p
            className="
              mt-1 break-all font-mono
              text-xs text-foreground
            "
            title={file.task_id}
          >
            {file.task_id}
          </p>

        </div>

        <div>

          <p className="text-xs text-muted">
            Original Task Instructions
          </p>

          <p
            className="
              mt-1 break-words text-sm
              leading-relaxed text-muted
              [overflow-wrap:anywhere]
            "
          >
            {taskPromptPreview}
          </p>

        </div>

      </div>


      {/* Demonstration information */}

      {isDemoRecord && (

        <div className="mt-4 flex items-start gap-2">

          <Info
            size={15}
            aria-hidden="true"
            className="mt-0.5 shrink-0 text-primary-500"
          />

          <p className="text-xs leading-relaxed text-muted">

            Demonstration file record.
            Actual file content and downloads
            are unavailable.

          </p>

        </div>

      )}


      {/* File actions */}

      <div className="mt-auto pt-5">

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">

          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={Eye}
            disabled={!canViewDetails}
            onClick={() =>
              onViewDetails?.(file)
            }
            className="w-full"
          >
            File Details
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={ArrowUpRight}
            disabled={!canViewTask}
            onClick={() =>
              onViewTask?.(file.task_id)
            }
            className="w-full"
          >
            View Task
          </Button>

        </div>

        <DownloadButton
          file={file}
          demoMode={isDemoRecord}
          disabled={disabled}
          size="sm"
          className="mt-2 w-full"
        />

      </div>

    </Card>
  );

}
