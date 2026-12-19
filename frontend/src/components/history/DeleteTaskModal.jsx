import { AlertTriangle, Trash2 } from "lucide-react";

import Modal from "../common/Modal";
import Button from "../common/Button";

export default function DeleteTaskModal({
  task,
  busy = false,
  blocked = false,
  error = null,
  onClose,
  onConfirm,
}) {
  if (!task) return null;

  const fileCount = Array.isArray(task.generated_files)
    ? task.generated_files.length
    : null;
  const hasAttachment = Boolean(task.uploaded_file);

  return (
    <Modal
      open
      title="Delete task?"
      size="md"
      closeOnBackdrop={false}
      onClose={busy ? undefined : onClose}
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant="danger"
            icon={Trash2}
            loading={busy}
            disabled={blocked}
            onClick={onConfirm}
          >
            {busy ? "Deleting..." : "Delete Task"}
          </Button>
        </div>
      }
    >
      <div className="min-w-0 space-y-4" aria-busy={busy}>
        <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-red-700 dark:text-red-300">
          <AlertTriangle size={21} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p className="text-sm leading-relaxed">
            This permanently removes this task's history, uploaded attachment
            and generated files from PromptPilot. This action cannot be undone.
          </p>
        </div>
        <div className="min-w-0 space-y-2 rounded-xl border border-border p-3">
          <p className="text-xs font-medium text-muted">Selected task</p>
          <p className="max-h-32 overflow-y-auto whitespace-pre-wrap break-words text-sm text-foreground">
            {typeof task.prompt === "string" && task.prompt.trim()
              ? task.prompt : "No recorded instructions."}
          </p>
          <p className="break-all font-mono text-xs text-muted">{task.task_id}</p>
          <p className="text-xs text-muted">
            {fileCount === null ? "Associated generated files" :
              `${fileCount} generated ${fileCount === 1 ? "file" : "files"}`}
            {" · "}{hasAttachment ? "Attachment recorded" : "No attachment recorded"}
          </p>
        </div>
        {blocked && !busy && (
          <p className="text-sm text-muted">Wait for the current task execution to finish.</p>
        )}
        {error && (
          <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
