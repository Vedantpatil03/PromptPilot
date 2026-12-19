import { useState, useEffect, useRef } from "react";

import {
  Bot,
  UserRound,
  Copy,
  Check,
  CircleAlert,
} from "lucide-react";

import toast from "react-hot-toast";

import MarkdownRenderer from "./MarkdownRenderer";


// ========================================
// FORMAT MESSAGE TIMESTAMP
// ========================================

function formatMessageTime(timestamp) {

  if (!timestamp) {
    return "";
  }

  const date = new Date(timestamp);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);

}


// ========================================
// MESSAGE BUBBLE COMPONENT
// ========================================

export default function MessageBubble({
  message,
}) {

  const [copied, setCopied] = useState(false);

  const timeoutRef = useRef(null);

  const isUser = message?.role === "user";

  const isFailed = message?.status === "failed";

  const content = String(
    message?.content ?? ""
  );

  const formattedTime = formatMessageTime(
    message?.timestamp
  );


  // ========================================
  // CLEANUP
  // ========================================

  useEffect(() => {

    return () => {

      clearTimeout(timeoutRef.current);

    };

  }, []);


  // ========================================
  // COPY COMPLETE MESSAGE
  // ========================================

  async function handleCopyMessage() {

    try {

      await navigator.clipboard.writeText(content);

      setCopied(true);

      clearTimeout(timeoutRef.current);

      timeoutRef.current = setTimeout(() => {

        setCopied(false);

      }, 2000);

    } catch {

      toast.error("Unable to copy message.");

    }

  }


  // ========================================
  // MESSAGE AVATAR
  // ========================================

  const AvatarIcon = isUser ? UserRound : Bot;


  // ========================================
  // MESSAGE INTERFACE
  // ========================================

  return (
    <article
      aria-label={
        isUser ? "Your message" : "PromptPilot AI message"
      }
      className={`flex w-full items-start
                  gap-2 sm:gap-3
                  ${isUser ? "flex-row-reverse" : ""}`}
    >

      {/* Message Avatar */}

      <div
        className={`flex h-9 w-9 shrink-0
                    items-center justify-center
                    rounded-xl sm:h-10 sm:w-10
                    ${
                      isUser
                        ? "bg-surface-hover text-muted"
                        : "bg-primary-500/10 text-primary-500"
                    }`}
      >

        <AvatarIcon
          size={21}
          aria-hidden="true"
        />

      </div>


      {/* Message Container */}

      <div
        className={`flex min-w-0 flex-col
                    gap-2
                    ${
                      isUser
                        ? "max-w-[85%] items-end"
                        : "flex-1 items-start"
                    }`}
      >

        {/* Message Header */}

        <div
          className={`flex flex-wrap items-center
                      gap-2
                      ${isUser ? "justify-end" : ""}`}
        >

          <span
            className="text-sm font-semibold
                       text-foreground"
          >

            {isUser ? "You" : "PromptPilot AI"}

          </span>


          {formattedTime && (

            <time
              dateTime={
                new Date(message.timestamp).toISOString()
              }
              className="text-xs text-muted"
            >

              {formattedTime}

            </time>

          )}

        </div>


        {/* Message Content */}

        <div
          className={`min-w-0 max-w-full
                      rounded-2xl px-4 py-3
                      ${
                        isUser
                          ? "rounded-tr-sm bg-primary-600 text-white"
                          : "w-full rounded-tl-sm border border-border bg-surface"
                      }`}
        >

          {isUser ? (

            <p
              className="whitespace-pre-wrap
                         break-words text-sm
                         leading-relaxed sm:text-[15px]"
            >

              {content}

            </p>

          ) : (

            <MarkdownRenderer
              content={content}
            />

          )}

        </div>


        {/* Failed Message Indicator */}

        {isFailed && (

          <div
            role="alert"
            className="flex items-center gap-1.5
                       text-xs text-red-600
                       dark:text-red-400"
          >

            <CircleAlert size={14} />

            Message could not be processed.

          </div>

        )}


        {/* Message Actions */}

        {content && (

          <div
            className={`flex flex-wrap
                        items-center gap-2
                        ${isUser ? "justify-end" : ""}`}
          >

            <button
              type="button"
              onClick={handleCopyMessage}
              aria-label={
                copied
                  ? "Message copied"
                  : "Copy message"
              }
              className="inline-flex items-center
                         gap-1.5 rounded-lg
                         px-2 py-1.5
                         text-xs text-muted
                         transition-colors
                         hover:bg-surface-hover
                         hover:text-foreground
                         focus-visible:outline-none
                         focus-visible:ring-2
                         focus-visible:ring-primary-500"
            >

              {copied ? (

                <Check
                  size={15}
                  className="text-green-500"
                />

              ) : (

                <Copy size={15} />

              )}

              {copied ? "Copied" : "Copy"}

            </button>

          </div>

        )}

      </div>

    </article>
  );
}