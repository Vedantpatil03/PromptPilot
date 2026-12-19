import {
  useRef,
  useLayoutEffect,
} from "react";

import {
  Sparkles,
  Eraser,
  Lightbulb,
  Info,
  ArrowUpRight,
} from "lucide-react";

import Card from "../common/Card";

import { MAX_PROMPT_LENGTH } from "../../config/appConfig";


// ========================================
// TASK COMPOSER CONFIGURATION
// ========================================

const MIN_TEXTAREA_HEIGHT = 180;

const MAX_TEXTAREA_HEIGHT = 360;


// ========================================
// EXAMPLE TASK PROMPT
// ========================================

const EXAMPLE_PROMPT =
  "Analyze the uploaded sales dataset, " +
  "identify the top five products based on total sales, " +
  "generate a bar chart, and create a detailed PDF report " +
  "containing the numerical findings and generated chart.";


// ========================================
// PROMPT WRITING GUIDELINES
// ========================================

const promptTips = [

  "Clearly describe your expected outcome.",

  "Mention the required output format, such as PDF, chart, or text.",

  "Specify any analysis or visualization requirements.",

  "Attach relevant files when necessary.",

];


// ========================================
// TASK COMPOSER COMPONENT
// ========================================

export default function TaskComposer({
  value = "",
  onChange,
  onExecute,
  disabled = false,
  error = null,
}) {

  const textareaRef = useRef(null);


  // ========================================
  // PROMPT STATISTICS
  // ========================================

  const characterCount = value.length;

  const wordCount = value.trim()
    ? value.trim().split(/\s+/).length
    : 0;

  const isNearLimit =
    characterCount >= MAX_PROMPT_LENGTH * 0.9;


  // ========================================
  // AUTOMATIC TEXTAREA RESIZING
  // ========================================

  useLayoutEffect(() => {

    const textarea = textareaRef.current;

    if (!textarea) {
      return;
    }

    textarea.style.height = "auto";

    const contentHeight =
      textarea.scrollHeight;

    const nextHeight = Math.min(
      Math.max(
        contentHeight,
        MIN_TEXTAREA_HEIGHT
      ),
      MAX_TEXTAREA_HEIGHT
    );

    textarea.style.height =
      `${nextHeight}px`;

    textarea.style.overflowY =
      contentHeight > MAX_TEXTAREA_HEIGHT
        ? "auto"
        : "hidden";

  }, [value]);


  // ========================================
  // HANDLE PROMPT CHANGE
  // ========================================

  function handleChange(event) {

    if (disabled) {
      return;
    }

    const nextValue = event.target.value;

    if (
      nextValue.length > MAX_PROMPT_LENGTH
    ) {
      return;
    }

    onChange?.(nextValue);

  }


  // ========================================
  // CLEAR PROMPT
  // ========================================

  function handleClearPrompt() {

    if (disabled) {
      return;
    }

    onChange?.("");

    textareaRef.current?.focus();

  }


  // ========================================
  // LOAD EXAMPLE PROMPT
  // ========================================

  function handleExamplePrompt() {

    if (disabled) {
      return;
    }

    onChange?.(EXAMPLE_PROMPT);

    textareaRef.current?.focus();

  }


  // ========================================
  // KEYBOARD EXECUTION SHORTCUT
  // ========================================

  function handleKeyDown(event) {

    if (
      event.nativeEvent.isComposing ||
      event.keyCode === 229
    ) {
      return;
    }

    if (
      event.key === "Enter" &&
      (event.ctrlKey || event.metaKey)
    ) {

      event.preventDefault();

      if (
        !disabled &&
        value.trim() &&
        characterCount <= MAX_PROMPT_LENGTH &&
        typeof onExecute === "function"
      ) {

        onExecute();

      }

    }

  }


  // ========================================
  // TASK COMPOSER INTERFACE
  // ========================================

  return (
    <Card

      title="Describe Your Task"

      description="One prompt. Multiple agents. Intelligent execution."

      icon={Sparkles}

      className="border-primary-500/20"

    >

      <div className="space-y-4">


        {/* ================================
            PROMPT LABEL AND CLEAR BUTTON
        ================================ */}

        <div
          className="flex items-center
                     justify-between gap-3"
        >

          <label
            htmlFor="task-prompt-input"
            className="text-sm font-medium
                       text-foreground"
          >

            Task instructions

            <span
              className="ml-1 text-red-500"
              aria-hidden="true"
            >

              *

            </span>

          </label>


          <button

            type="button"

            onClick={handleClearPrompt}

            disabled={disabled || !value}

            className="inline-flex items-center
                       gap-1.5 rounded-lg
                       px-2 py-1.5 text-xs
                       font-medium text-muted
                       transition-colors
                       hover:bg-surface-hover
                       hover:text-foreground
                       focus-visible:outline-none
                       focus-visible:ring-2
                       focus-visible:ring-primary-500"

          >

            <Eraser
              size={15}
              aria-hidden="true"
            />

            Clear

          </button>

        </div>


        {/* ================================
            TASK PROMPT TEXTAREA
        ================================ */}

        <textarea

          ref={textareaRef}

          id="task-prompt-input"

          value={value}

          onChange={handleChange}

          onKeyDown={handleKeyDown}

          disabled={disabled}

          maxLength={MAX_PROMPT_LENGTH}

          aria-required="true"

          aria-invalid={Boolean(error)}

          aria-describedby={
            error
              ? "task-prompt-help task-prompt-error"
              : "task-prompt-help"
          }

          placeholder={
            "Describe your task in detail. " +
            "For example, analyze a sales dataset, " +
            "identify the top five products, " +
            "generate a bar chart, and create a PDF report..."
          }

          rows={6}

          className={`textarea-field block
                      w-full resize-none
                      leading-relaxed
                      ${
                        error
                          ? "!border-red-500"
                          : ""
                      }`}

          style={{
            minHeight: MIN_TEXTAREA_HEIGHT,
            maxHeight: MAX_TEXTAREA_HEIGHT,
          }}

        />


        {/* ================================
            PROMPT STATISTICS
        ================================ */}

        <div
          className="flex flex-wrap
                     items-center
                     justify-between gap-2"
        >

          <p className="text-xs text-muted">

            {wordCount.toLocaleString()}

            {" "}

            {wordCount === 1 ? "word" : "words"}

          </p>


          <p
            className={`text-xs tabular-nums
                        ${
                          isNearLimit
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-muted"
                        }`}
          >

            {characterCount.toLocaleString()}

            {" / "}

            {MAX_PROMPT_LENGTH.toLocaleString()}

            {" characters"}

          </p>

        </div>


        {/* ================================
            VALIDATION ERROR
        ================================ */}

        {error && (

          <div

            id="task-prompt-error"

            role="alert"

            className="flex items-start gap-2
                       rounded-xl
                       border border-red-500/20
                       bg-red-500/5
                       px-3 py-3"

          >

            <Info

              size={16}

              className="mt-0.5 shrink-0
                         text-red-500"

              aria-hidden="true"

            />

            <p
              className="text-xs leading-relaxed
                         text-red-600
                         dark:text-red-400"
            >

              {error}

            </p>

          </div>

        )}


        {/* ================================
            PROMPT WRITING GUIDELINES
        ================================ */}

        <div
          className="rounded-xl
                     border border-primary-500/20
                     bg-primary-500/5
                     p-4"
        >

          <div
            className="mb-3 flex
                       items-center gap-2"
          >

            <Lightbulb

              size={19}

              className="shrink-0
                         text-amber-500"

              aria-hidden="true"

            />

            <h3
              className="text-sm font-semibold
                         text-foreground"
            >

              Tips for better results

            </h3>

          </div>


          <ul
            className="space-y-2
                       text-xs leading-relaxed
                       text-muted"
          >

            {promptTips.map((tip) => (

              <li

                key={tip}

                className="flex
                           items-start gap-2"

              >

                <span
                  className="mt-1.5 h-1.5 w-1.5
                             shrink-0 rounded-full
                             bg-primary-500"
                  aria-hidden="true"
                />

                <span>

                  {tip}

                </span>

              </li>

            ))}

          </ul>

        </div>


        {/* ================================
            EXAMPLE PROMPT AND SHORTCUT
        ================================ */}

        <div
          className="flex flex-wrap
                     items-center
                     justify-between gap-3"
        >

          <button

            type="button"

            onClick={handleExamplePrompt}

            disabled={disabled}

            className="inline-flex
                       items-center gap-1.5
                       rounded-lg px-2 py-1.5
                       text-xs font-medium
                       text-primary-600
                       transition-colors
                       hover:bg-primary-500/10
                       focus-visible:outline-none
                       focus-visible:ring-2
                       focus-visible:ring-primary-500
                       dark:text-primary-400"

          >

            Try an example prompt

            <ArrowUpRight

              size={14}

              aria-hidden="true"

            />

          </button>


          <p

            id="task-prompt-help"

            className="text-xs text-muted"

          >

            Ctrl + Enter to execute

          </p>

        </div>


      </div>

    </Card>
  );
}
