import { useLocation } from "react-router-dom";

import {
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  LogOut,
  UserRound,
} from "lucide-react";

import { useTheme } from "../../context/ThemeContext";
import { useAuth } from "../../context/AuthContext";
import { useTaskContext } from "../../context/TaskContext";
import { getPageInfo } from "../../utils/navigation";


// ========================================
// MAIN HEADER COMPONENT
// ========================================

export default function Header({

  collapsed = false,

  mobileMenuOpen = false,

  onToggleCollapse,

  onOpenMobileMenu,

}) {

  const location = useLocation();

  const { isDark, toggleTheme } = useTheme();

  const pageInfo = getPageInfo(location.pathname);
  const { user, signOut } = useAuth();
  const { isExecuting } = useTaskContext();

  function handleSignOut() {
    if (isExecuting && !window.confirm(
      "A task is running. Signing out will close this workspace, but the backend task may continue. Sign out?"
    )) return;
    void signOut();
  }

  const themeLabel = isDark
    ? "Switch to light mode"
    : "Switch to dark mode";

  const sidebarLabel = collapsed
    ? "Expand sidebar"
    : "Collapse sidebar";


  return (
    <header
      className="
        sticky top-0 z-30
        flex min-h-[64px] min-w-0
        shrink-0 items-center
        justify-between gap-2
        border-b border-border
        bg-surface px-3
        sm:min-h-[76px]
        sm:gap-4 sm:px-6
      "
    >

      {/* =================================
          LEFT SECTION
      ================================= */}

      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">

        {/* Mobile navigation button */}

        <button

          type="button"

          onClick={onOpenMobileMenu}

          className="
            btn-icon h-11 w-11
            shrink-0 lg:hidden
          "

          aria-label="Open navigation menu"

          aria-haspopup="dialog"

          aria-controls="mobile-navigation"

          aria-expanded={mobileMenuOpen}

          title="Open navigation menu"

        >

          <Menu
            size={23}
            aria-hidden="true"
          />

        </button>


        {/* Desktop sidebar toggle */}

        <button

          type="button"

          onClick={onToggleCollapse}

          className="
            btn-icon hidden h-11 w-11
            shrink-0 lg:inline-flex
          "

          aria-label={sidebarLabel}

          aria-controls="desktop-sidebar"

          aria-expanded={!collapsed}

          title={sidebarLabel}

        >

          {collapsed ? (

            <PanelLeftOpen
              size={22}
              aria-hidden="true"
            />

          ) : (

            <PanelLeftClose
              size={22}
              aria-hidden="true"
            />

          )}

        </button>


        {/* Vertical divider */}

        <div

          className="
            hidden h-8 w-px
            shrink-0 bg-border
            sm:block
          "

          aria-hidden="true"

        />


        {/* Current page information */}

        <div className="min-w-0 flex-1">

          <p

            className="
              truncate text-base
              font-semibold tracking-tight
              text-foreground sm:text-lg
            "

            title={pageInfo.title}

          >

            {pageInfo.title}

          </p>

          <p

            className="
              mt-0.5 hidden truncate
              text-xs text-muted sm:block
            "

            title={pageInfo.description}

          >

            {pageInfo.description}

          </p>

        </div>

      </div>


      {/* =================================
          RIGHT SECTION
      ================================= */}

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">

        {/* Current account — compact, accessible details on mobile */}
        <details className="relative md:hidden">
          <summary className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-full border border-border bg-primary-500/10 text-primary-500 [&::-webkit-details-marker]:hidden"
            aria-label="View account information">
            <UserRound size={20} aria-hidden="true" />
          </summary>
          <div className="absolute right-0 top-full z-40 mt-2 w-56 max-w-[70vw] space-y-1 rounded-xl border border-border bg-surface p-3 shadow-lg">
            <p className="break-words text-sm font-semibold">{user?.full_name}</p>
            <p className="break-all text-xs text-muted">{user?.email}</p>
          </div>
        </details>
        <div className="hidden min-w-0 items-center gap-2 md:flex" title={user?.email}>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-500/10 text-primary-500">
            <UserRound size={20} aria-hidden="true" />
          </span>
          <div className="max-w-[160px] min-w-0 leading-tight">
            <p className="truncate text-sm font-semibold">{user?.full_name}</p>
            <p className="truncate text-xs text-muted">{user?.email}</p>
          </div>
        </div>

        <button type="button" onClick={handleSignOut}
          className="btn-icon h-11 w-11 shrink-0 border border-border bg-background"
          aria-label="Sign out" title="Sign out">
          <LogOut size={20} aria-hidden="true" />
        </button>

        {/* Theme toggle button */}

        <button

          type="button"

          onClick={toggleTheme}

          aria-label={themeLabel}

          title={themeLabel}

          className="
            btn-icon h-11 w-11 shrink-0
            border border-border
            bg-background
            focus-visible:ring-offset-2
            focus-visible:ring-offset-surface
          "

        >

          {isDark ? (

            <Sun
              size={20}
              className="text-amber-400"
              aria-hidden="true"
            />

          ) : (

            <Moon
              size={20}
              className="text-primary-600"
              aria-hidden="true"
            />

          )}

        </button>

      </div>

    </header>
  );

}
