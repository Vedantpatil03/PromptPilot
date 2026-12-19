import {
  LayoutDashboard,
  MessageSquare,
  Workflow,
  Bot,
  History,
  FolderOpen,
  Settings,
} from "lucide-react";


// ========================================
// MAIN NAVIGATION
// ========================================

export const workspaceNavigation = [
  {
    id: "dashboard",
    label: "Dashboard",
    path: "/",
    icon: LayoutDashboard,
    description: "Overview of your AI workspace",
  },

  {
    id: "chat",
    label: "AI Chat",
    path: "/chat",
    icon: MessageSquare,
    description: "Interact with PromptPilot AI",
  },

  {
    id: "tasks",
    label: "Task Workspace",
    path: "/tasks",
    icon: Workflow,
    description: "Create and execute automated tasks",
  },

  {
    id: "agents",
    label: "AI Agents",
    path: "/agents",
    icon: Bot,
    description: "Explore specialized AI agents",
  },

  {
    id: "history",
    label: "Task History",
    path: "/history",
    icon: History,
    description: "View previous task executions",
  },

  {
    id: "files",
    label: "Generated Files",
    path: "/files",
    icon: FolderOpen,
    description: "Access generated documents and files",
  },
];


// ========================================
// SECONDARY NAVIGATION
// ========================================

export const secondaryNavigation = [
  {
    id: "settings",
    label: "Settings",
    path: "/settings",
    icon: Settings,
    description: "Manage application preferences",
  },
];


// ========================================
// ALL NAVIGATION ITEMS
// ========================================

export const allNavigation = [
  ...workspaceNavigation,
  ...secondaryNavigation,
];


// ========================================
// GET CURRENT PAGE INFORMATION
// ========================================

export function getPageInfo(pathname) {
  const normalizedPath =
    pathname.replace(/\/+$/, "") || "/";

  // Dynamic task details route

  if (/^\/history\/[^/]+$/.test(normalizedPath)) {
    return {
      title: "Task Details",
      description: "View detailed task execution results",
    };
  }

  // Standard application routes

  const currentPage = allNavigation.find(
    (item) => item.path === normalizedPath
  );

  if (currentPage) {
    return {
      title: currentPage.label,
      description: currentPage.description,
    };
  }

  // Unknown routes

  return {
    title: "Page Not Found",
    description: "The requested page does not exist",
  };
}