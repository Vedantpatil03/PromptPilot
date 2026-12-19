import { useRef, useState } from "react";

import {
  Sparkles,
  Paperclip,
  ArrowRight,
  X,
  FileText,
  FileSpreadsheet,
  Info,
} from "lucide-react";

import Card from "../common/Card";
import Button from "../common/Button";

import {
  MAX_PROMPT_LENGTH,
  MAX_FILE_SIZE_MB,
  ALLOWED_FILE_EXTENSIONS,
  ACCEPTED_FILE_TYPES,
} from "../../config/appConfig";

import {
  validateFile,
  formatFileSize,
} from "../../utils/fileValidation";

// ========================================
// QUICK TASK COMPONENT
// ========================================

export default function QuickTask({
  prompt = "",
  onPromptChange,
  onSubmit,
  loading = false,
}) {
  const fileInputRef = useRef(null);
  const submittingRef = useRef(false);

  const [selectedFile, setSelectedFile] =
    useState(null);

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const busy = loading || submitting;

  // ========================================
  // HANDLE PROMPT CHANGE
  // ========================================

  function handlePromptChange(event) {
    onPromptChange?.(event.target.value);
    setError("");
  }

  // ========================================
  // HANDLE FILE SELECTION
  // ========================================

  function handleFileChange(event) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file || busy) {
      return;
    }

    const { valid, error: validationError } = validateFile(file);

    if (!valid) {
      setError(
        validationError +
          (selectedFile
            ? " Your previous attachment has been retained."
            : "")
      );
      return;
    }

    setSelectedFile(file);
    setError("");
  }

  // ========================================
  // REMOVE ATTACHED FILE
  // ========================================

  function removeFile() {
    setSelectedFile(null);
    setError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  // ========================================
  // PREPARE TASK DRAFT
  // ========================================

  async function handleSubmit(event) {
    event.preventDefault();

    if (busy || submittingRef.current) {
      return;
    }

    const cleanPrompt = prompt.trim();

    if (!cleanPrompt) {
      setError("Please describe the task you want to perform.");
      return;
    }

    if (prompt.length > MAX_PROMPT_LENGTH) {
      setError(
        `Prompt must not exceed ${MAX_PROMPT_LENGTH.toLocaleString()} characters.`
      );
      return;
    }

    if (selectedFile) {
      const { valid, error: validationError } = validateFile(selectedFile);

      if (!valid) {
        setError(validationError);
        return;
      }
    }

    if (typeof onSubmit !== "function") {
      setError("Task submission is not configured yet.");
      return;
    }

    setError("");
    submittingRef.current = true;
    setSubmitting(true);

    try {
      await onSubmit({
        prompt: cleanPrompt,
        file: selectedFile,
      });
    } catch (submissionError) {
      setError(
        submissionError?.message ||
          "Unable to prepare the task. Please try again."
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  // ========================================
  // KEYBOARD SHORTCUT
  // ========================================

  function handleKeyDown(event) {
    if (
      event.nativeEvent.isComposing ||
      event.keyCode === 229
    ) {
      return;
    }

    if (
      (event.ctrlKey || event.metaKey) &&
      event.key === "Enter"
    ) {
      event.preventDefault();

      if (!busy && prompt.trim()) {
        event.currentTarget.form?.requestSubmit();
      }
    }
  }

  // ========================================
  // FILE ICON
  // ========================================

  const SelectedFileIcon =
    selectedFile?.name.toLowerCase().endsWith(".pdf")
      ? FileText
      : FileSpreadsheet;

  // ========================================
  // COMPONENT INTERFACE
  // ========================================

  return (
    <Card
      title="What would you like to accomplish?"
      description="One prompt. Multiple agents. Intelligent execution."
      icon={Sparkles}
      className="border-primary-500/20"
    >
      <form
        onSubmit={handleSubmit}
        className="space-y-4"
      >
        {/* Task Prompt */}

        <div>
          <label
            htmlFor="quick-task-prompt"
            className="sr-only"
          >
            Describe your task
          </label>

          <textarea
            id="quick-task-prompt"
            value={prompt}
            onChange={handlePromptChange}
            onKeyDown={handleKeyDown}
            maxLength={MAX_PROMPT_LENGTH}
            disabled={busy}
            rows={5}
            placeholder="Analyze a dataset, generate a PDF report, research a topic, or automate a task..."
            className="textarea-field min-h-[140px]
                       leading-relaxed"
          />
        </div>

        {/* Hidden File Input */}

        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_FILE_TYPES}
          onChange={handleFileChange}
          disabled={busy}
          className="hidden"
        />

        {/* Selected File Preview */}

        {selectedFile && (
          <div
            className="flex items-center gap-3
                       rounded-xl border border-border
                       bg-background p-3"
          >
            <div
              className="flex h-10 w-10 shrink-0
                         items-center justify-center
                         rounded-lg bg-primary-500/10
                         text-primary-500"
            >
              <SelectedFileIcon size={21} />
            </div>

            <div className="min-w-0 flex-1">
              <p
                className="truncate text-sm
                           font-medium text-foreground"
                title={selectedFile.name}
              >
                {selectedFile.name}
              </p>

              <p className="text-xs text-muted">
                {formatFileSize(selectedFile.size)}
              </p>
            </div>

            <button
              type="button"
              onClick={removeFile}
              disabled={busy}
              aria-label="Remove attached file"
              title="Remove attached file"
              className="btn-icon shrink-0"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* Validation Error */}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2
                       rounded-lg border border-red-500/20
                       bg-red-500/10 p-3 text-sm
                       text-red-600 dark:text-red-400"
          >
            <Info
              size={17}
              className="mt-0.5 shrink-0"
            />

            <span>{error}</span>
          </div>
        )}

        {/* Composer Actions */}

        <div
          className="flex flex-col gap-3
                     sm:flex-row sm:items-center
                     sm:justify-between"
        >
          <Button
            type="button"
            variant="secondary"
            icon={Paperclip}
            disabled={busy}
            onClick={() =>
              fileInputRef.current?.click()
            }
          >
            {selectedFile
              ? "Change File"
              : "Attach File"}
          </Button>

          <Button
            type="submit"
            variant="primary"
            icon={ArrowRight}
            loading={busy}
            disabled={!prompt.trim() || busy}
          >
            Continue to Workspace
          </Button>
        </div>

        {/* Composer Information */}

        <div
          className="flex flex-wrap items-center
                     justify-between gap-2
                     border-t border-border pt-3"
        >
          <p className="text-xs text-muted">
            {ALLOWED_FILE_EXTENSIONS.map((ext) => ext.toUpperCase()).join(", ")}
            {" · Max "}{MAX_FILE_SIZE_MB} MB
          </p>

          <p className="text-xs text-muted">
            {prompt.length.toLocaleString()}
            {" / "}
            {MAX_PROMPT_LENGTH.toLocaleString()}
          </p>
        </div>

        {/* Workspace Information */}

        <div
          className="flex items-start gap-2
                     rounded-lg bg-primary-500/5 p-3"
        >
          <Info
            size={16}
            className="mt-0.5 shrink-0 text-primary-500"
          />

          <p className="text-xs leading-relaxed text-muted">
            Review your task instructions and attachment
            in the Task Workspace before execution.
          </p>
        </div>

        {/* Keyboard Shortcut Hint */}

        <p
          className="hidden text-center
                     text-xs text-muted sm:block"
        >
          Press{" "}

          <kbd
            className="rounded border border-border
                       bg-background px-1.5 py-0.5"
          >
            Ctrl + Enter
          </kbd>

          {" "}to continue
        </p>
      </form>
    </Card>
  );
}
