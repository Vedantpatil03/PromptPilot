import {
  useState,
  useRef,
  useEffect,
} from "react";

import {
  FileText,
  FileSpreadsheet,
  File,
  Image,
  Files,
  Copy,
  Check,
  CircleAlert,
  Info,
  Paperclip,
} from "lucide-react";

import toast from "react-hot-toast";


// ========================================
// REUSABLE COMPONENTS
// ========================================

import Card from "../common/Card";

import Button from "../common/Button";

import EmptyState from "../common/EmptyState";

import MarkdownRenderer from "../chat/MarkdownRenderer";

import DownloadButton from "./DownloadButton";

import ChartViewer from "./ChartViewer";


// ========================================
// GENERATED FILE UTILITIES
// ========================================

import {
  getFileExtension,
} from "../../utils/fileValidation";

import {
  getGeneratedFileType,
  getGeneratedFileSize,
} from "../../utils/generatedFileUtils";


// ========================================
// GENERATED FILE STYLES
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

  png: {
    icon: Image,
    color: "bg-blue-500/10 text-blue-500",
  },

  jpg: {
    icon: Image,
    color: "bg-blue-500/10 text-blue-500",
  },

  jpeg: {
    icon: Image,
    color: "bg-blue-500/10 text-blue-500",
  },

  txt: {
    icon: FileText,
    color: "bg-amber-500/10 text-amber-500",
  },

  docx: {
    icon: FileText,
    color: "bg-indigo-500/10 text-indigo-500",
  },

  default: {
    icon: File,
    color: "bg-primary-500/10 text-primary-500",
  },

};


// ========================================
// GENERATED FILE ROW
// ========================================

function GeneratedFileRow({
  file,
  demoMode,
}) {

  const extension =
    getFileExtension(file.file_name);

  const style =
    fileStyles[extension] ||
    fileStyles.default;

  const FileIcon = style.icon;


  return (
    <div
      className="flex min-w-0 flex-wrap
                 items-center gap-3
                 rounded-xl border
                 border-border bg-background
                 p-4"
    >

      <div
        className={`flex h-11 w-11
                    shrink-0 items-center
                    justify-center rounded-xl
                    ${style.color}`}
      >

        <FileIcon
          size={23}
          aria-hidden="true"
        />

      </div>


      {/* File Information */}

      <div className="min-w-0 flex-1">

        <p
          className="break-all text-sm
                     font-semibold
                     text-foreground"
        >

          {file.file_name}

        </p>

        <p
          className="mt-1 text-xs
                     leading-relaxed text-muted"
        >

          {getGeneratedFileType(file)}

          {" · "}

          {getGeneratedFileSize(file)}

        </p>

      </div>


      {/* File Download */}

      <DownloadButton

        file={file}

        demoMode={demoMode}

      />

    </div>
  );

}


// ========================================
// RESULT VIEWER COMPONENT
// ========================================

export default function ResultViewer({
  result = null,
  demoMode = true,
}) {

  const [copied, setCopied] =
    useState(false);

  const copyTimerRef = useRef(null);

  const mountedRef = useRef(false);


  // ========================================
  // COPY TIMER CLEANUP
  // ========================================

  useEffect(() => {

    mountedRef.current = true;

    return () => {

      mountedRef.current = false;

      if (copyTimerRef.current) {

        clearTimeout(
          copyTimerRef.current
        );

      }

    };

  }, []);


  // ========================================
  // RESET COPY STATE FOR NEW RESULTS
  // ========================================

  useEffect(() => {

    setCopied(false);

    if (copyTimerRef.current) {

      clearTimeout(
        copyTimerRef.current
      );

      copyTimerRef.current = null;

    }

  }, [result]);


  // ========================================
  // EMPTY RESULT STATE
  // ========================================

  if (!result) {

    return (

      <EmptyState

        icon={Files}

        title="No execution results yet"

        description="Execute a task to view the final response, generated charts, documents and other outputs."

      />

    );

  }


  // ========================================
  // NORMALIZE FINAL RESPONSE
  // ========================================

  const finalResponse =
    typeof result.final_response === "string"

      ? result.final_response.trim()

      : "";


  // ========================================
  // NORMALIZE GENERATED FILES
  // ========================================

  const generatedFiles =
    Array.isArray(result.generated_files)

      ? result.generated_files.filter(
          (file) =>
            file &&
            typeof file.file_name === "string" &&
            file.file_name.trim()
        )

      : [];


  // ========================================
  // NORMALIZE WORKFLOW ERRORS
  // ========================================

  const workflowErrors =
    Array.isArray(result.errors)

      ? result.errors.filter(
          (error) =>
            typeof error === "string" &&
            error.trim()
        )

      : [];


  // ========================================
  // COPY FINAL RESPONSE
  // ========================================

  async function handleCopyResponse() {

    if (!finalResponse) {
      return;
    }

    try {

      await navigator.clipboard.writeText(
        finalResponse
      );

      if (!mountedRef.current) {
        return;
      }

      setCopied(true);

      toast.success(
        "Final response copied."
      );

      if (copyTimerRef.current) {

        clearTimeout(
          copyTimerRef.current
        );

      }

      copyTimerRef.current =
        setTimeout(() => {

          setCopied(false);

          copyTimerRef.current = null;

        }, 2000);

    } catch {

      if (mountedRef.current) {

        toast.error(
          "Unable to copy the response."
        );

      }

    }

  }


  // ========================================
  // RESULT VIEWER INTERFACE
  // ========================================

  return (
    <div
      className="min-w-0 space-y-6"
      aria-label="Task execution results"
    >


      {/* ================================
          DEMONSTRATION MODE NOTICE
      ================================ */}

      {demoMode && (

        <div
          className="flex items-start gap-3
                     rounded-xl
                     border border-amber-500/20
                     bg-amber-500/5 p-4"
        >

          <Info

            size={19}

            className="mt-0.5 shrink-0
                       text-amber-500"

            aria-hidden="true"

          />

          <div>

            <p
              className="text-sm
                         font-semibold
                         text-foreground"
            >

              Demonstration Results

            </p>

            <p
              className="mt-1 text-xs
                         leading-relaxed
                         text-muted"
            >

              These results are simulated
              for frontend verification.
              Actual generated files and
              downloads will be available
              after backend integration.

            </p>

          </div>

        </div>

      )}


      {/* ================================
          FINAL RESPONSE
      ================================ */}

      <Card

        title="Final Response"

        description="Results returned by the task execution workflow."

        icon={FileText}

        action={

          <Button

            variant="secondary"

            size="sm"

            icon={copied ? Check : Copy}

            disabled={!finalResponse}

            onClick={handleCopyResponse}

          >

            {copied ? "Copied" : "Copy"}

          </Button>

        }

      >

        <div className="min-w-0 space-y-4">


          {/* Original Uploaded File */}

          {result.uploaded_file && (

            <div
              className="flex min-w-0
                         items-center gap-2
                         rounded-lg
                         bg-surface-hover/50
                         px-3 py-2"
            >

              <Paperclip

                size={16}

                className="shrink-0
                           text-muted"

                aria-hidden="true"

              />

              <p
                className="min-w-0 break-all
                           text-xs text-muted"
              >

                Uploaded file:{" "}

                <span
                  className="font-medium
                             text-foreground"
                >

                  {result.uploaded_file}

                </span>

              </p>

            </div>

          )}


          {/* Render Final Markdown Response */}

          {finalResponse ? (

            <div
              className="min-w-0
                         overflow-hidden
                         rounded-xl border
                         border-border
                         bg-background
                         p-4 sm:p-5"
            >

              <MarkdownRenderer

                content={finalResponse}

              />

            </div>

          ) : (

            <EmptyState

              icon={FileText}

              title="No final response available"

              description="Review the execution summary and available workflow outputs."

            />

          )}

        </div>

      </Card>


      {/* ================================
          GENERATED CHARTS
      ================================ */}

      <ChartViewer

        files={generatedFiles}

        demoMode={demoMode}

      />


      {/* ================================
          GENERATED FILES
      ================================ */}

      <Card

        title={`Generated Files (${generatedFiles.length})`}

        description="Documents, images and other files produced by the workflow."

        icon={Files}

      >

        {generatedFiles.length > 0 ? (

          <div className="space-y-3">

            {generatedFiles.map(
              (file, index) => (

                <GeneratedFileRow

                  key={`${file.file_name}-${index}`}

                  file={file}

                  demoMode={demoMode}

                />

              )
            )}

          </div>

        ) : (

          <EmptyState

            icon={Files}

            title="No generated files"

            description="This execution did not produce downloadable files."

          />

        )}

      </Card>


      {/* ================================
          WORKFLOW ERRORS
      ================================ */}

      {workflowErrors.length > 0 && (

        <Card

          title="Execution Errors"

          description="Issues reported during workflow execution."

          icon={CircleAlert}

          className="border-red-500/20"

        >

          <div className="space-y-3">

            {workflowErrors.map(
              (error, index) => (

                <div

                  key={`${index}-${error}`}

                  className="flex items-start
                             gap-3 rounded-xl
                             border
                             border-red-500/20
                             bg-red-500/5 p-3"

                >

                  <CircleAlert

                    size={18}

                    className="mt-0.5 shrink-0
                               text-red-500"

                    aria-hidden="true"

                  />

                  <p
                    className="min-w-0
                               break-words
                               whitespace-pre-wrap
                               text-sm
                               leading-relaxed
                               text-red-600
                               dark:text-red-400"
                  >

                    {error}

                  </p>

                </div>

              )
            )}

          </div>

        </Card>

      )}


    </div>
  );

}