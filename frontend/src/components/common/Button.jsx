
import { Loader2 } from "lucide-react";


// ========================================
// BUTTON VARIANTS
// ========================================

const variants = {

  primary: "btn-primary",

  secondary: "btn-secondary",

  danger: `
    inline-flex items-center justify-center
    gap-2 rounded-xl bg-red-600
    font-medium text-white
    transition-colors hover:bg-red-700
    focus-visible:outline-none
    focus-visible:ring-2
    focus-visible:ring-red-500
  `,

  ghost: `
    inline-flex items-center justify-center
    gap-2 rounded-xl font-medium text-muted
    transition-colors
    hover:bg-surface-hover
    hover:text-foreground
    focus-visible:outline-none
    focus-visible:ring-2
    focus-visible:ring-primary-500
  `,

};


// ========================================
// BUTTON SIZES
// ========================================

const sizes = {

  sm: "!px-3 !py-1.5 text-xs",

  md: "!px-4 !py-2.5 text-sm",

  lg: "!px-6 !py-3 text-base",

};


// ========================================
// REUSABLE BUTTON COMPONENT
// ========================================

export default function Button({

  children,

  variant = "primary",

  size = "md",

  loading = false,

  disabled = false,

  icon: Icon,

  fullWidth = false,

  className = "",

  type = "button",

  ...props

}) {

  const isDisabled = disabled || loading;

  const iconSize = size === "sm"
    ? 16
    : size === "lg"
    ? 20
    : 18;


  return (
    <button

      {...props}

      type={type}

      disabled={isDisabled}

      aria-busy={loading}

      className={[

        variants[variant] || variants.primary,

        sizes[size] || sizes.md,

        "min-w-0 max-w-full min-h-[32px]",

        "text-center break-words",

        "focus-visible:ring-offset-2",

        "focus-visible:ring-offset-background",

        "disabled:cursor-not-allowed",

        "disabled:opacity-50",

        fullWidth ? "w-full" : "",

        className,

      ].join(" ")}

    >

      {/* Loading indicator or button icon */}

      {loading ? (

        <Loader2

          size={iconSize}

          className="
            shrink-0 animate-spin
            motion-reduce:animate-none
          "

          aria-hidden="true"

        />

      ) : (

        Icon && (

          <Icon

            size={iconSize}

            className="shrink-0"

            aria-hidden="true"

          />

        )

      )}


      {/* Button content */}

      {children != null && (

        <span className="min-w-0 [overflow-wrap:anywhere]">

          {children}

        </span>

      )}


      {/* Accessible loading information */}

      {loading && (

        <span className="sr-only">

          Processing

        </span>

      )}

    </button>
  );

}
