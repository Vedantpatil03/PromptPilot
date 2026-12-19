import {
  useRef,
  useState,
} from "react";

import {
  Paperclip,
  CloudUpload,
  FileText,
  FileSpreadsheet,
  File,
  X,
  RefreshCw,
  CircleAlert,
  Info,
  CheckCircle2,
} from "lucide-react";


// ========================================
// REUSABLE COMPONENTS
// ========================================

import Card from "../common/Card";

import Button from "../common/Button";


// ========================================
// FILE VALIDATION UTILITIES
// ========================================

import {
  ACCEPTED_FILE_TYPES,
  validateFile,
  formatFileSize,
  getFileExtension,
  getFileTypeLabel,
} from "../../utils/fileValidation";


// ========================================
// FILE TYPE ICON CONFIGURATION
// ========================================

const fileStyles = {

  pdf: {
    icon: FileText,
    color: "bg-red-500/10 text-red-500",
  },

  csv: {
    icon: FileSpreadsheet,
    color: "bg-green-500/10 text-green-500",
  },

  xlsx: {
    icon: FileSpreadsheet,
    color: "bg-teal-500/10 text-teal-500",
  },

  default: {
    icon: File,
    color: "bg-primary-500/10 text-primary-500",
  },

};


// ========================================
// SELECTED FILE PREVIEW COMPONENT
// ========================================

function SelectedFilePreview({
  file,
  onRemove,
  onChangeFile,
  disabled,
}) {

  const extension =
    getFileExtension(file.name);

  const style =
    fileStyles[extension] ||
    fileStyles.default;

  const FileIcon = style.icon;


  return (
    <div className="space-y-4">

      {/* Selected File Information */}

      <div
        className="flex min-w-0 items-start
                   gap-3 rounded-xl
                   border border-border
                   bg-background p-4"
      >

        <div
          className={`flex h-12 w-12
                      shrink-0 items-center
                      justify-center rounded-xl
                      ${style.color}`}
        >

          <FileIcon
            size={26}
            aria-hidden="true"
          />

        </div>


        {/* File Details */}

        <div className="min-w-0 flex-1">

          <p
            title={file.name}
            className="break-all text-sm
                       font-semibold
                       text-foreground"
          >

            {file.name}

          </p>

          <p
            className="mt-1 text-xs
                       leading-relaxed
                       text-muted"
          >

            {getFileTypeLabel(file.name)}

            {" · "}

            {formatFileSize(file.size)}

          </p>


          <div
            className="mt-2 flex items-center
                       gap-1.5 text-xs
                       text-green-600
                       dark:text-green-400"
          >

            <CheckCircle2
              size={14}
              aria-hidden="true"
            />

            Ready for upload

          </div>

        </div>


        {/* Remove File Button */}

        <button

          type="button"

          onClick={onRemove}

          disabled={disabled}

          aria-label="Remove attached file"

          title="Remove file"

          className="rounded-lg p-2
                     text-muted
                     transition-colors
                     hover:bg-red-500/10
                     hover:text-red-500
                     focus-visible:outline-none
                     focus-visible:ring-2
                     focus-visible:ring-primary-500"

        >

          <X
            size={18}
            aria-hidden="true"
          />

        </button>

      </div>


      {/* Change File Button */}

      <Button

        variant="secondary"

        size="sm"

        icon={RefreshCw}

        disabled={disabled}

        onClick={onChangeFile}

      >

        Change File

      </Button>

    </div>
  );
}


// ========================================
// FILE UPLOADER COMPONENT
// ========================================

export default function FileUploader({
  file = null,
  onChange,
  disabled = false,
  error = null,
}) {

  const fileInputRef = useRef(null);

  const dragCounterRef = useRef(0);

  const [isDragging, setIsDragging] =
    useState(false);

  const [localError, setLocalError] =
    useState("");


  // ========================================
  // COMBINED ERROR STATE
  // ========================================

  const displayError =
    localError || error || "";


  // ========================================
  // OPEN FILE PICKER
  // ========================================

  function openFilePicker() {

    if (disabled) {
      return;
    }

    fileInputRef.current?.click();

  }


  // ========================================
  // PROCESS SELECTED FILE
  // ========================================

  function processFile(selectedFile) {

    if (disabled) {
      return;
    }

    const validation =
      validateFile(selectedFile);


    if (!validation.valid) {

      setLocalError(validation.error);

      return;

    }


    if (typeof onChange !== "function") {

      setLocalError(
        "File selection is not connected."
      );

      return;

    }


    // Clear previous validation errors.

    setLocalError("");


    // Pass selected file to parent page.

    onChange(selectedFile);

  }


  // ========================================
  // HANDLE FILE INPUT CHANGE
  // ========================================

  function handleFileChange(event) {

    const selectedFile =
      event.target.files?.[0];


    // Reset input so the same file
    // can be selected again.

    event.target.value = "";


    if (!selectedFile) {
      return;
    }

    processFile(selectedFile);

  }


  // ========================================
  // HANDLE DRAG ENTER
  // ========================================

  function handleDragEnter(event) {

    event.preventDefault();

    event.stopPropagation();


    if (disabled) {
      return;
    }


    const containsFiles = Array.from(
      event.dataTransfer.types || []
    ).includes("Files");


    if (!containsFiles) {
      return;
    }

    dragCounterRef.current += 1;

    setIsDragging(true);

  }


  // ========================================
  // HANDLE DRAG OVER
  // ========================================

  function handleDragOver(event) {

    event.preventDefault();

    event.stopPropagation();

    event.dataTransfer.dropEffect =
      disabled ? "none" : "copy";

  }


  // ========================================
  // HANDLE DRAG LEAVE
  // ========================================

  function handleDragLeave(event) {

    event.preventDefault();

    event.stopPropagation();

    dragCounterRef.current = Math.max(
      0,
      dragCounterRef.current - 1
    );

    if (dragCounterRef.current === 0) {

      setIsDragging(false);

    }

  }


  // ========================================
  // HANDLE FILE DROP
  // ========================================

  function handleDrop(event) {

    event.preventDefault();

    event.stopPropagation();

    dragCounterRef.current = 0;

    setIsDragging(false);


    if (disabled) {
      return;
    }


    const droppedFiles =
      event.dataTransfer.files;


    if (!droppedFiles?.length) {
      return;
    }


    // Only one attachment is supported.

    if (droppedFiles.length > 1) {

      setLocalError(
        "Please attach only one file at a time."
      );

      return;

    }


    processFile(droppedFiles[0]);

  }


  // ========================================
  // REMOVE SELECTED FILE
  // ========================================

  function handleRemoveFile() {

    if (disabled) {
      return;
    }

    setLocalError("");

    dragCounterRef.current = 0;

    setIsDragging(false);

    onChange?.(null);


    if (fileInputRef.current) {

      fileInputRef.current.value = "";

    }

  }


  // ========================================
  // FILE UPLOADER INTERFACE
  // ========================================

  return (
    <Card

      title="Attach a File"

      description="Provide additional information for your task."

      icon={Paperclip}

      action={
        <span
          className="rounded-full
                     bg-surface-hover
                     px-2.5 py-1
                     text-xs text-muted"
        >
          Optional
        </span>
      }

    >

      <div className="space-y-4">


        {/* Hidden Native File Input */}

        <input

          ref={fileInputRef}

          type="file"

          accept={ACCEPTED_FILE_TYPES}

          onChange={handleFileChange}

          disabled={disabled}

          className="hidden"

          aria-label="Select task attachment"

        />


        {/* ================================
            FILE DROP AREA
        ================================ */}

        <div

          onDragEnter={handleDragEnter}

          onDragOver={handleDragOver}

          onDragLeave={handleDragLeave}

          onDrop={handleDrop}

        >

          {file ? (

            <SelectedFilePreview

              file={file}

              onRemove={handleRemoveFile}

              onChangeFile={openFilePicker}

              disabled={disabled}

            />

          ) : (

            <button

              type="button"

              onClick={openFilePicker}

              disabled={disabled}

              aria-label="Browse or drop a task attachment"

              className={`flex w-full
                          flex-col items-center
                          justify-center gap-3
                          rounded-xl
                          border-2 border-dashed
                          px-4 py-8
                          text-center
                          transition-colors
                          focus-visible:outline-none
                          focus-visible:ring-2
                          focus-visible:ring-primary-500
                          sm:py-10
                          ${
                            isDragging && !disabled
                              ? "border-primary-500 bg-primary-500/10"
                              : "border-border bg-background hover:border-primary-500/50 hover:bg-primary-500/5"
                          }`}

            >

              {/* Upload Icon */}

              <div
                className="flex h-16 w-16
                           items-center
                           justify-center
                           rounded-2xl
                           bg-primary-500/10
                           text-primary-500"
              >

                <CloudUpload

                  size={34}

                  aria-hidden="true"

                />

              </div>


              {/* Upload Instructions */}

              <div>

                <p
                  className="text-sm
                             font-semibold
                             text-foreground
                             sm:text-base"
                >

                  {isDragging && !disabled
                    ? "Drop your file here"
                    : "Drag and drop your file here"}

                </p>

                <p
                  className="mt-1
                             text-xs text-muted
                             sm:text-sm"
                >

                  or click to browse files

                </p>

              </div>


              {/* Supported File Extensions */}

              <div
                className="flex flex-wrap
                           justify-center gap-2"
              >

                {["PDF", "CSV", "XLSX"].map(
                  (extension) => (

                    <span

                      key={extension}

                      className="rounded-md
                                 border border-border
                                 bg-surface
                                 px-2.5 py-1
                                 text-xs font-medium
                                 text-muted"

                    >

                      {extension}

                    </span>

                  )
                )}

              </div>


              <p className="text-xs text-muted">

                Maximum file size: 20 MB

              </p>

            </button>

          )}

        </div>


        {/* ================================
            FILE VALIDATION ERROR
        ================================ */}

        {displayError && (

          <div

            role="alert"

            className="flex items-start
                       gap-2 rounded-xl
                       border border-red-500/20
                       bg-red-500/5
                       px-3 py-3"

          >

            <CircleAlert

              size={18}

              className="mt-0.5 shrink-0
                         text-red-500"

              aria-hidden="true"

            />

            <p
              className="text-xs
                         leading-relaxed
                         text-red-600
                         dark:text-red-400"
            >

              {displayError}

            </p>

          </div>

        )}


        {/* ================================
            FILE UPLOAD INFORMATION
        ================================ */}

        <div
          className="flex items-start gap-2
                     rounded-lg
                     bg-surface-hover/50
                     px-3 py-3"
        >

          <Info

            size={16}

            className="mt-0.5 shrink-0
                       text-primary-500"

            aria-hidden="true"

          />

          <p
            className="text-xs
                       leading-relaxed
                       text-muted"
          >

            Attach a dataset for data analysis
            or a PDF document for summarization
            and information extraction.
            Files are uploaded when you execute
            the task.

          </p>

        </div>


      </div>

    </Card>
  );
}