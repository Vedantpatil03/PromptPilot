
import {
  useLayoutEffect,
  useId,
  useRef,
} from "react";

import { X } from "lucide-react";


// ========================================
// MODAL SIZE CONFIGURATION
// ========================================

const sizes = {

  sm: "max-w-sm",

  md: "max-w-lg",

  lg: "max-w-2xl",

  xl: "max-w-4xl",

};


// ========================================
// REUSABLE MODAL COMPONENT
// ========================================

export default function Modal({

  open = false,

  onClose,

  title = "Information",

  children,

  footer,

  size = "md",

  closeOnBackdrop = true,

}) {

  const dialogRef = useRef(null);

  const titleRef = useRef(null);

  const contentRef = useRef(null);

  const previousFocusRef = useRef(null);

  const backdropPointerRef = useRef(false);

  const titleId = useId();


  // ======================================
  // DIALOG LIFECYCLE AND FOCUS MANAGEMENT
  // ======================================

  useLayoutEffect(() => {

    const dialog = dialogRef.current;

    if (!dialog || !open) {
      return;
    }


    // Remember the previously focused element.

    previousFocusRef.current =
      document.activeElement;


    // Open the native modal dialog.

    if (!dialog.open) {

      dialog.showModal();

    }


    // Reset content scroll position.

    if (contentRef.current) {

      contentRef.current.scrollTop = 0;

      contentRef.current.scrollLeft = 0;

    }


    // Focus the dialog title initially.

    titleRef.current?.focus({

      preventScroll: true,

    });


    // Preserve the existing body scroll state.

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow =
      "hidden";


    // Close dialog and restore focus.

    return () => {

      if (dialog.open) {

        dialog.close();

      }

      document.body.style.overflow =
        previousOverflow;


      const previousElement =
        previousFocusRef.current;

      previousFocusRef.current = null;


      if (

        previousElement instanceof HTMLElement &&

        previousElement.isConnected &&

        !previousElement.matches(":disabled") &&

        previousElement.getClientRects().length > 0

      ) {

        previousElement.focus({

          preventScroll: true,

        });

      }

    };

  }, [open]);


  // ======================================
  // CLOSE DIALOG
  // ======================================

  function requestClose() {

    if (typeof onClose === "function") {

      onClose();

    }

  }


  // ======================================
  // ESCAPE KEY HANDLING
  // ======================================

  function handleCancel(event) {

    event.preventDefault();

    requestClose();

  }


  // ======================================
  // BACKDROP POINTER HANDLING
  // ======================================

  function handlePointerDown(event) {

    backdropPointerRef.current =

      event.target === event.currentTarget;

  }


  // ======================================
  // BACKDROP CLICK HANDLING
  // ======================================

  function handleBackdropClick(event) {

    const startedOnBackdrop =
      backdropPointerRef.current;

    backdropPointerRef.current = false;


    if (

      closeOnBackdrop &&

      startedOnBackdrop &&

      event.target === event.currentTarget

    ) {

      requestClose();

    }

  }


  // ======================================
  // MODAL INTERFACE
  // ======================================

  return (
    <dialog

      ref={dialogRef}

      aria-labelledby={titleId}

      aria-modal="true"

      onCancel={handleCancel}

      onPointerDown={handlePointerDown}

      onPointerCancel={() => {

        backdropPointerRef.current = false;

      }}

      onClick={handleBackdropClick}

      className={[

        "fixed inset-0 m-auto",

        "w-[calc(100%-1.5rem)]",

        "sm:w-[calc(100%-2rem)]",

        "max-w-full overflow-hidden",

        "rounded-2xl border border-border",

        "bg-surface p-0 text-foreground",

        "shadow-2xl backdrop:bg-black/60",

        sizes[size] || sizes.md,

      ].join(" ")}

      style={{

        maxHeight:
          "calc(100vh - 1.5rem)",

      }}

    >

      <div

        className="
          flex min-h-0 min-w-0 flex-col
          max-h-[calc(100vh-1.5rem)]
          supports-[height:100dvh]:max-h-[calc(100dvh-1.5rem)]
        "

      >

        {/* ===============================
            MODAL HEADER
        =============================== */}

        <div

          className="
            flex min-w-0 shrink-0
            items-center justify-between
            gap-3 border-b border-border
            px-4 py-3 sm:px-6 sm:py-4
          "

        >

          <h2

            ref={titleRef}

            id={titleId}

            tabIndex={-1}

            className="
              min-w-0 flex-1 break-words
              text-base font-semibold
              text-foreground sm:text-lg
              [overflow-wrap:anywhere]
              focus:outline-none
            "

          >

            {title}

          </h2>


          {typeof onClose === "function" && (

            <button

              type="button"

              className="
                btn-icon h-10 w-10
                shrink-0
                focus-visible:ring-offset-2
                focus-visible:ring-offset-surface
              "

              onClick={requestClose}

              aria-label="Close dialog"

              title="Close dialog"

            >

              <X

                size={20}

                aria-hidden="true"

              />

            </button>

          )}

        </div>


        {/* ===============================
            SCROLLABLE MODAL CONTENT
        =============================== */}

        <div

          ref={contentRef}

          className="
            scroll-contained
            min-h-0 min-w-0 flex-1
            overflow-y-auto overflow-x-hidden
            px-4 py-4 sm:px-6 sm:py-5
            [overflow-wrap:anywhere]
          "

        >

          {children}

        </div>


        {/* ===============================
            MODAL FOOTER
        =============================== */}

        {footer && (

          <div

            className="
              flex min-w-0 shrink-0
              flex-wrap items-center
              justify-end gap-2
              border-t border-border
              bg-surface px-4 py-3
              sm:gap-3 sm:px-6 sm:py-4
              [&>button]:w-full
              sm:[&>button]:w-auto
            "

          >

            {footer}

          </div>

        )}

      </div>

    </dialog>
  );

}
