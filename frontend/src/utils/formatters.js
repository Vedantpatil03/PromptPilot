// ========================================
// FORMAT DATE
// ========================================

export function formatDate(value) {

  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {

    return "Not available";

  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {

    return "Invalid date";

  }

  return new Intl.DateTimeFormat(
    "en-IN",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  ).format(date);

}


// ========================================
// FORMAT DATE AND TIME
// ========================================

export function formatDateTime(value) {

  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {

    return "Not available";

  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {

    return "Invalid date";

  }

  return new Intl.DateTimeFormat(
    "en-IN",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }
  ).format(date);

}


// ========================================
// FORMAT EXECUTION DURATION
// ========================================

export function formatDuration(seconds) {

  if (
    !Number.isFinite(seconds) ||
    seconds < 0
  ) {

    return "Not available";

  }

  if (seconds < 60) {

    return `${seconds.toFixed(2)} s`;

  }

  const totalSeconds =
    Math.floor(seconds);

  const hours =
    Math.floor(totalSeconds / 3600);

  const minutes =
    Math.floor(
      (totalSeconds % 3600) / 60
    );

  const remainingSeconds =
    totalSeconds % 60;


  if (hours > 0) {

    return (
      `${hours}h ` +
      `${minutes}m ` +
      `${remainingSeconds}s`
    );

  }

  return (
    `${minutes}m ` +
    `${remainingSeconds}s`
  );

}


// ========================================
// FORMAT ELAPSED TIMER
// ========================================

export function formatElapsedTime(
  seconds = 0
) {

  const safeSeconds =
    Number.isFinite(seconds)

      ? Math.max(
          0,
          Math.floor(seconds)
        )

      : 0;


  const hours =
    Math.floor(safeSeconds / 3600);

  const minutes =
    Math.floor(
      (safeSeconds % 3600) / 60
    );

  const remainingSeconds =
    safeSeconds % 60;


  const minuteText =
    String(minutes).padStart(2, "0");

  const secondText =
    String(remainingSeconds)
      .padStart(2, "0");


  if (hours > 0) {

    return (
      String(hours).padStart(2, "0") +
      ":" +
      minuteText +
      ":" +
      secondText
    );

  }

  return `${minuteText}:${secondText}`;

}


// ========================================
// FORMAT PERCENTAGE
// ========================================

export function formatPercentage(
  value,
  decimalPlaces = 0
) {

  if (!Number.isFinite(value)) {

    return "Not available";

  }

  const precision =
    Number.isInteger(decimalPlaces)

      ? Math.min(
          4,
          Math.max(0, decimalPlaces)
        )

      : 0;

  return `${value.toFixed(precision)}%`;

}


// ========================================
// FORMAT NUMERICAL VALUE
// ========================================

export function formatNumber(value) {

  if (!Number.isFinite(value)) {

    return "Not available";

  }

  return new Intl.NumberFormat(
    "en-IN",
    {
      maximumFractionDigits: 2,
    }
  ).format(value);

}


// ========================================
// FORMAT WORKFLOW STATUS
// ========================================

export function formatStatus(status) {

  if (
    typeof status !== "string" ||
    !status.trim()
  ) {

    return "Unknown";

  }

  return status

    .trim()

    .toLowerCase()

    .replace(/_/g, " ")

    .replace(
      /\b\w/g,
      (character) =>
        character.toUpperCase()
    );

}