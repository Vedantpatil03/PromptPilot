import {
  useState,
  useEffect,
  useRef,
} from "react";

import {
  File,
  FileText,
  FileImage,
  FileSpreadsheet,
  HardDrive,
  CalendarDays,
  Workflow,
  Fingerprint,
  Copy,
  Check,
  ArrowUpRight,
  Info,
  CircleAlert,
  FileSearch,
  ShieldCheck,
} from "lucide-react";

import toast from "react-hot-toast";

import Modal from "../common/Modal";
import Button from "../common/Button";
import StatusBadge from "../common/StatusBadge";

import DownloadButton from "../results/DownloadButton";
import AuthenticatedImagePreview from "../results/AuthenticatedImagePreview";
import { canPreviewImage } from "../../services/imagePreview";

import {
  isValidGeneratedFileRecord,
} from "../../utils/generatedFilesUtils";

import {
  getGeneratedFileType,
  getGeneratedFileSize,
  resolveGeneratedFileUrl,
} from "../../utils/generatedFileUtils";

import {
  formatDateTime,
} from "../../utils/formatters";


// ========================================
// FILE TYPE CONFIGURATION
// ========================================

const FILE_TYPE_CONFIG = {

  pdf: {
    icon: FileText,
    className: "bg-red-500/10 text-red-500",
  },

  png: {
    icon: FileImage,
    className: "bg-purple-500/10 text-purple-500",
  },

  jpeg: {
    icon: FileImage,
    className: "bg-purple-500/10 text-purple-500",
  },

  txt: {
    icon: FileText,
    className: "bg-blue-500/10 text-blue-500",
  },

  csv: {
    icon: FileSpreadsheet,
    className: "bg-green-500/10 text-green-500",
  },

  xlsx: {
    icon: FileSpreadsheet,
    className: "bg-emerald-500/10 text-emerald-500",
  },

  docx: {
    icon: FileText,
    className: "bg-indigo-500/10 text-indigo-500",
  },

  other: {
    icon: File,
    className: "bg-surface-hover text-muted",
  },

};


// ========================================
// FILE DETAIL FIELD
// ========================================

function DetailField({
  label,
  value,
  icon: Icon,
}) {

  return (
    <div
      className="
        flex min-w-0 items-start gap-3
        rounded-xl border border-border
        bg-background/50 p-3
      "
    >

      {Icon && (

        <Icon
          size={19}
          aria-hidden="true"
          className="mt-0.5 shrink-0 text-primary-500"
        />

      )}

      <div className="min-w-0 flex-1">

        <p className="text-xs text-muted">
          {label}
        </p>

        <div
          className="
            mt-1 break-words text-sm
            font-medium text-foreground
            [overflow-wrap:anywhere]
          "
        >
          {value}
        </div>

      </div>

    </div>
  );

}


// ========================================
// REUSABLE COPY BUTTON
// ========================================

function CopyValueButton({
  value,
  label = "Copy",
  successMessage = "Copied to clipboard.",
  disabled = false,
  className = "",
}) {

  const [copied, setCopied] =
    useState(false);

  const mountedRef = useRef(false);

  const timeoutRef = useRef(null);

  const requestVersionRef = useRef(0);

  const copyingRef = useRef(false);


  // ======================================
  // COPY STATE CLEANUP
  // ======================================

  useEffect(() => {

    mountedRef.current = true;

    setCopied(false);

    copyingRef.current = false;

    return () => {

      mountedRef.current = false;

      requestVersionRef.current += 1;

      copyingRef.current = false;

      clearTimeout(timeoutRef.current);

    };

  }, [value, disabled]);


  // ======================================
  // COPY VALUE TO CLIPBOARD
  // ======================================

  async function handleCopy() {

    if (
      disabled ||
      typeof value !== "string" ||
      !value.trim() ||
      copyingRef.current
    ) {
      return;
    }

    const requestVersion =
      ++requestVersionRef.current;

    copyingRef.current = true;

    clearTimeout(timeoutRef.current);

    try {

      if (!navigator.clipboard?.writeText) {

        throw new Error(
          "Clipboard access is unavailable."
        );

      }

      await navigator.clipboard.writeText(
        value
      );

      if (
        !mountedRef.current ||
        requestVersionRef.current !==
          requestVersion
      ) {
        return;
      }

      setCopied(true);

      toast.success(successMessage);

      timeoutRef.current = setTimeout(() => {

        if (
          mountedRef.current &&
          requestVersionRef.current ===
            requestVersion
        ) {
          setCopied(false);
        }

      }, 2000);

    } catch {

      if (
        mountedRef.current &&
        requestVersionRef.current ===
          requestVersion
      ) {

        toast.error(
          "Unable to copy. Please select and copy the text manually."
        );

      }

    } finally {

      if (
        requestVersionRef.current ===
        requestVersion
      ) {

        copyingRef.current = false;

      }

    }

  }


  // ======================================
  // COPY BUTTON INTERFACE
  // ======================================

  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      icon={copied ? Check : Copy}
      disabled={
        disabled ||
        typeof value !== "string" ||
        !value.trim()
      }
      onClick={handleCopy}
      className={className}
    >

      {copied ? "Copied" : label}

    </Button>
  );

}


// ========================================
// FILE PREVIEW AVAILABILITY
// ========================================

function FilePreviewAvailability({
  file,
  demoMode,
}) {

  const downloadUrl =
    resolveGeneratedFileUrl(
      file?.download_url
    );

  const hasDownloadUrl =
    Boolean(downloadUrl);

  return (
    <div
      className="
        rounded-xl border border-dashed
        border-border bg-background/50
        px-4 py-6 text-center
      "
    >

      <div
        className="
          mx-auto flex h-14 w-14
          items-center justify-center
          rounded-2xl bg-surface-hover
          text-muted
        "
      >

        <FileSearch
          size={28}
          aria-hidden="true"
        />

      </div>

      <h3 className="mt-4 font-semibold text-foreground">

        {demoMode

          ? "File Preview Unavailable"

          : "File Content Access"}

      </h3>

      <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-muted">

        {demoMode

          ? "This demonstration record contains file metadata only. Actual file content and downloads are unavailable."

          : hasDownloadUrl

            ? "Inline previews are not supported in this dialog. Use the Download button to retrieve the file and open it in a compatible application."

            : "A valid file download URL is unavailable for this record."}

      </p>

    </div>
  );

}


// ========================================
// FILE DETAILS MODAL COMPONENT
// ========================================

export default function FileDetailsModal({

  open = false,

  file = null,

  onClose,

  onViewTask,

  demoMode = true,

  disabled = false,

}) {

  // ======================================
  // VALIDATE SELECTED FILE
  // ======================================

  const hasValidFile =
    isValidGeneratedFileRecord(file);


  // ======================================
  // INVALID FILE STATE
  // ======================================

  if (!hasValidFile) {

    return (
      <Modal
        open={open}
        onClose={onClose}
        title="Generated File Details"
        size="lg"
        footer={

          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
          >
            Close
          </Button>

        }
      >

        <div className="flex items-start gap-3 py-4">

          <CircleAlert
            size={24}
            className="shrink-0 text-warning"
          />

          <div>

            <h3 className="font-semibold text-foreground">
              File Information Unavailable
            </h3>

            <p className="mt-2 text-sm text-muted">
              The selected generated file record
              is missing or invalid.
            </p>

          </div>

        </div>

      </Modal>
    );

  }


  // ======================================
  // RESOLVE FILE INFORMATION
  // ======================================

  const fileConfig =
    FILE_TYPE_CONFIG[file.normalized_type] ||
    FILE_TYPE_CONFIG.other;

  const FileIcon =
    fileConfig.icon;

  const fileType =
    getGeneratedFileType(file);

  const fileSize =
    getGeneratedFileSize(file);

  const isDemoRecord =
    demoMode ||
    file.is_demo ||
    file.task_id.startsWith("demo-history-");

  const downloadUrl =
    resolveGeneratedFileUrl(
      file.download_url
    );

  const canDownload =
    !isDemoRecord &&
    Boolean(downloadUrl);

  const canViewTask =
    !disabled &&
    typeof onViewTask === "function";


  // ======================================
  // VIEW ASSOCIATED TASK
  // ======================================

  function handleViewTask() {

    if (!canViewTask) {
      return;
    }

    onClose?.();

    onViewTask(file.task_id);

  }


  // ======================================
  // MODAL FOOTER
  // ======================================

  const modalFooter = (

    <div
      className="
        flex w-full flex-col gap-3
        sm:flex-row sm:flex-wrap
        sm:items-center sm:justify-end
      "
    >

      <Button
        type="button"
        variant="secondary"
        onClick={onClose}
        className="w-full sm:w-auto"
      >
        Close
      </Button>

      <Button
        type="button"
        variant="secondary"
        icon={ArrowUpRight}
        disabled={!canViewTask}
        onClick={handleViewTask}
        className="w-full sm:w-auto"
      >
        View Task
      </Button>

      <DownloadButton
        file={file}
        demoMode={isDemoRecord}
        disabled={disabled || !open}
        size="md"
        className="w-full sm:w-auto"
      />

    </div>

  );


  // ======================================
  // FILE DETAILS MODAL INTERFACE
  // ======================================

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Generated File Details"
      size="xl"
      footer={modalFooter}
    >

      <div
        key={file.file_id}
        className="min-w-0 space-y-5"
      >

        {/* File header */}

        <div className="flex min-w-0 items-start gap-4">

          <div
            className={`
              flex h-14 w-14 shrink-0
              items-center justify-center
              rounded-2xl
              ${fileConfig.className}
            `}
          >

            <FileIcon
              size={29}
              aria-hidden="true"
            />

          </div>

          <div className="min-w-0 flex-1">

            <h3
              className="
                break-words text-lg
                font-semibold text-foreground
                [overflow-wrap:anywhere]
              "
            >
              {file.file_name}
            </h3>

            <p className="mt-1 text-sm text-muted">
              {fileType}
            </p>

            <CopyValueButton
              value={file.file_name}
              label="Copy Filename"
              successMessage="Filename copied."
              disabled={disabled || !open}
              className="mt-3"
            />

          </div>

        </div>


        {/* Complete file metadata */}

        <section className="space-y-3">

          <h3 className="font-semibold text-foreground">
            File Information
          </h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

            <DetailField
              label="File Type"
              value={fileType}
              icon={FileIcon}
            />

            <DetailField
              label="File Size"
              value={fileSize}
              icon={HardDrive}
            />

            <DetailField
              label="File Record ID"
              value={file.file_id}
              icon={Fingerprint}
            />

            <DetailField
              label="Task Completed At"
              value={formatDateTime(
                file.task_completed_at
              )}
              icon={CalendarDays}
            />

            <DetailField
              label="Record Source"
              value={
                isDemoRecord
                  ? "Demonstration"
                  : "Historical Task Record"
              }
              icon={Info}
            />

            <DetailField
              label="Download Availability"
              value={
                canDownload
                  ? "Download URL available"
                  : "Unavailable"
              }
              icon={ShieldCheck}
            />

          </div>

        </section>


        {/* Associated task information */}

        <section
          className="
            min-w-0 space-y-4
            rounded-xl border border-border
            bg-background/50 p-4
          "
        >

          <div className="flex flex-wrap items-center justify-between gap-3">

            <div className="flex items-center gap-2">

              <Workflow
                size={20}
                className="shrink-0 text-primary-500"
              />

              <h3 className="font-semibold text-foreground">
                Associated Task
              </h3>

            </div>

            <StatusBadge
              status={file.task_status}
            />

          </div>


          {/* Task identifier */}

          <div className="space-y-2">

            <p className="text-xs text-muted">
              Task ID
            </p>

            <div className="flex flex-wrap items-center justify-between gap-3">

              <p
                className="
                  min-w-0 break-all font-mono
                  text-sm text-foreground
                "
              >
                {file.task_id}
              </p>

              <CopyValueButton
                value={file.task_id}
                label="Copy ID"
                successMessage="Task ID copied."
                disabled={disabled || !open}
              />

            </div>

          </div>


          {/* Original task instructions */}

          <div className="space-y-3 border-t border-border pt-4">

            <div className="flex flex-wrap items-center justify-between gap-3">

              <h4 className="text-sm font-semibold text-foreground">
                Original Task Instructions
              </h4>

              <CopyValueButton
                value={file.task_prompt}
                label="Copy Prompt"
                successMessage="Task instructions copied."
                disabled={disabled || !open}
              />

            </div>

            <div
              className="
                max-h-60 overflow-y-auto
                whitespace-pre-wrap break-words
                rounded-lg border border-border
                bg-surface p-3 text-sm
                leading-relaxed text-foreground
                [overflow-wrap:anywhere]
              "
            >

              {file.task_prompt.trim() ||

                "Original task instructions are unavailable."}

            </div>

          </div>

        </section>


        {/* File preview availability */}

        {open && canPreviewImage(file) && !isDemoRecord ? (
          <section className="min-w-0 space-y-3 rounded-xl border border-border bg-background/50 p-3 sm:p-4">
            <h3 className="font-semibold text-foreground">Image Preview</h3>
            <AuthenticatedImagePreview
              file={file}
              demoMode={isDemoRecord}
              enabled={!disabled}
            />
          </section>
        ) : (
          <FilePreviewAvailability
            file={file}
            demoMode={isDemoRecord}
          />
        )}


        {/* Metadata information */}

        <div
          className="
            flex items-start gap-3
            rounded-xl border border-primary-500/20
            bg-primary-500/5 p-3
          "
        >

          <Info
            size={19}
            className="mt-0.5 shrink-0 text-primary-500"
          />

          <div className="space-y-2 text-xs leading-relaxed text-muted">

            <p>

              The displayed timestamp represents
              the associated task completion time,
              not the individual file creation time.

            </p>

            {isDemoRecord ? (

              <p>

                This is a demonstration file record.
                File sizes, actual content and download
                availability will depend on backend
                integration.

              </p>

            ) : (

              <p>

                A recorded file or valid download URL
                does not guarantee that the file still
                exists on the server. Availability is
                confirmed when a preview or download is requested.

              </p>

            )}

          </div>

        </div>

      </div>

    </Modal>
  );

}
