import { Inbox } from "lucide-react";
import Button from "./Button";

export default function EmptyState({
  icon: Icon = Inbox,
  title = "Nothing to display",
  description = "There is no information available yet.",
  actionLabel,
  onAction,
  className = "",
}) {
  return (
    <div
      className={[
        "flex flex-col items-center justify-center",
        "rounded-2xl border border-dashed border-border",
        "bg-surface px-6 py-12 text-center",
        className,
      ].join(" ")}
    >
      <div className="mb-5 rounded-2xl bg-primary-500/10 p-5">

        <Icon
          size={40}
          className="text-primary-500"
          aria-hidden="true"
        />

      </div>

      <h3 className="text-lg font-semibold text-foreground">
        {title}
      </h3>

      {description && (
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
          {description}
        </p>
      )}

      {actionLabel && onAction && (
        <Button
          className="mt-6"
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      )}

    </div>
  );
}