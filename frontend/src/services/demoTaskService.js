import {
  validateTaskRequest,
} from "../utils/taskValidation";


// ========================================
// DEMONSTRATION CONFIGURATION
// ========================================

const DEMO_DELAY = 2500;


// ========================================
// ABORTABLE RESPONSE DELAY
// ========================================

function waitForResponse(
  milliseconds,
  signal
) {

  return new Promise((resolve, reject) => {

    if (signal?.aborted) {

      reject(
        new DOMException(
          "Request aborted",
          "AbortError"
        )
      );

      return;

    }

    let timer;

    function handleAbort() {

      clearTimeout(timer);

      signal?.removeEventListener(
        "abort",
        handleAbort
      );

      reject(
        new DOMException(
          "Request aborted",
          "AbortError"
        )
      );

    }

    timer = setTimeout(() => {

      signal?.removeEventListener(
        "abort",
        handleAbort
      );

      resolve();

    }, milliseconds);

    signal?.addEventListener(
      "abort",
      handleAbort,
      { once: true }
    );

  });

}


// ========================================
// GENERATE DEMONSTRATION TASK ID
// ========================================

function generateTaskId() {

  const id =
    globalThis.crypto?.randomUUID?.() ||
    `${Date.now()}-${Math.random()
      .toString(36)
      .slice(2)}`;

  return `demo-${id}`;

}


// ========================================
// SAMPLE REPORT CONTENT
// ========================================

const sampleReport = [

  "# Sales Analysis Demonstration",

  "",

  "**Demonstration only:** These figures come from a fixed sample dataset. Your uploaded file has not been analyzed.",

  "",

  "## Executive Summary",

  "",

  "The sample dataset contains seven product records with total sales of 595,000.",

  "",

  "## Top Five Products",

  "",

  "| Rank | Product | Total Sales |",

  "| --- | --- | ---: |",

  "| 1 | Mobile | 200,000 |",

  "| 2 | Laptop | 150,000 |",

  "| 3 | Tablet | 85,000 |",

  "| 4 | Monitor | 65,000 |",

  "| 5 | Printer | 55,000 |",

  "",

  "## Key Findings",

  "",

  "- Mobile is the highest-performing product.",

  "- Total sales of the top five products are 555,000.",

  "- The top five products contribute approximately 93.28% of total sample sales.",

  "- Average sales per product are 85,000.",

  "",

  "## Output Information",

  "",

  "The generated file entries below are simulated metadata. No actual PDF or chart has been created.",

].join("\n");


// ========================================
// SAMPLE GENERATED FILE METADATA
// ========================================

function createDemoChart() {

  return {

    file_name: "demo_top_products_chart.png",

    file_type: "png",

    file_size_bytes: 0,

    download_url: "",

  };

}


function createDemoPDF() {

  return {

    file_name: "demo_sales_analysis_report.pdf",

    file_type: "pdf",

    file_size_bytes: 0,

    download_url: "",

  };

}


// ========================================
// CREATE EXECUTION STEP
// ========================================

function createStep(
  stepNumber,
  agent,
  task,
  status = "completed",
  error = null
) {

  return {

    step_number: stepNumber,

    agent,

    task,

    execution_status: status,

    output:
      status === "completed"
        ? {
            success: true,
            demo: true,
            message:
              "Simulated agent execution completed.",
          }
        : null,

    error,

    message:
      status === "pending"
        ? "Simulated pending step."
        : null,

  };

}


// ========================================
// CREATE WORKFLOW RESPONSE
// ========================================

function createResponse({
  prompt,
  file,
  steps,
  status,
  finalResponse,
  generatedFiles = [],
  errors = [],
  duration,
}) {

  return {

    success: status === "completed",

    task_id: generateTaskId(),

    prompt,

    status,

    uploaded_file: file?.name || null,

    execution_plan: steps.map(
      (step) => ({
        agent: step.agent,
        task: step.task,
      })
    ),

    execution_results: steps,

    execution_summary: {

      total_steps: steps.length,

      completed_steps: steps.filter(
        (step) =>
          step.execution_status ===
          "completed"
      ).length,

      failed_steps: steps.filter(
        (step) =>
          step.execution_status ===
          "failed"
      ).length,

      pending_steps: steps.filter(
        (step) =>
          step.execution_status ===
          "pending"
      ).length,

    },

    final_response: finalResponse,

    generated_files: generatedFiles,

    errors,

    execution_time_seconds: duration,

  };

}


// ========================================
// DEMONSTRATION EXECUTION SERVICE
// ========================================

export async function executeDemoTask(
  {
    prompt = "",
    file = null,
  } = {},
  {
    signal,
  } = {}
) {

  // Validate the incoming request.

  const validation =
    validateTaskRequest({
      prompt,
      file,
    });

  if (!validation.valid) {

    throw new Error(

      validation.errors.prompt ||
      validation.errors.file ||
      "Invalid task request."

    );

  }


  const cleanPrompt =
    validation.data.prompt;

  const scenario =
    cleanPrompt.toLowerCase();

  const startTime =
    performance.now();


  // Simulate request waiting time.

  await waitForResponse(
    DEMO_DELAY,
    signal
  );


  const duration = Number(
    (
      (performance.now() - startTime) /
      1000
    ).toFixed(2)
  );


  // ========================================
  // REQUEST ERROR SCENARIO
  // ========================================

  if (scenario === "test error") {

    throw new Error(

      "This is a simulated task request failure. " +
      "The error handling and retry controls are working."

    );

  }


  // ========================================
  // FAILED WORKFLOW SCENARIO
  // ========================================

  if (scenario === "test failed") {

    return createResponse({

      prompt: cleanPrompt,

      file,

      status: "failed",

      steps: [

        createStep(
          1,
          "data_analysis",
          "Process the sample dataset.",
          "failed",
          "Simulated dataset processing failure."
        ),

      ],

      finalResponse:
        "## Workflow Failed\n\n" +
        "The demonstration workflow could not complete. " +
        "Review the execution errors.",

      errors: [
        "Simulated Data Analysis Agent failure.",
      ],

      duration,

    });

  }


  // ========================================
  // PARTIAL WORKFLOW SCENARIOS
  // ========================================

  if (
    scenario === "test partial" ||
    scenario === "test pending"
  ) {

    const isPending =
      scenario === "test pending";

    return createResponse({

      prompt: cleanPrompt,

      file,

      status: isPending
        ? "partially_completed"
        : "partially_failed",

      steps: [

        createStep(
          1,
          "data_analysis",
          "Analyze the fixed sample dataset."
        ),

        createStep(
          2,
          "content",
          "Prepare a sample analysis report."
        ),

        createStep(
          3,
          "document",
          "Generate the sample PDF report.",
          isPending
            ? "pending"
            : "failed",
          isPending
            ? null
            : "Simulated PDF generation failure."
        ),

      ],

      finalResponse:
        sampleReport +
        "\n\n## Workflow Status\n\n" +
        (
          isPending
            ? "The simulated PDF generation step remains pending."
            : "The simulated PDF generation step failed."
        ),

      generatedFiles: [
        createDemoChart(),
      ],

      errors: isPending
        ? []
        : [
            "Simulated Document Agent failure: PDF generation could not complete.",
          ],

      duration,

    });

  }


  // ========================================
  // SUCCESSFUL SAMPLE REPORT SCENARIO
  // ========================================

  if (scenario === "test report") {

    return createResponse({

      prompt: cleanPrompt,

      file,

      status: "completed",

      steps: [

        createStep(
          1,
          "data_analysis",
          "Analyze the fixed sample sales dataset."
        ),

        createStep(
          2,
          "content",
          "Prepare a structured sample report."
        ),

        createStep(
          3,
          "document",
          "Simulate PDF report generation."
        ),

      ],

      finalResponse: sampleReport,

      generatedFiles: [

        createDemoChart(),

        createDemoPDF(),

      ],

      duration,

    });

  }


  // ========================================
  // DEFAULT DEMONSTRATION RESPONSE
  // ========================================

  const finalResponse = [

    "# Task Execution Demonstration",

    "",

    "**Frontend demonstration mode**",

    "",

    "Your task request has been received successfully.",

    "",

    "## Request Information",

    "",

    `- Attachment: ${file ? "Selected" : "Not attached"}`,

    `- Prompt length: ${cleanPrompt.length} characters`,

    "",

    "## Demonstration Workflow",

    "",

    "1. Task instructions validated.",

    "2. Sample agent execution simulated.",

    "3. Demonstration response returned.",

    "",

    "## Available Test Scenarios",

    "",

    "| Test prompt | Expected result |",

    "| --- | --- |",

    "| `test report` | Sample report and file metadata |",

    "| `test partial` | Partially failed workflow |",

    "| `test pending` | Partially completed workflow |",

    "| `test failed` | Failed workflow |",

    "| `test error` | Request error and retry |",

    "",

    "Actual AI planning, file analysis and automated agent execution will be enabled during backend integration.",

  ].join("\n");


  return createResponse({

    prompt: cleanPrompt,

    file,

    status: "completed",

    steps: [

      createStep(
        1,
        "content",
        "Return a demonstration response."
      ),

    ],

    finalResponse,

    duration,

  });

}