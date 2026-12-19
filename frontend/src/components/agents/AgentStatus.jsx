
import {

  CheckCircle2,

  XCircle,

  Loader2,

  CircleHelp,

  ShieldCheck,

} from "lucide-react";


// ========================================
// AGENT STATUS CONFIGURATION
// ========================================

const AGENT_STATUS_CONFIG = {

  configured: {

    label: "Configured",

    icon: ShieldCheck,

    color:
      "text-indigo-600 dark:text-indigo-400",

    background:
      "bg-indigo-500/10",

    border:
      "border-indigo-500/20",

    description:
      "This agent is registered in the local agent catalog. Live service health has not been verified.",

  },


  available: {

    label: "Available",

    icon: CheckCircle2,

    color:
      "text-green-600 dark:text-green-400",

    background:
      "bg-green-500/10",

    border:
      "border-green-500/20",

    description:
      "The backend agent catalog reports this agent as available. This does not guarantee successful execution or live service health.",

  },


  unavailable: {

    label: "Unavailable",

    icon: XCircle,

    color:
      "text-red-600 dark:text-red-400",

    background:
      "bg-red-500/10",

    border:
      "border-red-500/20",

    description:
      "The backend agent catalog reports this agent as unavailable.",

  },


  checking: {

    label: "Checking",

    icon: Loader2,

    color:
      "text-blue-600 dark:text-blue-400",

    background:
      "bg-blue-500/10",

    border:
      "border-blue-500/20",

    description:
      "Agent availability information is being requested.",

  },


  unknown: {

    label: "Unknown",

    icon: CircleHelp,

    color:
      "text-muted",

    background:
      "bg-surface-hover",

    border:
      "border-border",

    description:
      "Agent availability information is not currently available.",

  },

};


// ========================================
// STATUS SIZE CONFIGURATION
// ========================================

const SIZE_CONFIG = {

  sm: {

    container:
      "gap-1 px-2 py-1 text-xs",

    iconSize: 13,

  },


  md: {

    container:
      "gap-1.5 px-2.5 py-1.5 text-xs",

    iconSize: 15,

  },


  lg: {

    container:
      "gap-2 px-3 py-2 text-sm",

    iconSize: 17,

  },

};


// ========================================
// NORMALIZE AGENT STATUS
// ========================================

export function normalizeAgentStatus(status) {

  if (typeof status !== "string") {

    return "unknown";

  }


  const normalizedStatus = status

    .trim()

    .toLowerCase();


  if (

    Object.prototype.hasOwnProperty.call(

      AGENT_STATUS_CONFIG,

      normalizedStatus

    )

  ) {

    return normalizedStatus;

  }


  return "unknown";

}


// ========================================
// GET AGENT STATUS CONFIGURATION
// ========================================

export function getAgentStatusConfig(status) {

  const normalizedStatus =

    normalizeAgentStatus(status);


  return AGENT_STATUS_CONFIG[
    normalizedStatus
  ];

}


// ========================================
// GET AGENT STATUS LABEL
// ========================================

export function getAgentStatusLabel(status) {

  return getAgentStatusConfig(status).label;

}


// ========================================
// MAIN AGENT STATUS COMPONENT
// ========================================

export default function AgentStatus({

  status = "configured",

  size = "md",

  showIcon = true,

  showDescription = false,

  className = "",

}) {


  // ========================================
  // NORMALIZE STATUS INFORMATION
  // ========================================

  const normalizedStatus =

    normalizeAgentStatus(status);


  const config =

    getAgentStatusConfig(normalizedStatus);


  const sizeConfig =

    Object.prototype.hasOwnProperty.call(

      SIZE_CONFIG,

      size

    )

      ? SIZE_CONFIG[size]

      : SIZE_CONFIG.md;


  const StatusIcon = config.icon;


  const isChecking =

    normalizedStatus === "checking";


  // ========================================
  // STATUS INDICATOR
  // ========================================

  const statusIndicator = (

    <span

      title={config.description}

      className={`inline-flex max-w-full
                  w-fit items-center
                  rounded-lg border
                  font-medium
                  ${config.color}
                  ${config.background}
                  ${config.border}
                  ${sizeConfig.container}`}

    >


      {/* Status Icon */}

      {showIcon && (

        <StatusIcon

          size={sizeConfig.iconSize}

          className={`shrink-0
            ${
              isChecking

                ? "motion-safe:animate-spin"

                : ""
            }
          `}

          aria-hidden="true"

        />

      )}


      {/* Status Label */}

      <span className="break-words">

        {config.label}

      </span>

    </span>

  );


  // ========================================
  // AGENT STATUS INTERFACE
  // ========================================

  return (

    <span

      className={`inline-flex max-w-full
                  min-w-0 flex-col
                  items-start gap-2
                  ${className}`}

    >


      {/* Status Badge */}

      {statusIndicator}


      {/* Optional Status Description */}

      {showDescription && (

        <span

          className="text-xs
                     leading-relaxed
                     text-muted"

        >

          {config.description}

        </span>

      )}

    </span>

  );

}
