import { Bot } from "lucide-react";


// ========================================
// AI TYPING INDICATOR
// ========================================

export default function TypingIndicator() {

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="PromptPilot AI is generating a response"
      className="flex w-full items-start
                 gap-2 sm:gap-3"
    >

      {/* AI Avatar */}

      <div
        className="flex h-9 w-9 shrink-0
                   items-center justify-center
                   rounded-xl
                   bg-primary-500/10
                   text-primary-500
                   sm:h-10 sm:w-10"
      >

        <Bot
          size={21}
          aria-hidden="true"
        />

      </div>


      {/* AI Response Loading Container */}

      <div className="min-w-0 flex-1 space-y-2">

        <p
          className="text-sm font-semibold
                     text-foreground"
        >

          PromptPilot AI

        </p>


        <div
          className="inline-flex max-w-full
                     flex-wrap items-center
                     gap-3 rounded-2xl
                     rounded-tl-sm
                     border border-border
                     bg-surface px-4 py-4"
        >

          {/* Animated Loading Dots */}

          <div
            className="flex items-center gap-1.5"
            aria-hidden="true"
          >

            {[0, 150, 300].map((delay) => (

              <span
                key={delay}
                className="h-2 w-2 rounded-full
                           bg-primary-500
                           motion-safe:animate-bounce"
                style={{
                  animationDelay: `${delay}ms`,
                  animationDuration: "1s",
                }}
              />

            ))}

          </div>


          {/* Loading Message */}

          <span className="text-sm text-muted">

            Generating response...

          </span>

        </div>

      </div>

    </div>
  );
}