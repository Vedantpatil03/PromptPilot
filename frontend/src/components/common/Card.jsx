
// ========================================
// REUSABLE CARD COMPONENT
// ========================================

export default function Card({

  children,

  title,

  description,

  icon: Icon,

  action,

  interactive = false,

  className = "",

}) {

  const hasHeader = Boolean(

    title ||
    description ||
    Icon ||
    action

  );


  return (
    <div

      className={[

        interactive
          ? "interactive-card"
          : "app-card",

        "min-w-0",

        className,

      ].join(" ")}

    >

      {/* =================================
          CARD HEADER
      ================================= */}

      {hasHeader && (

        <div
          className="
            mb-4 flex min-w-0
            flex-col gap-3
            sm:flex-row
            sm:items-start
            sm:justify-between
            sm:gap-4
          "
        >

          {/* Card title and description */}

          <div
            className="
              flex min-w-0 flex-1
              items-start gap-3
            "
          >

            {Icon && (

              <div
                className="
                  shrink-0 rounded-xl
                  bg-primary-500/10
                  p-2.5 sm:p-3
                "
              >

                <Icon

                  size={22}

                  className="text-primary-500"

                  aria-hidden="true"

                />

              </div>

            )}


            <div className="min-w-0 flex-1">

              {title && (

                <h2
                  className="
                    break-words text-base
                    font-semibold
                    text-foreground
                    [overflow-wrap:anywhere]
                  "
                >

                  {title}

                </h2>

              )}


              {description && (

                <p
                  className="
                    mt-1 break-words
                    text-sm leading-relaxed
                    text-muted
                    [overflow-wrap:anywhere]
                  "
                >

                  {description}

                </p>

              )}

            </div>

          </div>


          {/* Optional card action */}

          {action && (

            <div
              className="
                flex min-w-0 max-w-full
                flex-wrap items-center gap-2
                sm:shrink-0
              "
            >

              {action}

            </div>

          )}

        </div>

      )}


      {/* =================================
          CARD CONTENT
      ================================= */}

      {children}

    </div>
  );

}
