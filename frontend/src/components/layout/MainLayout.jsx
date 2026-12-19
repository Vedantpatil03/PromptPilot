
import {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";

import {
  Outlet,
  useLocation,
} from "react-router-dom";

import Sidebar from "./Sidebar";
import Header from "./Header";


// ========================================
// SIDEBAR CONFIGURATION
// ========================================

const SIDEBAR_STORAGE_KEY =
  "promptpilot-sidebar-collapsed";

const DESKTOP_MEDIA_QUERY =
  "(min-width: 1024px)";


function getInitialSidebarState() {

  try {

    return (
      localStorage.getItem(
        SIDEBAR_STORAGE_KEY
      ) === "true"
    );

  } catch {

    return false;

  }

}


// ========================================
// MAIN APPLICATION LAYOUT
// ========================================

export default function MainLayout() {

  const location = useLocation();

  const mobileDialogRef = useRef(null);

  const contentRef = useRef(null);


  // ======================================
  // LAYOUT STATE
  // ======================================

  const [collapsed, setCollapsed] =
    useState(getInitialSidebarState);

  const [mobileMenuOpen, setMobileMenuOpen] =
    useState(false);


  // ======================================
  // DESKTOP SIDEBAR CONTROLS
  // ======================================

  const toggleSidebar = useCallback(() => {

    setCollapsed((previous) => !previous);

  }, []);


  useEffect(() => {

    try {

      localStorage.setItem(
        SIDEBAR_STORAGE_KEY,
        String(collapsed)
      );

    } catch {

      // Sidebar remains functional
      // when storage is unavailable.

    }

  }, [collapsed]);


  // ======================================
  // MOBILE NAVIGATION CONTROLS
  // ======================================

  const openMobileMenu = useCallback(() => {

    if (
      window.matchMedia(
        DESKTOP_MEDIA_QUERY
      ).matches
    ) {
      return;
    }

    setMobileMenuOpen(true);

  }, []);


  const closeMobileMenu = useCallback(() => {

    setMobileMenuOpen(false);

  }, []);


  // ======================================
  // SYNCHRONIZE MOBILE DIALOG
  // ======================================

  useEffect(() => {

    const dialog = mobileDialogRef.current;

    if (!dialog) {
      return;
    }

    if (mobileMenuOpen && !dialog.open) {

      dialog.showModal();

    }

    if (!mobileMenuOpen && dialog.open) {

      dialog.close();

    }

  }, [mobileMenuOpen]);


  // ======================================
  // CLOSE MOBILE MENU ON ROUTE CHANGE
  // ======================================

  useEffect(() => {

    setMobileMenuOpen(false);

  }, [location.pathname]);


  // ======================================
  // CLOSE MOBILE MENU ON DESKTOP RESIZE
  // ======================================

  useEffect(() => {

    const mediaQuery = window.matchMedia(
      DESKTOP_MEDIA_QUERY
    );

    function handleScreenChange(event) {

      if (event.matches) {

        setMobileMenuOpen(false);

      }

    }

    mediaQuery.addEventListener(
      "change",
      handleScreenChange
    );

    return () => {

      mediaQuery.removeEventListener(
        "change",
        handleScreenChange
      );

    };

  }, []);


  // ======================================
  // RESET PAGE SCROLL
  // ======================================

  useEffect(() => {

    if (contentRef.current) {

      contentRef.current.scrollTop = 0;

      contentRef.current.scrollLeft = 0;

    }

  }, [location.pathname]);


  // ======================================
  // ACCESSIBLE SKIP NAVIGATION
  // ======================================

  function handleSkipToContent(event) {

    event.preventDefault();

    contentRef.current?.focus({
      preventScroll: true,
    });

  }


  // ======================================
  // HANDLE ESCAPE KEY
  // ======================================

  function handleDialogCancel(event) {

    event.preventDefault();

    closeMobileMenu();

  }


  // ======================================
  // HANDLE BACKDROP CLICK
  // ======================================

  function handleBackdropClick(event) {

    if (
      event.target === event.currentTarget
    ) {

      closeMobileMenu();

    }

  }


  // ======================================
  // APPLICATION INTERFACE
  // ======================================

  return (
    <div
      className="
        app-shell flex w-full min-w-0
        overflow-hidden bg-background
        text-foreground
      "
    >

      {/* Accessible skip link */}

      <a

        href="#main-content"

        onClick={handleSkipToContent}

        className="skip-link"

      >

        Skip to main content

      </a>


      {/* Desktop sidebar */}

      <div
        className="
          hidden h-full min-h-0
          shrink-0 lg:flex
        "
      >

        <Sidebar

          collapsed={collapsed}

          onToggleCollapse={toggleSidebar}

        />

      </div>


      {/* Mobile navigation drawer */}

      <dialog

        ref={mobileDialogRef}

        id="mobile-navigation"

        aria-label="Mobile navigation"

        onCancel={handleDialogCancel}

        onClose={closeMobileMenu}

        onClick={handleBackdropClick}

        className="
          fixed inset-y-0 left-0
          right-auto m-0 h-full
          max-h-none w-72
          max-w-[85vw] overflow-hidden
          border-0 bg-surface p-0
          text-foreground shadow-2xl
          backdrop:bg-black/60
        "

      >

        <Sidebar

          mobile

          onClose={closeMobileMenu}

          onNavigate={closeMobileMenu}

        />

      </dialog>


      {/* Main application workspace */}

      <div
        className="
          flex min-h-0 min-w-0
          flex-1 flex-col
        "
      >

        {/* Application header */}

        <Header

          collapsed={collapsed}

          mobileMenuOpen={mobileMenuOpen}

          onToggleCollapse={toggleSidebar}

          onOpenMobileMenu={openMobileMenu}

        />


        {/* Dynamic page content */}

        <main

          ref={contentRef}

          id="main-content"

          tabIndex={-1}

          aria-label="Main content"

          className="
            scroll-contained min-h-0
            min-w-0 flex-1
            overflow-y-auto
            overflow-x-hidden
            focus:outline-none
          "

        >

          <div
            className="
              mx-auto w-full min-w-0
              max-w-[1600px]
              p-3 sm:p-6 lg:p-8
            "
          >

            <Outlet />

          </div>

        </main>

      </div>

    </div>
  );

}
