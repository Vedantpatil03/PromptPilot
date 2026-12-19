import { Layers } from "lucide-react";

import Card from "../common/Card";


// ========================================
// STAT CARD COLOR CONFIGURATION
// ========================================

const colorVariants = {
  primary: "bg-primary-500/10 text-primary-500",

  success:
    "bg-green-500/10 text-green-600 dark:text-green-400",

  purple:
    "bg-purple-500/10 text-purple-600 dark:text-purple-400",

  blue:
    "bg-blue-500/10 text-blue-600 dark:text-blue-400",

  warning:
    "bg-amber-500/10 text-amber-600 dark:text-amber-400",
};


// ========================================
// REUSABLE STATISTICS CARD
// ========================================

export default function StatCard({
  title,
  value = null,
  description = "",
  icon: Icon = Layers,
  variant = "primary",
  loading = false,
  className = "",
}) {
  const iconColor =
    colorVariants[variant] || colorVariants.primary;

  const displayValue =
    value === null || value === undefined
      ? "—"
      : typeof value === "number"
      ? value.toLocaleString()
      : value;

  return (
    <Card
      className={`h-full ${className}`}
      interactive
    >

      {/* Card Header */}

      <div className="flex items-start
                      justify-between gap-3">

        <p className="text-sm font-medium text-muted">
          {title}
        </p>

        <div
          className={`flex h-12 w-12 shrink-0
                      items-center justify-center
                      rounded-xl ${iconColor}`}
        >
          <Icon size={24} aria-hidden="true" />
        </div>

      </div>


      {/* Statistics Value */}

      <div className="mt-3" aria-busy={loading}>

        {loading ? (

          <div
            className="h-9 w-24 animate-pulse
                       rounded-lg bg-surface-hover"
            role="status"
          >
            <span className="sr-only">
              Loading {title}
            </span>
          </div>

        ) : (

          <p className="text-3xl font-bold
                        tracking-tight text-foreground">

            {displayValue}

          </p>

        )}

      </div>


      {/* Card Description */}

      {description && (

        <p className="mt-2 text-xs
                      leading-relaxed text-muted">

          {description}

        </p>

      )}

    </Card>
  );
}