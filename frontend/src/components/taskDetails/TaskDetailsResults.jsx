
import {
  FileText,
  FileOutput,
  Info,
  CircleAlert,
  MessageSquare,
} from "lucide-react";


// ========================================
// REUSABLE COMPONENTS
// ========================================

import Card from "../common/Card";

import ResultViewer from "../results/ResultViewer";


// ========================================
// UTILITIES
// ========================================

import {
  isValidTaskDetails,
  getTaskDetailsAvailability,
} from "../../utils/taskDetailsUtils";

import {
  formatNumber,
} from "../../utils/formatters";


// ========================================
// FINAL RESPONSE UNAVAILABLE
// ========================================

function ResultsUnavailable({
  task,
}) {

  const generatedFileCount =
    task.generated_files.length;


  return (

    <Card>

      <section className="space-y-5">

        {/* SECTION HEADING */}

        <div className="flex items-center gap-3">

          <div
            className="
              flex h-11 w-11 shrink-0
              items-center justify-center
              rounded-xl
              bg-primary-500/10
              text-primary-500
            "
          >

            <FileText size={22} />

          </div>

          <div className="min-w-0">

            <h2 className="text-lg font-semibold">

              Final Response and Results

            </h2>

            <p className="text-xs text-muted">

              Consolidated historical task output

            </p>

          </div>

        </div>


        {/* RESPONSE UNAVAILABLE STATE */}

        <div
          className="
            flex flex-col items-center
            gap-4 rounded-xl
            border border-dashed border-border
            bg-background
            px-4 py-8
            text-center
          "
        >

          <div
            className="
              flex h-14 w-14
              items-center justify-center
              rounded-2xl
              bg-primary-500/10
              text-primary-500
            "
          >

            <MessageSquare size={28} />

          </div>


          <div className="max-w-lg space-y-2">

            <h3 className="font-semibold">

              Final Response Unavailable

            </h3>

            <p className="text-sm leading-relaxed text-muted">

              The consolidated AI-generated response
              is not included in this summary-only
              historical record.

            </p>

          </div>

        </div>


        {/* GENERATED FILE RECORD COUNT */}

        <div
          className="
            flex items-start gap-3
            rounded-xl
            border border-border
            bg-background p-4
          "
        >

          <div
            className="
              flex h-10 w-10 shrink-0
              items-center justify-center
              rounded-lg
              bg-primary-500/10
              text-primary-500
            "
          >

            <FileOutput size={20} />

          </div>


          <div className="min-w-0 space-y-1">

            <p className="text-sm font-medium">

              Generated File Records

            </p>

            <p className="text-xl font-semibold">

              {formatNumber(generatedFileCount)}

            </p>

            <p className="text-xs text-muted">

              {generatedFileCount > 0

                ? "Generated file metadata is available in this historical record."

                : "No generated file records are associated with this task."}

            </p>

          </div>

        </div>


        {/* AVAILABILITY NOTICE */}

        <div
          className="
            flex items-start gap-2
            rounded-lg
            bg-primary-500/5
            p-3
          "
        >

          <Info
            size={17}
            className="
              mt-0.5 shrink-0
              text-primary-500
            "
          />

          <p className="text-xs leading-relaxed text-muted">

            A missing final response does not establish
            that the original task produced no output.
            Complete execution records are required
            to display the recorded response and
            individual execution results.

          </p>

        </div>

      </section>

    </Card>

  );

}


// ========================================
// TASK DETAILS RESULTS COMPONENT
// ========================================

export default function TaskDetailsResults({
  task = null,
  demoMode = true,
  className = "",
}) {

  // ======================================
  // VALIDATE HISTORICAL TASK
  // ======================================

  if (!isValidTaskDetails(task)) {

    return (

      <Card className={className}>

        <div
          role="status"
          className="flex items-start gap-3"
        >

          <CircleAlert
            size={22}
            className="shrink-0 text-amber-500"
          />

          <div className="space-y-1">

            <h2 className="font-semibold">

              Task Results Unavailable

            </h2>

            <p className="text-sm text-muted">

              Valid historical task results could
              not be retrieved.

            </p>

          </div>

        </div>

      </Card>

    );

  }


  // ======================================
  // CHECK DETAILS AVAILABILITY
  // ======================================

  const availability =
    getTaskDetailsAvailability(task);


  // ======================================
  // SUMMARY-ONLY HISTORICAL RECORD
  // ======================================

  if (!availability.hasFullDetails) {

    return (

      <div className={`min-w-0 ${className}`}>

        <ResultsUnavailable task={task} />

      </div>

    );

  }


  // ======================================
  // DETERMINE SAFE DEMONSTRATION MODE
  // ======================================

  const isDemoRecord =

    demoMode ||

    task.task_id.startsWith("demo-history-");


  // ======================================
  // FULL HISTORICAL RESULTS
  // ======================================

  return (

    <section
      className={`min-w-0 space-y-4 ${className}`}
      aria-label="Historical task results"
    >

      {/* MISSING FINAL RESPONSE NOTICE */}

      {!availability.hasFinalResponse && (

        <div
          className="
            flex items-start gap-3
            rounded-xl
            border border-border
            bg-surface p-4
          "
        >

          <Info
            size={20}
            className="shrink-0 text-primary-500"
          />

          <div className="space-y-1">

            <h3 className="text-sm font-medium">

              No Final Response Recorded

            </h3>

            <p className="text-xs text-muted">

              This execution record does not contain
              a non-empty consolidated response.
              Other recorded results may still
              be available.

            </p>

          </div>

        </div>

      )}


      {/* REUSE EXISTING RESULT VIEWER */}

      <ResultViewer
        result={task}
        demoMode={isDemoRecord}
      />

    </section>

  );

}
