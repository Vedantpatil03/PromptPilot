
import {
  HISTORY_PAGE_SIZE,
  filterHistoryTasks,
  sortHistoryTasks,
  paginateHistoryTasks,
  getHistoryStatistics,
} from "../utils/historyUtils";


// ========================================
// DEMONSTRATION SERVICE CONFIGURATION
// ========================================

const DEMO_REQUEST_DELAY = 700;

const DEMO_BASE_DATE = Date.parse(
  "2026-12-15T09:00:00.000Z"
);


// ========================================
// CREATE DEMONSTRATION FILE METADATA
// ========================================

function createDemoFile(
  fileName,
  fileType
) {
  return {
    file_name: fileName,

    file_type: fileType,

    file_size_bytes: 0,

    download_url: "",
  };
}


// ========================================
// CREATE DEMONSTRATION HISTORY RECORD
// ========================================

function createDemoHistoryTask({
  number,

  prompt,

  status,

  uploadedFile = null,

  completed = 0,

  failed = 0,

  pending = 0,

  duration = 2,

  files = [],
}) {
  const createdAt = new Date(
    DEMO_BASE_DATE -
    (number - 1) * 3 * 60 * 60 * 1000
  );

  const completedAt = new Date(
    createdAt.getTime() +
    duration * 1000
  );

  return {
    task_id: `demo-history-${String(
      number
    ).padStart(3, "0")}`,

    prompt,

    success: status === "completed",

    status,

    uploaded_file: uploadedFile,

    execution_summary: {
      total_steps:
        completed + failed + pending,

      completed_steps: completed,

      failed_steps: failed,

      pending_steps: pending,
    },

    generated_files: files,

    execution_time_seconds: duration,

    created_at:
      createdAt.toISOString(),

    completed_at:
      completedAt.toISOString(),
  };
}


// ========================================
// DEMONSTRATION TASK HISTORY
// ========================================

const DEMO_HISTORY_TASKS = [

  // Task 01

  createDemoHistoryTask({
    number: 1,

    prompt:
      "Analyze the uploaded sales dataset, identify the top five products, generate a bar chart and prepare a detailed PDF report.",

    status: "completed",

    uploadedFile: "sample_sales.csv",

    completed: 3,

    duration: 2.58,

    files: [
      createDemoFile(
        "sales_chart.png",
        "png"
      ),

      createDemoFile(
        "sales_analysis_report.pdf",
        "pdf"
      ),
    ],
  }),


  // Task 02

  createDemoHistoryTask({
    number: 2,

    prompt:
      "Research recent developments in artificial intelligence and prepare a structured summary of important findings.",

    status: "completed",

    completed: 2,

    duration: 4.32,
  }),


  // Task 03

  createDemoHistoryTask({
    number: 3,

    prompt:
      "Summarize the uploaded research paper and generate a PDF containing the key findings and limitations.",

    status: "partially_completed",

    uploadedFile: "research_paper.pdf",

    completed: 2,

    pending: 1,

    duration: 3.76,
  }),


  // Task 04

  createDemoHistoryTask({
    number: 4,

    prompt:
      "Generate a professional LinkedIn post announcing the completion of an artificial intelligence internship.",

    status: "completed",

    completed: 1,

    duration: 1.82,
  }),


  // Task 05

  createDemoHistoryTask({
    number: 5,

    prompt:
      "Analyze monthly sales performance and calculate the total revenue from the uploaded dataset.",

    status: "failed",

    uploadedFile: "monthly_sales.csv",

    failed: 1,

    pending: 1,

    duration: 1.25,
  }),


  // Task 06

  createDemoHistoryTask({
    number: 6,

    prompt:
      "Create a project checklist text file and verify that the generated file exists in the output directory.",

    status: "partially_failed",

    completed: 1,

    failed: 1,

    duration: 2.14,

    files: [
      createDemoFile(
        "project_checklist.txt",
        "txt"
      ),
    ],
  }),


  // Task 07

  createDemoHistoryTask({
    number: 7,

    prompt:
      "Compare cloud computing platforms and prepare a structured comparison of AWS, Azure and Google Cloud.",

    status: "completed",

    completed: 2,

    duration: 5.41,
  }),


  // Task 08

  createDemoHistoryTask({
    number: 8,

    prompt:
      "Inspect the uploaded Excel dataset and calculate descriptive statistics for numerical columns.",

    status: "completed",

    uploadedFile: "customer_data.xlsx",

    completed: 1,

    duration: 2.31,
  }),


  // Task 09

  createDemoHistoryTask({
    number: 9,

    prompt:
      "Extract important information from the uploaded PDF and prepare an executive summary.",

    status: "completed",

    uploadedFile: "project_report.pdf",

    completed: 2,

    duration: 3.12,
  }),


  // Task 10

  createDemoHistoryTask({
    number: 10,

    prompt:
      "Research applications of artificial intelligence in education and create a detailed PDF report.",

    status: "partially_completed",

    completed: 2,

    pending: 1,

    duration: 6.84,
  }),


  // Task 11

  createDemoHistoryTask({
    number: 11,

    prompt:
      "Generate a technical article explaining the role of multi-agent systems in modern software applications.",

    status: "completed",

    completed: 1,

    duration: 2.72,
  }),


  // Task 12

  createDemoHistoryTask({
    number: 12,

    prompt:
      "Extract text from the uploaded document and identify its major sections.",

    status: "failed",

    uploadedFile: "protected_document.pdf",

    failed: 1,

    duration: 0.92,
  }),


  // Task 13

  createDemoHistoryTask({
    number: 13,

    prompt:
      "Analyze product sales, generate a visualization and compile the results into a PDF report.",

    status: "partially_failed",

    uploadedFile: "product_sales.xlsx",

    completed: 2,

    failed: 1,

    duration: 4.68,

    files: [
      createDemoFile(
        "product_sales_chart.png",
        "png"
      ),
    ],
  }),


  // Task 14

  createDemoHistoryTask({
    number: 14,

    prompt:
      "Create a professional project executive summary describing the objectives and expected outcomes of an AI automation platform.",

    status: "completed",

    completed: 1,

    duration: 1.94,
  }),


  // Task 15

  createDemoHistoryTask({
    number: 15,

    prompt:
      "Create a project documentation checklist and save it as a text file.",

    status: "completed",

    completed: 1,

    duration: 1.36,

    files: [
      createDemoFile(
        "documentation_checklist.txt",
        "txt"
      ),
    ],
  }),


  // Task 16

  createDemoHistoryTask({
    number: 16,

    prompt:
      "Analyze the uploaded financial dataset and prepare a report containing statistical findings and visualizations.",

    status: "partially_completed",

    uploadedFile: "financial_data.csv",

    completed: 1,

    pending: 2,

    duration: 3.87,

    files: [
      createDemoFile(
        "financial_chart.png",
        "png"
      ),
    ],
  }),


  // Task 17

  createDemoHistoryTask({
    number: 17,

    prompt:
      "Calculate total sales by product from the uploaded dataset and identify the best-performing products.",

    status: "failed",

    uploadedFile: "invalid_sales.csv",

    failed: 1,

    duration: 0.76,
  }),


  // Task 18

  createDemoHistoryTask({
    number: 18,

    prompt:
      "Generate a PDF report explaining the benefits, architecture and applications of intelligent task automation.",

    status: "completed",

    completed: 2,

    duration: 3.46,

    files: [
      createDemoFile(
        "intelligent_automation.pdf",
        "pdf"
      ),
    ],
  }),
];


// ========================================
// CLONE DEMONSTRATION RECORDS
// ========================================

function cloneDemoData(data) {
  return JSON.parse(
    JSON.stringify(data)
  );
}


// ========================================
// ABORTABLE DEMONSTRATION DELAY
// ========================================

function waitForDemoResponse(
  milliseconds,
  signal
) {
  return new Promise(
    (resolve, reject) => {

      if (signal?.aborted) {
        reject(
          new DOMException(
            "Request aborted.",
            "AbortError"
          )
        );

        return;
      }

      let timeoutId;

      function cleanup() {
        clearTimeout(timeoutId);

        signal?.removeEventListener(
          "abort",
          handleAbort
        );
      }

      function handleAbort() {
        cleanup();

        reject(
          new DOMException(
            "Request aborted.",
            "AbortError"
          )
        );
      }

      timeoutId = setTimeout(() => {
        cleanup();
        resolve();
      }, milliseconds);

      signal?.addEventListener(
        "abort",
        handleAbort,
        { once: true }
      );
    }
  );
}


// ========================================
// GET ALL DEMONSTRATION HISTORY RECORDS
// ========================================

export function getDemoHistoryRecords() {
  return cloneDemoData(
    DEMO_HISTORY_TASKS
  );
}


// ========================================
// GET DEMONSTRATION HISTORY STATISTICS
// ========================================

export function getDemoHistoryStatistics() {
  return getHistoryStatistics(
    DEMO_HISTORY_TASKS
  );
}


// ========================================
// GET INDIVIDUAL DEMONSTRATION RECORD
// ========================================

export function getDemoHistoryRecord(taskId) {
  const task = DEMO_HISTORY_TASKS.find(
    (record) =>
      record.task_id === taskId
  );

  return task
    ? cloneDemoData(task)
    : null;
}


// ========================================
// GET PAGINATED DEMONSTRATION HISTORY
// ========================================

export async function getDemoTaskHistory(
  {
    page = 1,

    pageSize = HISTORY_PAGE_SIZE,

    status = "all",

    search = "",

    sort = "newest",
  } = {},

  {
    signal,

    simulateError = false,

    simulateEmpty = false,
  } = {}
) {
  // Simulate an asynchronous request.

  await waitForDemoResponse(
    DEMO_REQUEST_DELAY,
    signal
  );


  // Optional request error for UI testing.

  if (simulateError) {
    throw new Error(
      "Unable to retrieve demonstration task history. Please try again."
    );
  }


  // Optional empty dataset for UI testing.

  const records = simulateEmpty
    ? []
    : getDemoHistoryRecords();


  // Filter records before pagination.

  const filteredTasks =
    filterHistoryTasks(records, {
      search,
      status,
    });


  // Apply selected sorting option.

  const sortedTasks =
    sortHistoryTasks(
      filteredTasks,
      sort
    );


  // Return backend-compatible pagination.

  return paginateHistoryTasks(
    sortedTasks,
    {
      page,
      pageSize,
    }
  );
}
