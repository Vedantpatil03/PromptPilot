import {
  CircleAlert,
  RefreshCw,
} from "lucide-react";

import Button from "./Button";

export default function ErrorMessage({
  title = "Something went wrong",
  message = "An unexpected error occurred. Please try again.",
  onRetry,
  retryLabel = "Try Again",
  className = "",
}) {
  return (
    <div
      role="alert"
      className={[
        "rounded-2xl border border-red-500/20",
        "bg-red-500/5 p-5",
        className,
      ].join(" ")}
    >
      <div className="flex items-start gap-3">

        <CircleAlert
          size={24}
          className="mt-0.5 shrink-0 text-red-500"
          aria-hidden="true"
        />

        <div className="min-w-0 flex-1">

          <h3 className="font-semibold text-red-700 dark:text-red-400">
            {title}
          </h3>

          <p className="mt-1 break-words text-sm leading-relaxed text-muted">
            {message}
          </p>

          {onRetry && (
            <Button
              variant="secondary"
              size="sm"
              icon={RefreshCw}
              onClick={onRetry}
              className="mt-4"
            >
              {retryLabel}
            </Button>
          )}

        </div>

      </div>
    </div>
  );
}