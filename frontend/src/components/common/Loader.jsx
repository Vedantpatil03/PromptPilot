import { Loader2 } from "lucide-react";

const sizes = {
  sm: 18,
  md: 28,
  lg: 40,
  xl: 52,
};

export default function Loader({
  message = "Loading...",
  size = "md",
  fullScreen = false,
  className = "",
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={[
        "flex flex-col items-center justify-center gap-3",
        fullScreen ? "min-h-screen bg-background" : "py-8",
        className,
      ].join(" ")}
    >
      <Loader2
        size={sizes[size] || sizes.md}
        className="animate-spin text-primary-500"
        aria-hidden="true"
      />

      {message && (
        <p className="text-sm font-medium text-muted">
          {message}
        </p>
      )}

      {!message && (
        <span className="sr-only">Loading</span>
      )}
    </div>
  );
}