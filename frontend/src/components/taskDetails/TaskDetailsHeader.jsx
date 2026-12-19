
import {
  ArrowLeft,
  RefreshCw,
  Info,
  Loader2,
} from "lucide-react";

import { Link } from "react-router-dom";

import Button from "../common/Button";


// ========================================
// TASK DETAILS HEADER
// ========================================

export default function TaskDetailsHeader({
  isLoading = false,
  isRefreshing = false,
  canRefresh = false,
  demoMode = true,
  onRefresh,
  className = "",
}) {

  const isBusy =
    isLoading || isRefreshing;


  const refreshDisabled =

    isBusy ||

    !canRefresh ||

    typeof onRefresh !== "function";


  return (

    <div className={`space-y-5 ${className}`}>

      {/* ==================================
          BACK NAVIGATION
      ================================== */}

      <div>

        <Link
          to="/history"
          className="btn-secondary inline-flex items-center gap-2"
        >

          <ArrowLeft size={18} />

          Back to History

        </Link>

      </div>


      {/* ==================================
          PAGE HEADING
      ================================== */}

      <div
        className="
          flex flex-col gap-4
          sm:flex-row
          sm:items-center
          sm:justify-between
        "
      >

        <div className="min-w-0">

          <h1 className="page-title">

            Task Details

          </h1>

          <p className="page-description">

            Review historical task execution,
            agent outcomes and generated results.

          </p>

        </div>


        {/* REFRESH BUTTON */}

        <Button
          variant="secondary"
          icon={RefreshCw}
          loading={isRefreshing}
          disabled={refreshDisabled}
          onClick={onRefresh}
          className="w-full sm:w-auto shrink-0"
        >

          {isRefreshing
            ? "Refreshing..."
            : "Refresh Details"}

        </Button>

      </div>


      {/* ==================================
          DEMONSTRATION MODE NOTICE
      ================================== */}

      {demoMode && (

        <div
          className="
            flex items-start gap-3
            rounded-xl
            border border-amber-500/20
            bg-amber-500/10
            p-4
          "
        >

          <Info
            size={20}
            className="
              mt-0.5 shrink-0
              text-amber-600
              dark:text-amber-400
            "
          />

          <div className="min-w-0 space-y-1">

            <h2
              className="
                text-sm font-semibold
                text-amber-700
                dark:text-amber-300
              "
            >

              Demonstration Task Details

            </h2>

            <p className="text-sm text-muted">

              This page displays sample historical
              task records for frontend testing.
              Actual stored task details will be
              available after backend integration.

            </p>

          </div>

        </div>

      )}


      {/* ==================================
          REFRESH STATUS
      ================================== */}

      {isRefreshing && (

        <div
          role="status"
          aria-live="polite"
          className="
            flex items-center gap-2
            rounded-lg
            border border-primary-500/20
            bg-primary-500/10
            px-4 py-3
            text-sm
            text-primary-600
            dark:text-primary-400
          "
        >

          <Loader2
            size={16}
            className="motion-safe:animate-spin shrink-0"
          />

          Refreshing task information.
          Previously retrieved details remain visible.

        </div>

      )}

    </div>

  );

}
