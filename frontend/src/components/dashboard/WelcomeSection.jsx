import { Link } from "react-router-dom";

import {
  Sparkles,
  Plus,
  Bot,
  Workflow,
} from "lucide-react";


// ========================================
// DASHBOARD WELCOME SECTION
// ========================================

export default function WelcomeSection() {
  return (
    <section
      className="relative overflow-hidden rounded-2xl
                 border border-primary-500/20
                 bg-gradient-to-br
                 from-primary-50 via-surface to-surface
                 p-6 dark:from-primary-950/60
                 dark:via-surface dark:to-surface
                 sm:p-8"
    >

      {/* Decorative Background */}

      <div
        className="pointer-events-none absolute
                   -right-16 -top-16 h-64 w-64
                   rounded-full bg-primary-500/10
                   blur-3xl"
        aria-hidden="true"
      />

      <div
        className="pointer-events-none absolute
                   -bottom-20 right-32 h-48 w-48
                   rounded-full bg-purple-500/10
                   blur-3xl"
        aria-hidden="true"
      />


      {/* Welcome Content */}

      <div
        className="relative flex flex-col gap-6
                   lg:flex-row lg:items-center
                   lg:justify-between"
      >

        <div className="max-w-3xl">

          <div
            className="mb-4 inline-flex items-center
                       gap-2 rounded-full
                       bg-primary-500/10 px-3 py-1.5
                       text-xs font-medium
                       text-primary-700
                       dark:text-primary-300"
          >
            <Sparkles size={15} aria-hidden="true" />

            Your intelligent AI workspace
          </div>


          <h1
            className="text-2xl font-bold
                       tracking-tight text-foreground
                       sm:text-3xl xl:text-4xl"
          >
            Welcome to{" "}

            <span
              className="text-primary-600
                         dark:text-primary-400"
            >
              PromptPilot
            </span>

          </h1>


          <p
            className="mt-3 max-w-2xl text-sm
                       leading-relaxed text-muted
                       sm:text-base"
          >
            Transform your ideas into automated
            workflows. Describe what you need and
            let specialized AI agents coordinate
            tasks, analyze data, generate content,
            and create useful documents.
          </p>


          {/* Quick Feature Labels */}

          <div
            className="mt-5 flex flex-wrap
                       items-center gap-4"
          >

            <div
              className="flex items-center gap-2
                         text-xs font-medium text-muted"
            >
              <Bot
                size={17}
                className="text-primary-500"
              />

              Specialized AI Agents
            </div>


            <div
              className="flex items-center gap-2
                         text-xs font-medium text-muted"
            >
              <Workflow
                size={17}
                className="text-primary-500"
              />

              Intelligent Workflows
            </div>

          </div>

        </div>


        {/* New Task Shortcut */}

        <div className="shrink-0">

          <Link
            to="/tasks"
            className="btn-primary w-full sm:w-auto"
          >
            <Plus size={20} aria-hidden="true" />

            New Task

          </Link>

        </div>

      </div>

    </section>
  );
}