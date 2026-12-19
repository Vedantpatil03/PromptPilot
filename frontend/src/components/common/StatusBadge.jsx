import {
  CheckCircle2,
  Clock3,
  XCircle,
  Loader2,
  AlertTriangle,
  CircleHelp,
} from "lucide-react";

const statusConfig = {
  completed: {
    label: "Completed",
    className: "status-completed",
    icon: CheckCircle2,
  },

  pending: {
    label: "Pending",
    className: "status-pending",
    icon: Clock3,
  },

  running: {
    label: "Running",
    className: "status-running",
    icon: Loader2,
  },

  failed: {
    label: "Failed",
    className: "status-failed",
    icon: XCircle,
  },

  partially_completed: {
    label: "Partially Completed",
    className: "status-pending",
    icon: AlertTriangle,
  },

  partially_failed: {
    label: "Partially Failed",
    className: "status-failed",
    icon: AlertTriangle,
  },

  available: {
    label: "Available",
    className: "status-completed",
    icon: CheckCircle2,
  },

  unavailable: {
    label: "Unavailable",
    className: "status-failed",
    icon: XCircle,
  },

  unknown: {
    label: "Unknown",
    className:
      "inline-flex items-center gap-1.5 rounded-full bg-surface-hover px-2.5 py-1 text-xs font-medium text-muted",
    icon: CircleHelp,
  },
};

export default function StatusBadge({
  status = "unknown",
  showIcon = true,
  className = "",
}) {
  const normalizedStatus =
    String(status).trim().toLowerCase();

  const config =
    statusConfig[normalizedStatus] || statusConfig.unknown;

  const Icon = config.icon;

  return (
    <span
      className={`${config.className} ${className}`}
    >
      {showIcon && (
        <Icon
          size={14}
          aria-hidden="true"
          className={
            normalizedStatus === "running"
              ? "animate-spin"
              : ""
          }
        />
      )}

      {config.label}
    </span>
  );
}