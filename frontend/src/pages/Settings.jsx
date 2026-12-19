import { useNavigate } from "react-router-dom";

import {
  Settings as SettingsIcon,
  Palette,
  Sun,
  Moon,
  CheckCircle2,
  Circle,
  RotateCcw,
  SlidersHorizontal,
  FileText,
  HardDrive,
  Bot,
  MessageSquare,
  Info,
  Workflow,
  ArrowUpRight,
  History,
  FolderOpen,
  Monitor,
} from "lucide-react";

import toast from "react-hot-toast";

import Card from "../components/common/Card";
import Button from "../components/common/Button";

import { useTheme } from "../context/ThemeContext";

import { formatFileSize } from "../utils/fileValidation";


// ========================================
// APPLICATION CONFIGURATION
// ========================================

import {
  APP_NAME,
  DEFAULT_THEME,
  DEMO_MODE,
  AGENTS_DEMO_MODE,
  MAX_PROMPT_LENGTH,
  MAX_FILE_SIZE,
  ALLOWED_FILE_EXTENSIONS,
} from "../config/appConfig";

import { useApiResource } from "../hooks/useApiResource";

import {
  getLiveAgentCatalog,
  getConfiguredAgentCatalog,
} from "../services/agentService";


// ========================================
// THEME OPTIONS
// ========================================

const THEME_OPTIONS = [
  {
    id: "light",
    title: "Light Mode",
    description:
      "A bright and clean workspace appearance.",
    icon: Sun,
  },
  {
    id: "dark",
    title: "Dark Mode",
    description:
      "A darker workspace with reduced screen brightness.",
    icon: Moon,
  },
];


// ========================================
// THEME PREVIEW COMPONENT
// ========================================

function ThemePreview({ theme }) {

  const isDark = theme === "dark";

  const background = isDark
    ? "bg-slate-950"
    : "bg-slate-100";

  const surface = isDark
    ? "bg-slate-800"
    : "bg-white";

  const line = isDark
    ? "bg-slate-600"
    : "bg-slate-300";

  const border = isDark
    ? "border-slate-700"
    : "border-slate-200";

  return (
    <div
      aria-hidden="true"
      className={`
        flex h-32 w-full gap-2
        overflow-hidden rounded-xl
        border p-2 sm:h-40
        ${background} ${border}
      `}
    >

      {/* Preview sidebar */}

      <div
        className={`
          flex w-1/4 shrink-0
          flex-col gap-3
          rounded-lg p-2
          ${surface}
        `}
      >

        <div className="h-2 w-full rounded-full bg-primary-500" />

        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className={`h-1.5 w-full rounded-full ${line}`}
          />
        ))}

      </div>

      {/* Preview workspace */}

      <div className="flex min-w-0 flex-1 flex-col gap-2">

        <div
          className={`
            flex h-6 items-center
            rounded-md px-2 ${surface}
          `}
        >
          <div
            className={`h-1.5 w-1/3 rounded-full ${line}`}
          />
        </div>

        <div className="grid grid-cols-2 gap-2">

          {[1, 2].map((item) => (
            <div
              key={item}
              className={`space-y-2 rounded-md p-2 ${surface}`}
            >
              <div
                className={`h-1.5 w-3/4 rounded-full ${line}`}
              />

              <div className="h-2 w-1/2 rounded-full bg-primary-500" />

            </div>
          ))}

        </div>

        <div
          className={`
            flex-1 space-y-2
            rounded-md p-2 ${surface}
          `}
        >

          <div className="h-1.5 w-2/3 rounded-full bg-primary-400" />

          <div
            className={`h-1.5 w-full rounded-full ${line}`}
          />

          <div
            className={`h-1.5 w-4/5 rounded-full ${line}`}
          />

        </div>

      </div>

    </div>
  );

}


// ========================================
// THEME OPTION COMPONENT
// ========================================

function ThemeOption({
  option,
  selected,
  onSelect,
}) {

  const Icon = option.icon;

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onSelect(option.id)}
      className={`
        min-w-0 space-y-3 rounded-xl
        border-2 p-3 text-left
        transition-colors duration-200
        focus-visible:ring-2
        focus-visible:ring-primary-500
        focus-visible:ring-offset-2
        focus-visible:ring-offset-background

        ${selected
          ? "border-primary-500 bg-primary-500/5"
          : "border-border bg-background hover:border-primary-500/50"
        }
      `}
    >

      <ThemePreview theme={option.id} />

      <div className="flex items-center gap-2">

        <Icon
          size={20}
          aria-hidden="true"
          className="shrink-0 text-primary-500"
        />

        <span className="flex-1 text-sm font-semibold text-foreground">
          {option.title}
        </span>

        {selected ? (
          <CheckCircle2
            size={19}
            aria-hidden="true"
            className="shrink-0 text-primary-500"
          />
        ) : (
          <Circle
            size={19}
            aria-hidden="true"
            className="shrink-0 text-muted"
          />
        )}

      </div>

      <p className="text-xs leading-relaxed text-muted">
        {option.description}
      </p>

    </button>
  );

}


// ========================================
// SETTINGS INFORMATION ROW
// ========================================

function SettingRow({
  icon: Icon,
  label,
  description,
  value,
}) {

  return (
    <div
      className="
        flex min-w-0 flex-col gap-3
        py-4 sm:flex-row
        sm:items-center
        sm:justify-between
      "
    >

      <div className="flex min-w-0 items-start gap-3">

        {Icon && (
          <div
            className="
              flex h-10 w-10 shrink-0
              items-center justify-center
              rounded-xl bg-primary-500/10
              text-primary-500
            "
          >
            <Icon size={20} aria-hidden="true" />
          </div>
        )}

        <div className="min-w-0">

          <p className="text-sm font-medium text-foreground">
            {label}
          </p>

          {description && (
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {description}
            </p>
          )}

        </div>

      </div>

      <div
        className="
          min-w-0 break-words text-sm
          font-medium text-foreground
          sm:max-w-[45%] sm:text-right
          [overflow-wrap:anywhere]
        "
      >
        {value}
      </div>

    </div>
  );

}


// ========================================
// SETTINGS PAGE
// ========================================

export default function Settings() {

  const navigate = useNavigate();

  const { theme, setTheme } = useTheme();

  const catalog = useApiResource(
    getLiveAgentCatalog,
    {
      enabled: !AGENTS_DEMO_MODE,
    }
  );

  const agentCount = AGENTS_DEMO_MODE
    ? getConfiguredAgentCatalog().length
    : catalog.data?.length;


  // ======================================
  // CHANGE APPLICATION THEME
  // ======================================

  function handleThemeChange(nextTheme) {

    if (
      !["light", "dark"].includes(nextTheme) ||
      nextTheme === theme
    ) {
      return;
    }

    setTheme(nextTheme);

    toast.success(
      nextTheme === "dark"
        ? "Dark mode enabled."
        : "Light mode enabled."
    );

  }


  // ======================================
  // RESTORE DEFAULT THEME
  // ======================================

  function handleRestoreTheme() {

    if (theme === DEFAULT_THEME) {
      return;
    }

    setTheme(DEFAULT_THEME);

    toast.success("Default theme restored.");

  }


  // ======================================
  // SETTINGS PAGE INTERFACE
  // ======================================

  return (
    <div className="min-w-0 space-y-6">

      {/* =================================
          PAGE HEADER
      ================================= */}

      <div className="flex min-w-0 items-start gap-3">

        <div
          className="
            flex h-12 w-12 shrink-0
            items-center justify-center
            rounded-2xl bg-primary-500/10
            text-primary-500
          "
        >
          <SettingsIcon size={25} aria-hidden="true" />
        </div>

        <div className="min-w-0">

          <h1 className="page-title">
            Settings
          </h1>

          <p className="page-description">
            Manage your {APP_NAME} workspace
            preferences and view application
            configuration.
          </p>

        </div>

      </div>


      {/* =================================
          APPLICATION MODE NOTICE
      ================================= */}

      <Card className="border-primary-500/20">

        <div className="flex items-start gap-3">

          <Info
            size={22}
            aria-hidden="true"
            className="mt-0.5 shrink-0 text-primary-500"
          />

          <div className="min-w-0 space-y-2">

            <h2 className="text-sm font-semibold text-foreground">
              {DEMO_MODE
                ? "Demonstration / staged mode"
                : "Live API mode"}
            </h2>

            <p className="text-sm leading-relaxed text-muted">
              {DEMO_MODE
                ? "Individual features may use demo data or the live API during development."
                : "Workspace features are configured to use the live FastAPI backend. Actual service availability depends on the running backend and its integrations."}
            </p>

          </div>

        </div>

      </Card>


      {/* =================================
          APPEARANCE SETTINGS
      ================================= */}

      <Card
        title="Appearance"
        description="Customize the visual appearance of your workspace."
        icon={Palette}
      >

        <div className="space-y-5">

          <div
            role="group"
            aria-label="Application theme"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >

            {THEME_OPTIONS.map((option) => (
              <ThemeOption
                key={option.id}
                option={option}
                selected={theme === option.id}
                onSelect={handleThemeChange}
              />
            ))}

          </div>

          <div
            className="
              flex flex-col gap-3
              rounded-xl border border-border
              bg-background/50 p-4
              sm:flex-row sm:items-center
              sm:justify-between
            "
          >

            <div className="min-w-0">

              <p className="text-sm font-medium text-foreground">
                Current theme:{" "}
                <span className="capitalize">
                  {theme}
                </span>
              </p>

              <p className="mt-1 text-xs leading-relaxed text-muted">
                Your theme preference is
                automatically saved in this
                browser when local storage
                is available.
              </p>

            </div>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              icon={RotateCcw}
              disabled={theme === DEFAULT_THEME}
              onClick={handleRestoreTheme}
              className="w-full shrink-0 sm:w-auto"
            >
              Restore Default Theme
            </Button>

          </div>

        </div>

      </Card>


      {/* =================================
          WORKSPACE CONFIGURATION
      ================================= */}

      <Card
        title="Workspace Configuration"
        description="Current application limits and supported capabilities."
        icon={SlidersHorizontal}
      >

        <div className="divide-y divide-border">

          <SettingRow
            icon={MessageSquare}
            label="Maximum Prompt Length"
            description="Maximum characters accepted in a task prompt."
            value={`${MAX_PROMPT_LENGTH.toLocaleString("en-IN")} characters`}
          />

          <SettingRow
            icon={HardDrive}
            label="Maximum Upload Size"
            description="Maximum size of an individual uploaded file."
            value={formatFileSize(MAX_FILE_SIZE)}
          />

          <SettingRow
            icon={FileText}
            label="Supported Upload Formats"
            description="Accepted document and dataset formats."
            value={
              ALLOWED_FILE_EXTENSIONS
                .map((ext) => ext.toUpperCase())
                .join(", ")
            }
          />

          <SettingRow
            icon={Bot}
            label={
              AGENTS_DEMO_MODE
                ? "Configured AI Agents"
                : "Registered AI Agents"
            }
            description={
              AGENTS_DEMO_MODE
                ? "Local agent catalog."
                : "Number of agents returned by the backend catalog."
            }
            value={
              catalog.loading
                ? "Loading..."
                : agentCount == null
                  ? "Unavailable"
                  : `${agentCount} agents`
            }
          />

          <SettingRow
            icon={Monitor}
            label="Application Environment"
            description="Current frontend execution environment."
            value={
              import.meta.env.DEV
                ? "Development"
                : "Production build"
            }
          />

        </div>

        <div
          className="
            mt-3 flex items-start gap-2
            rounded-xl bg-background/50 p-3
            text-xs leading-relaxed text-muted
          "
        >

          <Info
            size={17}
            aria-hidden="true"
            className="shrink-0 text-primary-500"
          />

          <p>
            Workspace configuration is currently
            read-only. These limits are defined
            by the application configuration
            and cannot be changed from this page.
          </p>

        </div>

      </Card>


      {/* =================================
          WORKSPACE SHORTCUTS
      ================================= */}

      <Card
        title="Workspace Shortcuts"
        description={`Quickly access important ${APP_NAME} features.`}
        icon={ArrowUpRight}
      >

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

          <Button
            type="button"
            variant="secondary"
            icon={Workflow}
            onClick={() => navigate("/tasks")}
            fullWidth
          >
            Task Workspace
          </Button>

          <Button
            type="button"
            variant="secondary"
            icon={Bot}
            onClick={() => navigate("/agents")}
            fullWidth
          >
            AI Agents
          </Button>

          <Button
            type="button"
            variant="secondary"
            icon={History}
            onClick={() => navigate("/history")}
            fullWidth
          >
            Task History
          </Button>

          <Button
            type="button"
            variant="secondary"
            icon={FolderOpen}
            onClick={() => navigate("/files")}
            fullWidth
          >
            Generated Files
          </Button>

        </div>

      </Card>


      {/* =================================
          ABOUT PROMPTPILOT
      ================================= */}

      <Card
        title={`About ${APP_NAME}`}
        description="Application information and overview."
        icon={Info}
      >

        <div className="space-y-5">

          <div className="flex min-w-0 items-start gap-4">

            <div
              className="
                flex h-14 w-14 shrink-0
                items-center justify-center
                rounded-2xl bg-primary-600
                text-white shadow-glow
              "
            >
              <Bot size={30} aria-hidden="true" />
            </div>

            <div className="min-w-0">

              <h2 className="text-lg font-bold text-foreground">
                {APP_NAME}
              </h2>

              <p className="mt-1 text-sm leading-relaxed text-muted">
                AI-Powered Automated Agent Execution
                for Better User Convenience
              </p>

              <span
                className="
                  mt-2 inline-flex rounded-full
                  bg-primary-500/10 px-3 py-1
                  text-xs font-medium
                  text-primary-700
                  dark:text-primary-300
                "
              >
                {DEMO_MODE
                  ? "Development Preview"
                  : "Live API Mode"}
              </span>

            </div>

          </div>

          <p className="text-sm leading-relaxed text-muted">
            {APP_NAME} is an intelligent
            multi-agent automation platform
            designed to understand user
            instructions, generate execution
            plans and coordinate specialized
            AI agents for research, document
            processing, content generation,
            data analysis and task automation.
          </p>

        </div>

      </Card>


      {/* =================================
          PAGE FOOTER
      ================================= */}

      <div className="pb-2 text-center">

        <p className="text-xs text-muted">
          {APP_NAME} — Intelligent Multi-Agent
          Task Automation Platform
        </p>

      </div>

    </div>
  );

}