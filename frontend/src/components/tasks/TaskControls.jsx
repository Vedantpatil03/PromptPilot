
import {

  Workflow,

  Zap,

  RotateCcw,

  CheckCircle2,

  Circle,

  CircleAlert,

  Paperclip,

  Info,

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

  validateFile,

  getFileExtension,

} from "../../utils/fileValidation";

import {
  MAX_PROMPT_LENGTH,
} from "../../utils/taskValidation";


// ========================================
// TASK REQUIREMENT ROW
// ========================================

function RequirementRow({

  label,

  value,

  status = "neutral",

  icon: DefaultIcon = Circle,

}) {

  const statusStyles = {

    ready: {

      icon: CheckCircle2,

      color:
        "text-green-600 dark:text-green-400",

    },

    warning: {

      icon: CircleAlert,

      color:
        "text-amber-600 dark:text-amber-400",

    },

    neutral: {

      icon: DefaultIcon,

      color: "text-muted",

    },

  };


  const style =

    statusStyles[status] ||

    statusStyles.neutral;


  const StatusIcon = style.icon;


  return (

    <div
      className="flex min-w-0
                 items-start gap-2.5"
    >

      <StatusIcon

        size={18}

        className={`mt-0.5 shrink-0
                    ${style.color}`}

        aria-hidden="true"

      />


      <div
        className="flex min-w-0 flex-1
                   flex-wrap items-center
                   justify-between gap-2"
      >

        <span
          className="text-sm
                     text-foreground"
        >

          {label}

        </span>


        <span
          className={`min-w-0 break-all
                      text-xs font-medium
                      ${style.color}`}
        >

          {value}

        </span>

      </div>

    </div>

  );

}


// ========================================
// TASK CONTROLS COMPONENT
// ========================================

export default function TaskControls({

  prompt = "",

  file = null,

  selectedTemplate = null,

  loading = false,

  disabled = false,

  onExecute,

  onReset,

}) {


  // ========================================
  // PROMPT VALIDATION
  // ========================================

  const rawPrompt =
    typeof prompt === "string"
      ? prompt
      : "";


  const cleanPrompt =
    rawPrompt.trim();


  const hasPrompt =
    cleanPrompt.length > 0;


  const isPromptTooLong =
    rawPrompt.length > MAX_PROMPT_LENGTH;


  const isPromptValid =
    hasPrompt && !isPromptTooLong;


  // ========================================
  // ATTACHMENT REQUIREMENTS
  // ========================================

  const requiresFile =
    Boolean(
      selectedTemplate?.requiresFile
    );


  const acceptedExtensions =
    Array.isArray(
      selectedTemplate?.acceptedExtensions
    )

      ? selectedTemplate.acceptedExtensions

      : [];


  // ========================================
  // FILE VALIDATION
  // ========================================

  const fileValidation =

    file

      ? validateFile(file)

      : null;


  const isFileFormatCompatible =

    !file ||

    !requiresFile ||

    acceptedExtensions.length === 0 ||

    acceptedExtensions.includes(

      getFileExtension(file.name)

    );


  const isAttachmentValid =

    file

      ? Boolean(fileValidation?.valid) &&
        isFileFormatCompatible

      : !requiresFile;


  // ========================================
  // EXECUTION AVAILABILITY
  // ========================================

  const isBusy =
    loading || disabled;


  const canExecute =

    isPromptValid &&

    isAttachmentValid &&

    !isBusy &&

    typeof onExecute === "function";


  const canReset =

    Boolean(

      rawPrompt ||

      file ||

      selectedTemplate

    ) &&

    !isBusy &&

    typeof onReset === "function";


  // ========================================
  // PROMPT STATUS INFORMATION
  // ========================================

  const promptStatus =

    isPromptValid

      ? "ready"

      : "warning";


  const promptStatusLabel =

    isPromptTooLong

      ? "Character limit exceeded"

      : hasPrompt

        ? "Ready"

        : "Required";


  // ========================================
  // FILE STATUS INFORMATION
  // ========================================

  let fileStatus = "neutral";

  let fileStatusLabel =
    "Not attached";


  if (file) {

    if (!fileValidation?.valid) {

      fileStatus = "warning";

      fileStatusLabel = "Invalid file";

    } else if (!isFileFormatCompatible) {

      fileStatus = "warning";

      fileStatusLabel =

        `Requires ${acceptedExtensions

          .map((extension) =>
            extension.toUpperCase()
          )

          .join(" / ")}`;

    } else {

      fileStatus = "ready";

      fileStatusLabel = file.name;

    }

  } else if (requiresFile) {

    fileStatus = "warning";

    fileStatusLabel =

      selectedTemplate.fileLabel ||

      "Attachment required";

  }


  // ========================================
  // EXECUTION GUIDANCE
  // ========================================

  let guidanceMessage =
    "Your task is ready for submission.";


  if (!isPromptValid) {

    guidanceMessage =

      isPromptTooLong

        ? `Reduce the task instructions to ${MAX_PROMPT_LENGTH.toLocaleString("en-IN")} characters or fewer.`

        : "Enter task instructions before executing.";

  } else if (!isAttachmentValid) {

    if (!file) {

      guidanceMessage =
        "Attach the required file for the selected task template.";

    } else if (!fileValidation?.valid) {

      guidanceMessage =

        fileValidation?.error ||

        "Please attach a valid file.";

    } else {

      guidanceMessage =
        "The selected attachment is not compatible with this task template.";

    }

  }


  // ========================================
  // HANDLE TASK EXECUTION
  // ========================================

  function handleExecute() {

    if (!canExecute) {
      return;
    }

    onExecute();

  }


  // ========================================
  // HANDLE TASK RESET
  // ========================================

  function handleReset() {

    if (!canReset) {
      return;
    }

    onReset();

  }


  // ========================================
  // TASK CONTROLS INTERFACE
  // ========================================

  return (

    <Card

      title="Task Execution"

      description="Review your task and start the automated workflow."

      icon={Workflow}

    >

      <div className="min-w-0 space-y-4">


        {/* ================================
            TASK REQUIREMENTS
        ================================ */}

        <div
          className="space-y-3 rounded-xl
                     border border-border
                     bg-background p-4"
        >

          <RequirementRow

            label="Task instructions"

            value={promptStatusLabel}

            status={promptStatus}

          />


          <div
            className="border-t
                       border-border"
          />


          <RequirementRow

            label="Attachment"

            value={fileStatusLabel}

            status={fileStatus}

            icon={Paperclip}

          />


          {selectedTemplate && (

            <>

              <div
                className="border-t
                           border-border"
              />


              <RequirementRow

                label="Selected template"

                value={selectedTemplate.title}

                status="ready"

              />

            </>

          )}

        </div>


        {/* ================================
            EXECUTION GUIDANCE
        ================================ */}

        <div
          className="flex min-w-0
                     items-start gap-2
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
            className="min-w-0 text-xs
                       leading-relaxed
                       text-muted"
          >

            {loading

              ? "Task request submitted. View the execution progress panel for the waiting state and elapsed time."

              : disabled

                ? "Task execution is currently unavailable."

                : guidanceMessage}

          </p>

        </div>


        {/* ================================
            EXECUTION ACTION BUTTONS
        ================================ */}

        <div
          className="flex flex-col
                     gap-3 sm:flex-row"
        >

          <Button

            type="button"

            variant="secondary"

            icon={RotateCcw}

            disabled={!canReset}

            onClick={handleReset}

            className="flex-1"

          >

            Reset Task

          </Button>


          <Button

            type="button"

            variant="primary"

            icon={Zap}

            loading={loading}

            disabled={!canExecute}

            onClick={handleExecute}

            className="flex-1"

          >

            {loading

              ? "Executing..."

              : "Execute Task"}

          </Button>

        </div>


        {/* ================================
            KEYBOARD SHORTCUT
        ================================ */}

        <p
          className="text-center
                     text-xs text-muted"
        >

          {loading

            ? "Please wait for the workflow response."

            : "Ctrl + Enter to execute"}

        </p>

      </div>

    </Card>

  );

}
