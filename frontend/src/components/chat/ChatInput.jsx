import {
  useRef,
  useState,
  useLayoutEffect,
} from "react";

import {
  Send,
  Loader2,
  Info,
} from "lucide-react";


// ========================================
// CHAT INPUT CONFIGURATION
// ========================================

const MAX_MESSAGE_LENGTH = 10000;

const MIN_TEXTAREA_HEIGHT = 64;

const MAX_TEXTAREA_HEIGHT = 200;


// ========================================
// CHAT INPUT COMPONENT
// ========================================

export default function ChatInput({
  value = "",
  onChange,
  onSubmit,
  loading = false,
  disabled = false,
}) {

  const textareaRef = useRef(null);

  const submittingRef = useRef(false);

  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");


  // ========================================
  // DERIVED INPUT STATE
  // ========================================

  const characterCount = value.length;

  const isBusy = loading || submitting;

  const isDisabled = disabled || isBusy;

  const canSubmit =
    value.trim().length > 0 &&
    characterCount <= MAX_MESSAGE_LENGTH &&
    !isDisabled;


  // ========================================
  // AUTO-RESIZE TEXTAREA
  // ========================================

  useLayoutEffect(() => {

    const textarea = textareaRef.current;

    if (!textarea) {
      return;
    }

    textarea.style.height = "auto";

    const contentHeight = textarea.scrollHeight;

    const nextHeight = Math.min(
      Math.max(
        contentHeight,
        MIN_TEXTAREA_HEIGHT
      ),
      MAX_TEXTAREA_HEIGHT
    );

    textarea.style.height = `${nextHeight}px`;

    textarea.style.overflowY =
      contentHeight > MAX_TEXTAREA_HEIGHT
        ? "auto"
        : "hidden";

  }, [value]);


  // ========================================
  // HANDLE INPUT CHANGE
  // ========================================

  function handleChange(event) {

    const nextValue = event.target.value;

    if (nextValue.length > MAX_MESSAGE_LENGTH) {
      return;
    }

    setError("");

    onChange?.(nextValue);

  }


  // ========================================
  // HANDLE MESSAGE SUBMISSION
  // ========================================

  async function handleSubmit(event) {

    event?.preventDefault();

    if (isDisabled || submittingRef.current) {
      return;
    }

    const cleanMessage = value.trim();


    // Validate empty messages.

    if (!cleanMessage) {

      setError("Please enter a message.");

      return;
    }


    // Validate message length.

    if (characterCount > MAX_MESSAGE_LENGTH) {

      setError(
        "Message cannot exceed 10,000 characters."
      );

      return;
    }


    // Verify submission handler.

    if (typeof onSubmit !== "function") {

      setError(
        "Chat submission is not connected."
      );

      return;
    }


    // Prevent duplicate submissions.

    submittingRef.current = true;

    setSubmitting(true);

    setError("");


    try {

      await onSubmit(cleanMessage);

    } catch (submissionError) {

      setError(
        submissionError?.message ||
        "Unable to send your message. Please try again."
      );

    } finally {

      submittingRef.current = false;

      setSubmitting(false);

    }

  }


  // ========================================
  // HANDLE KEYBOARD SHORTCUTS
  // ========================================

  function handleKeyDown(event) {

    // Avoid submitting while composing text
    // using an input method editor.

    if (
      event.nativeEvent.isComposing ||
      event.keyCode === 229
    ) {
      return;
    }


    // Enter sends the message.
    // Shift + Enter creates a new line.

    if (
      event.key === "Enter" &&
      !event.shiftKey
    ) {

      event.preventDefault();

      if (canSubmit) {

        event.currentTarget.form?.requestSubmit();

      }

    }

  }


  // ========================================
  // CHAT INPUT INTERFACE
  // ========================================

  return (
    <div className="mx-auto w-full max-w-4xl">

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-border
                   bg-surface p-3 shadow-card
                   transition-colors
                   focus-within:border-primary-500/50
                   sm:p-4"
      >

        {/* ================================
            MESSAGE TEXTAREA
        ================================ */}

        <label
          htmlFor="chat-message-input"
          className="sr-only"
        >
          Message PromptPilot AI
        </label>

        <textarea
          ref={textareaRef}
          id="chat-message-input"
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          maxLength={MAX_MESSAGE_LENGTH}
          disabled={isDisabled}
          aria-describedby="chat-input-help"
          aria-invalid={Boolean(error)}
          placeholder="Ask PromptPilot anything..."
          rows={2}
          className="block w-full resize-none
                     border-none bg-transparent
                     px-2 py-2 text-sm
                     leading-relaxed text-foreground
                     outline-none
                     placeholder:text-muted
                     focus:outline-none
                     focus:ring-0
                     disabled:cursor-not-allowed
                     sm:text-base"
          style={{
            minHeight: MIN_TEXTAREA_HEIGHT,
            maxHeight: MAX_TEXTAREA_HEIGHT,
          }}
        />


        {/* ================================
            VALIDATION ERROR
        ================================ */}

        {error && (

          <div
            role="alert"
            className="mx-2 mt-2 rounded-lg
                       border border-red-500/20
                       bg-red-500/10 px-3 py-2
                       text-xs text-red-600
                       dark:text-red-400"
          >

            {error}

          </div>

        )}


        {/* ================================
            INPUT TOOLBAR
        ================================ */}

        <div
          className="mt-3 flex items-center
                     justify-between gap-3
                     border-t border-border
                     pt-3"
        >

          {/* Input Information */}

          <div className="min-w-0 space-y-1">

            <p
              id="chat-input-help"
              className="hidden text-xs
                         text-muted sm:block"
            >

              Enter to send · Shift + Enter for new line

            </p>


            {/* Character Counter */}

            <p
              className={`text-xs tabular-nums
                          ${
                            characterCount >=
                            MAX_MESSAGE_LENGTH * 0.9
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-muted"
                          }`}
            >

              {characterCount.toLocaleString()}

              {" / "}

              {MAX_MESSAGE_LENGTH.toLocaleString()}

            </p>

          </div>


          {/* ================================
              SEND MESSAGE BUTTON
          ================================ */}

          <button
            type="submit"
            disabled={!canSubmit}
            aria-label={
              isBusy
                ? "Waiting for AI response"
                : "Send message"
            }
            aria-busy={isBusy}
            className="btn-primary shrink-0
                       gap-2 !px-4 !py-2.5"
          >

            {isBusy ? (

              <>

                <Loader2
                  size={18}
                  className="animate-spin"
                  aria-hidden="true"
                />

                <span className="hidden sm:inline">

                  Sending...

                </span>

              </>

            ) : (

              <>

                <Send
                  size={18}
                  aria-hidden="true"
                />

                <span className="hidden sm:inline">

                  Send

                </span>

              </>

            )}

          </button>

        </div>

      </form>


      {/* ================================
          AI DISCLAIMER
      ================================ */}

      <div
        className="mt-3 flex items-center
                   justify-center gap-1.5
                   px-2"
      >

        <Info
          size={13}
          className="shrink-0 text-muted"
          aria-hidden="true"
        />

        <p
          className="text-center text-xs
                     leading-relaxed text-muted"
        >

          PromptPilot AI can make mistakes.
          Verify important information.

        </p>

      </div>

    </div>
  );
}