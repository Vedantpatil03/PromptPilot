// ========================================
// TEMPORARY CHAT DEMONSTRATION SERVICE
// ========================================

// This service does not call FastAPI or Groq.
// It is used only for frontend verification.

const RESPONSE_DELAY = 1200;


// ========================================
// ABORTABLE RESPONSE DELAY
// ========================================

function waitForResponse(milliseconds, signal) {

  return new Promise((resolve, reject) => {

    if (signal?.aborted) {

      reject(
        new DOMException(
          "Request cancelled.",
          "AbortError"
        )
      );

      return;
    }


    function handleAbort() {

      clearTimeout(timer);

      signal?.removeEventListener(
        "abort",
        handleAbort
      );

      reject(
        new DOMException(
          "Request cancelled.",
          "AbortError"
        )
      );

    }


    const timer = setTimeout(() => {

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
// DEMONSTRATION CHAT RESPONSE
// ========================================

export async function sendDemoMessage(
  { prompt },
  { signal } = {}
) {

  if (
    typeof prompt !== "string" ||
    !prompt.trim()
  ) {

    throw new Error(
      "Please enter a valid message."
    );

  }


  const cleanPrompt = prompt.trim();


  // Simulate AI response generation time.

  await waitForResponse(
    RESPONSE_DELAY,
    signal
  );


  // ========================================
  // SIMULATE REQUEST FAILURE
  // ========================================

  if (
    cleanPrompt.toLowerCase() ===
    "test error"
  ) {

    throw new Error(
      "This is a simulated request failure. " +
      "The error handling and retry controls are working."
    );

  }


  // ========================================
  // MARKDOWN RENDERING TEST
  // ========================================

  if (
    cleanPrompt.toLowerCase() ===
    "test markdown"
  ) {

    return {

      success: true,

      prompt: cleanPrompt,

      agent: "PromptPilot AI",

      response: [
        "# PromptPilot Markdown Demonstration",

        "",
        "This is a **demonstration response**, not an AI-generated answer.",

        "",
        "## Supported Formatting",

        "",
        "- Bold and italic text",
        "- Ordered and unordered lists",
        "- Markdown tables",
        "- Inline code",
        "- Multiline code blocks",

        "",
        "## Agent Overview",

        "",
        "| Agent | Responsibility |",
        "| --- | --- |",
        "| Planning | Workflow planning |",
        "| Research | Information retrieval |",
        "| Content | Content generation |",
        "| Document | PDF processing |",
        "| Data Analysis | Dataset analysis |",
        "| Automation | File operations |",

        "",
        "## Python Example",

        "",
        "```python",
        "def greet(name):",
        '    return f"Hello, {name}!"',
        "",
        'print(greet("PromptPilot"))',
        "```",

        "",
        "Use `print()` to display the output.",

        "",
        "> This response verifies Markdown rendering.",

        "",
        "[FastAPI Documentation](https://fastapi.tiangolo.com/)",

        "",
        "---",

        "",
        "**Markdown demonstration completed.**",

      ].join("\n"),

    };

  }


  // ========================================
  // DEFAULT DEMONSTRATION RESPONSE
  // ========================================

  return {

    success: true,

    prompt: cleanPrompt,

    agent: "PromptPilot AI",

    response: [
      "## Demonstration Response",

      "",
      "Your message has been received successfully.",

      "",
      "PromptPilot is currently running in **frontend demonstration mode**.",

      "",
      "### Interface capabilities",

      "",
      "- Conversation message rendering",
      "- Markdown formatting",
      "- Response loading indicators",
      "- Message copying",
      "- Conversation state management",

      "",
      "### Try these verification commands",

      "",
      "| Command | Purpose |",
      "| --- | --- |",
      "| `test markdown` | Verify formatted responses |",
      "| `test error` | Verify error handling and retry |",

      "",
      "Actual AI-generated responses will become available after FastAPI and Groq integration.",

    ].join("\n"),

  };

}