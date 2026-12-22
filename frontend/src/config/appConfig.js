import { resolveApiBaseUrl } from "./apiBaseUrl.js";

// ========================================
// APPLICATION METADATA
// ========================================

export const APP_NAME = "PromptPilot";

export const APP_VERSION = "0.1.0";

export const APP_DESCRIPTION =
  "AI-powered automated agent execution for better user convenience.";


// ========================================
// API CONFIGURATION
// ========================================

// The deployed SPA and its API share the HTTPS origin. Keep the existing
// localhost development default and explicit VITE_API_URL overrides.
export const API_BASE_URL = resolveApiBaseUrl({
  configuredUrl: import.meta.env.VITE_API_URL,
  production: import.meta.env.PROD,
  origin: typeof window !== "undefined" ? window.location.origin : undefined,
});


// ========================================
// APPLICATION MODE
// ========================================

// The primary workspace uses live backend services.
// Preserve the explicit demo configuration for local testing only.
export const DEMO_MODE = false;

// Temporary feature-by-feature migration.
// Enable live services independently while other modules are migrated.
export const LIVE_CHAT_ENABLED = true;
export const CHAT_DEMO_MODE = DEMO_MODE && !LIVE_CHAT_ENABLED;

export const LIVE_TASKS_ENABLED = true;
export const TASK_DEMO_MODE = DEMO_MODE && !LIVE_TASKS_ENABLED;

export const LIVE_HISTORY_ENABLED = true;
export const HISTORY_DEMO_MODE = DEMO_MODE && !LIVE_HISTORY_ENABLED;

export const LIVE_FILES_ENABLED = true;
export const FILES_DEMO_MODE = DEMO_MODE && !LIVE_FILES_ENABLED;

export const LIVE_AGENTS_ENABLED = true;
export const AGENTS_DEMO_MODE = DEMO_MODE && !LIVE_AGENTS_ENABLED;

export const LIVE_DASHBOARD_ENABLED = true;
export const DASHBOARD_DEMO_MODE = DEMO_MODE && !LIVE_DASHBOARD_ENABLED;


// ========================================
// TASK CONFIGURATION
// ========================================

export const MAX_PROMPT_LENGTH = 10000;


// ========================================
// FILE UPLOAD CONFIGURATION
// ========================================

export const MAX_FILE_SIZE_MB = 20;

export const MAX_FILE_SIZE =
  MAX_FILE_SIZE_MB * 1024 * 1024;

export const ALLOWED_FILE_EXTENSIONS =
  Object.freeze([
    "pdf",
    "csv",
    "xlsx",
  ]);

export const ACCEPTED_FILE_TYPES =
  ALLOWED_FILE_EXTENSIONS
    .map((extension) => `.${extension}`)
    .join(",");


// ========================================
// THEME CONFIGURATION
// ========================================

export const DEFAULT_THEME = "dark";

export const THEME_STORAGE_KEY =
  "promptpilot-theme";

export const VALID_THEMES =
  Object.freeze(["light", "dark"]);


// ========================================
// CENTRALIZED APPLICATION CONFIGURATION
// ========================================

export const APP_CONFIG = Object.freeze({

  name: APP_NAME,

  version: APP_VERSION,

  description: APP_DESCRIPTION,

  apiBaseUrl: API_BASE_URL,

  demoMode: DEMO_MODE,
  liveChatEnabled: LIVE_CHAT_ENABLED,
  chatDemoMode: CHAT_DEMO_MODE,
  liveTasksEnabled: LIVE_TASKS_ENABLED,
  taskDemoMode: TASK_DEMO_MODE,
  liveHistoryEnabled: LIVE_HISTORY_ENABLED,
  historyDemoMode: HISTORY_DEMO_MODE,
  liveFilesEnabled: LIVE_FILES_ENABLED,
  filesDemoMode: FILES_DEMO_MODE,
  liveAgentsEnabled: LIVE_AGENTS_ENABLED,
  agentsDemoMode: AGENTS_DEMO_MODE,
  liveDashboardEnabled: LIVE_DASHBOARD_ENABLED,
  dashboardDemoMode: DASHBOARD_DEMO_MODE,

  maxPromptLength: MAX_PROMPT_LENGTH,

  maxFileSizeMB: MAX_FILE_SIZE_MB,

  maxFileSize: MAX_FILE_SIZE,

  allowedFileExtensions: ALLOWED_FILE_EXTENSIONS,

  acceptedFileTypes: ACCEPTED_FILE_TYPES,

  defaultTheme: DEFAULT_THEME,

  themeStorageKey: THEME_STORAGE_KEY,

  validThemes: VALID_THEMES,

});

export default APP_CONFIG;
