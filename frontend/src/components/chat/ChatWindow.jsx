import {
  useRef,
  useState,
  useEffect,
  useCallback,
} from "react";

import {
  ArrowDown,
  CircleAlert,
  RefreshCw,
} from "lucide-react";


// ========================================
// CHAT COMPONENT IMPORTS
// ========================================

import ChatWelcome from "./ChatWelcome";
import MessageBubble from "./MessageBubble";
import TypingIndicator from "./TypingIndicator";

import Button from "../common/Button";


// ========================================
// CHAT WINDOW CONFIGURATION
// ========================================

const SCROLL_THRESHOLD = 100;


// ========================================
// CHAT WINDOW COMPONENT
// ========================================

export default function ChatWindow({
  messages = [],
  loading = false,
  error = null,
  onRetry,
  onSelectPrompt,
}) {

  const scrollContainerRef = useRef(null);

  const shouldAutoScrollRef = useRef(true);

  const [showScrollButton, setShowScrollButton] =
    useState(false);


  // ========================================
  // NORMALIZE MESSAGE COLLECTION
  // ========================================

  const chatMessages = Array.isArray(messages)
    ? messages
    : [];

  const hasMessages = chatMessages.length > 0;


  // ========================================
  // NORMALIZE ERROR MESSAGE
  // ========================================

  const errorMessage = error
    ? typeof error === "string"
      ? error
      : error.message ||
        "Unable to generate a response. Please try again."
    : "";


  // ========================================
  // SCROLL TO BOTTOM
  // ========================================

  const scrollToBottom = useCallback(
    (behavior = "smooth") => {

      const container = scrollContainerRef.current;

      if (!container) {
        return;
      }

      const prefersReducedMotion =
        window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches;

      container.scrollTo({
        top: container.scrollHeight,
        behavior: prefersReducedMotion
          ? "auto"
          : behavior,
      });

    },
    []
  );


  // ========================================
  // HANDLE MANUAL SCROLLING
  // ========================================

  const handleScroll = useCallback(() => {

    const container = scrollContainerRef.current;

    if (!container) {
      return;
    }

    const distanceFromBottom =
      container.scrollHeight -
      container.scrollTop -
      container.clientHeight;

    const isNearBottom =
      distanceFromBottom <= SCROLL_THRESHOLD;

    shouldAutoScrollRef.current = isNearBottom;

    setShowScrollButton(
      hasMessages && !isNearBottom
    );

  }, [hasMessages]);


  // ========================================
  // AUTOMATIC CONVERSATION SCROLLING
  // ========================================

  useEffect(() => {

    // Reset scroll state for a new conversation.

    if (!hasMessages && !loading) {

      shouldAutoScrollRef.current = true;

      setShowScrollButton(false);

      scrollToBottom("auto");

      return;
    }


    // Automatically scroll only when the user
    // is already near the bottom.

    if (shouldAutoScrollRef.current) {

      scrollToBottom("auto");

    }

    handleScroll();

  }, [
    messages,
    hasMessages,
    loading,
    errorMessage,
    scrollToBottom,
    handleScroll,
  ]);


  // ========================================
  // HANDLE CONTAINER RESIZING
  // ========================================

  useEffect(() => {

    const container = scrollContainerRef.current;

    if (
      !container ||
      typeof ResizeObserver === "undefined"
    ) {
      return;
    }

    const observer = new ResizeObserver(() => {

      if (
        hasMessages &&
        shouldAutoScrollRef.current
      ) {

        scrollToBottom("auto");

      }

      handleScroll();

    });

    observer.observe(container);

    return () => {

      observer.disconnect();

    };

  }, [
    hasMessages,
    scrollToBottom,
    handleScroll,
  ]);


  // ========================================
  // HANDLE SCROLL BUTTON
  // ========================================

  function handleScrollToLatest() {

    shouldAutoScrollRef.current = true;

    scrollToBottom("smooth");

  }


  // ========================================
  // CHAT WINDOW INTERFACE
  // ========================================

  return (
    <div
      className="relative flex min-h-0
                 min-w-0 flex-1 flex-col"
    >

      {/* ================================
          SCROLLABLE CHAT CONTAINER
      ================================ */}

      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        role="region"
        aria-label="Chat conversation"
        tabIndex={0}
        className="min-h-0 flex-1
                   overflow-y-auto
                   overflow-x-hidden
                   focus-visible:outline-none
                   focus-visible:ring-2
                   focus-visible:ring-inset
                   focus-visible:ring-primary-500"
      >

        {/* ================================
            EMPTY CONVERSATION
        ================================ */}

        {!hasMessages && !loading && (

          <ChatWelcome
            onSelectPrompt={onSelectPrompt}
            disabled={loading}
          />

        )}


        {/* ================================
            CONVERSATION CONTENT
        ================================ */}

        {(hasMessages || loading || errorMessage) && (

          <div
            className="mx-auto w-full
                       max-w-4xl space-y-6
                       px-3 py-6
                       sm:px-5 sm:py-8"
          >

            {/* Render Conversation Messages */}

            {chatMessages.map((message) => (

              <MessageBubble
                key={message.id}
                message={message}
              />

            ))}


            {/* AI Response Loading Indicator */}

            {loading && (

              <TypingIndicator />

            )}


            {/* ================================
                RESPONSE ERROR
            ================================ */}

            {errorMessage && !loading && (

              <div
                role="alert"
                className="rounded-xl
                           border border-red-500/20
                           bg-red-500/5 p-4"
              >

                <div
                  className="flex items-start gap-3"
                >

                  <CircleAlert
                    size={21}
                    className="mt-0.5 shrink-0
                               text-red-500"
                  />

                  <div className="min-w-0 flex-1">

                    <h3
                      className="text-sm
                                 font-semibold
                                 text-red-600
                                 dark:text-red-400"
                    >

                      Unable to generate response

                    </h3>

                    <p
                      className="mt-1 break-words
                                 text-sm
                                 leading-relaxed
                                 text-muted"
                    >

                      {errorMessage}

                    </p>


                    {/* Retry Failed Request */}

                    {typeof onRetry === "function" && (

                      <Button
                        variant="secondary"
                        size="sm"
                        icon={RefreshCw}
                        onClick={onRetry}
                        className="mt-3"
                      >

                        Try Again

                      </Button>

                    )}

                  </div>

                </div>

              </div>

            )}

          </div>

        )}

      </div>


      {/* ================================
          SCROLL TO LATEST MESSAGE
      ================================ */}

      {showScrollButton && hasMessages && (

        <div
          className="pointer-events-none
                     absolute inset-x-0 bottom-4
                     flex justify-center"
        >

          <button
            type="button"
            onClick={handleScrollToLatest}
            aria-label="Scroll to latest message"
            title="Scroll to latest message"
            className="pointer-events-auto
                       inline-flex items-center
                       gap-2 rounded-full
                       border border-border
                       bg-surface px-4 py-2.5
                       text-xs font-medium
                       text-foreground
                       shadow-card
                       transition-colors
                       hover:bg-surface-hover
                       focus-visible:outline-none
                       focus-visible:ring-2
                       focus-visible:ring-primary-500"
          >

            <ArrowDown
              size={16}
              aria-hidden="true"
            />

            Latest message

          </button>

        </div>

      )}

    </div>
  );
}