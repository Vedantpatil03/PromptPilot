
import {
  useState,
  useEffect,
  useRef,
} from "react";

import {
  FileText,
  Fingerprint,
  CalendarDays,
  CalendarCheck,
  Timer,
  Paperclip,
  Copy,
  Check,
  Info,
} from "lucide-react";

import toast from "react-hot-toast";


// ========================================
// REUSABLE COMPONENTS
// ========================================

import Card from "../common/Card";

import Button from "../common/Button";

import StatusBadge from "../common/StatusBadge";


// ========================================
// UTILITIES
// ========================================

import {
  formatDateTime,
  formatDuration,
} from "../../utils/formatters";

import {
  isValidTaskDetails,
} from "../../utils/taskDetailsUtils";


// ========================================
// TASK METADATA ITEM
// ========================================

function TaskMetadataItem({
  label,
  value,
  icon: Icon,
  monospace = false,
  action = null,
}) {

  return (

    <div
      className="
        min-w-0 space-y-2
        rounded-xl
        border border-border
        bg-background
        p-4
      "
    >

      <div
        className="
          flex items-center gap-2
          text-sm text-muted
        "
      >

        {Icon && (

          <Icon
            size={16}
            className="shrink-0"
          />

        )}

        <span>

          {label}

        </span>

      </div>


      <div className="flex items-start gap-2">

        <p
          className={`
            min-w-0 flex-1
            break-words
            text-sm font-medium
            text-foreground
            ${monospace
              ? "font-mono break-all"
              : ""}
          `}
        >

          {value}

        </p>

        {action}

      </div>

    </div>

  );

}


// ========================================
// TASK INFORMATION COMPONENT
// ========================================

export default function TaskInformation({
  task = null,
  disabled = false,
  className = "",
}) {

  // ======================================
  // CLIPBOARD STATE
  // ======================================

  const [copiedField, setCopiedField] =
    useState(null);

  const [copyingField, setCopyingField] =
    useState(null);


  const mountedRef =
    useRef(false);

  const copyTimeoutRef =
    useRef(null);

  const copyVersionRef =
    useRef(0);

  const copyInProgressRef =
    useRef(false);


  const taskId =
    typeof task?.task_id === "string"
      ? task.task_id
      : "";


  const prompt =
    typeof task?.prompt === "string"
      ? task.prompt
      : "";


  const hasPrompt =
    prompt.trim().length > 0;


  // ======================================
  // COMPONENT LIFECYCLE
  // ======================================

  useEffect(() => {

    mountedRef.current = true;

    return () => {

      mountedRef.current = false;

      copyVersionRef.current += 1;

      copyInProgressRef.current = false;

      if (copyTimeoutRef.current !== null) {

        clearTimeout(copyTimeoutRef.current);

        copyTimeoutRef.current = null;

      }

    };

  }, []);


  // ======================================
  // RESET COPY STATE WHEN TASK CHANGES
  // ======================================

  useEffect(() => {

    copyVersionRef.current += 1;

    copyInProgressRef.current = false;


    if (copyTimeoutRef.current !== null) {

      clearTimeout(copyTimeoutRef.current);

      copyTimeoutRef.current = null;

    }


    setCopiedField(null);

    setCopyingField(null);

  }, [
    taskId,
    prompt,
  ]);


  // ======================================
  // COPY TEXT TO CLIPBOARD
  // ======================================

  async function handleCopy(
    value,
    field
  ) {

    if (

      disabled ||

      copyInProgressRef.current ||

      typeof value !== "string" ||

      !value.trim()

    ) {

      return;

    }


    const copyVersion =
      ++copyVersionRef.current;


    copyInProgressRef.current = true;

    setCopyingField(field);


    if (copyTimeoutRef.current !== null) {

      clearTimeout(copyTimeoutRef.current);

      copyTimeoutRef.current = null;

    }

    setCopiedField(null);


    function isCurrentCopy() {

      return (

        mountedRef.current &&

        copyVersionRef.current ===
          copyVersion

      );

    }


    try {

      if (!navigator.clipboard?.writeText) {

        throw new Error(
          "Clipboard access is unavailable."
        );

      }


      await navigator.clipboard.writeText(
        value
      );


      if (!isCurrentCopy()) {
        return;
      }


      setCopiedField(field);


      toast.success(

        field === "prompt"

          ? "Task prompt copied successfully."

          : "Task ID copied successfully."

      );


      copyTimeoutRef.current =
        setTimeout(() => {

          if (isCurrentCopy()) {

            setCopiedField(null);

          }

          copyTimeoutRef.current = null;

        }, 2000);


    } catch (error) {

      if (!isCurrentCopy()) {
        return;
      }


      toast.error(
        "Unable to copy text. Please copy it manually."
      );


    } finally {

      if (isCurrentCopy()) {

        copyInProgressRef.current = false;

        setCopyingField(null);

      }

    }

  }


  // ======================================
  // VALIDATE TASK INFORMATION
  // ======================================

  if (!isValidTaskDetails(task)) {

    return (

      <Card className={className}>

        <div
          role="status"
          className="
            flex items-start gap-3
            text-sm text-muted
          "
        >

          <Info
            size={20}
            className="shrink-0"
          />

          Valid historical task information
          is unavailable.

        </div>

      </Card>

    );

  }


  // ======================================
  // ORIGINAL ATTACHMENT
  // ======================================

  const uploadedFile =

    typeof task.uploaded_file === "string" &&

    task.uploaded_file.trim().length > 0

      ? task.uploaded_file

      : null;


  // ======================================
  // RENDER TASK INFORMATION
  // ======================================

  return (

    <Card className={className}>

      <section className="min-w-0 space-y-6">

        {/* ================================
            SECTION HEADING
        ================================ */}

        <div
          className="
            flex flex-wrap
            items-center
            justify-between
            gap-3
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

              <FileText size={22} />

            </div>

            <div>

              <h2 className="text-lg font-semibold">

                Task Information

              </h2>

              <p className="text-xs text-muted">

                Original instructions and metadata

              </p>

            </div>

          </div>


          <StatusBadge status={task.status} />

        </div>


        {/* ================================
            ORIGINAL TASK PROMPT
        ================================ */}

        <div className="space-y-3">

          <div
            className="
              flex flex-wrap
              items-center
              justify-between
              gap-2
            "
          >

            <h3 className="text-sm font-medium">

              Original Task Instructions

            </h3>


            <Button
              variant="secondary"
              size="sm"
              icon={
                copiedField === "prompt"
                  ? Check
                  : Copy
              }
              loading={copyingField === "prompt"}
              disabled={
                disabled ||
                !hasPrompt ||
                copyingField !== null
              }
              onClick={() =>
                handleCopy(prompt, "prompt")
              }
            >

              {copiedField === "prompt"
                ? "Copied"
                : "Copy Prompt"}

            </Button>

          </div>


          <div
            className="
              rounded-xl
              border border-border
              bg-background
              p-4
              sm:p-5
            "
          >

            <p
              className="
                whitespace-pre-wrap
                break-words
                text-sm
                leading-relaxed
                text-foreground
                [overflow-wrap:anywhere]
              "
            >

              {hasPrompt
                ? prompt
                : "Original task instructions are unavailable."}

            </p>

          </div>

        </div>


        {/* ================================
            TASK METADATA
        ================================ */}

        <div
          className="
            grid grid-cols-1
            gap-3
            sm:grid-cols-2
          "
        >

          <TaskMetadataItem
            label="Task ID"
            value={taskId}
            icon={Fingerprint}
            monospace
            action={

              <button
                type="button"
                title="Copy Task ID"
                aria-label={
                  copiedField === "taskId"
                    ? "Task ID copied"
                    : "Copy Task ID"
                }
                disabled={
                  disabled ||
                  copyingField !== null
                }
                onClick={() =>
                  handleCopy(taskId, "taskId")
                }
                className="
                  shrink-0 rounded-md p-1
                  text-muted
                  transition-colors
                  hover:bg-surface-hover
                  hover:text-foreground
                  focus-visible:outline-none
                  focus-visible:ring-2
                  focus-visible:ring-primary-500
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
              >

                {copiedField === "taskId"

                  ? <Check size={16} />

                  : <Copy size={16} />

                }

              </button>

            }
          />


          <TaskMetadataItem
            label="Execution Duration"
            value={formatDuration(
              task.execution_time_seconds
            )}
            icon={Timer}
          />


          <TaskMetadataItem
            label="Created At"
            value={formatDateTime(
              task.created_at
            )}
            icon={CalendarDays}
          />


          <TaskMetadataItem
            label="Completed At"
            value={formatDateTime(
              task.completed_at
            )}
            icon={CalendarCheck}
          />

        </div>


        {/* ================================
            ORIGINAL ATTACHMENT
        ================================ */}

        <div className="space-y-3">

          <h3 className="text-sm font-medium">

            Original Attachment

          </h3>


          <div
            className="
              flex items-start gap-3
              rounded-xl
              border border-border
              bg-background
              p-4
            "
          >

            <div
              className="
                flex h-10 w-10 shrink-0
                items-center justify-center
                rounded-lg
                bg-primary-500/10
                text-primary-500
              "
            >

              <Paperclip size={20} />

            </div>


            <div className="min-w-0 space-y-1">

              <p
                className="
                  break-all
                  text-sm font-medium
                "
              >

                {uploadedFile
                  ? uploadedFile
                  : "No attachment recorded"}

              </p>


              <p className="text-xs text-muted">

                {uploadedFile

                  ? "Historical attachment metadata"

                  : "No uploaded filename is associated with this record."}

              </p>

            </div>

          </div>


          {uploadedFile && (

            <div
              className="
                flex items-start gap-2
                text-xs text-muted
              "
            >

              <Info
                size={15}
                className="mt-0.5 shrink-0"
              />

              <p>

                The original attachment is not
                restored automatically. Select
                a compatible file again when
                reusing this task.

              </p>

            </div>

          )}

        </div>

      </section>

    </Card>

  );

}
