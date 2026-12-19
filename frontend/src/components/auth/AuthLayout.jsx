import { Bot, Moon, Sun, Workflow, FileText, BarChart3 } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";

export default function AuthLayout({ title, description, children }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <main className="h-dvh overflow-y-auto bg-background text-foreground">
      <div className="mx-auto grid min-h-full max-w-[1440px] lg:grid-cols-[1fr_1fr]">
        <section className="hidden min-h-full flex-col justify-between overflow-hidden border-r border-border bg-surface p-12 lg:flex xl:p-16">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-500 text-white">
              <Bot size={28} aria-hidden="true" />
            </span>
            <span className="text-xl font-bold tracking-tight">PromptPilot</span>
          </div>
          <div className="max-w-lg space-y-8">
            <h2 className="text-4xl font-bold leading-tight tracking-tight xl:text-5xl">
              Turn your ideas into finished work.
            </h2>
            <div className="space-y-3">
              {[
                [Workflow, "Automated task execution"],
                [FileText, "Research, writing and document generation"],
                [BarChart3, "Data analysis and visualizations"],
              ].map(([Icon, label]) => (
                <div key={label} className="flex items-center gap-4 rounded-xl border border-border bg-background p-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-500/10 text-primary-500">
                    <Icon size={22} aria-hidden="true" />
                  </span>
                  <span className="text-sm font-medium">{label}</span>
                </div>
              ))}
            </div>
          </div>
          <p className="text-sm text-muted">Your personal AI agent workspace.</p>
        </section>

        <section className="relative flex min-w-0 items-center justify-center px-5 py-12 sm:px-10">
          <button type="button" className="btn-icon absolute right-5 top-5 h-11 w-11 border border-border bg-surface"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          >
            {isDark ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
          </button>
          <div className="w-full max-w-md space-y-6">
            <div className="flex items-center gap-3 lg:hidden">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-500 text-white">
                <Bot size={23} aria-hidden="true" />
              </span>
              <span className="font-bold">PromptPilot</span>
            </div>
            <div className="space-y-2">
              <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
              <p className="text-sm leading-relaxed text-muted">{description}</p>
            </div>
            {children}
          </div>
        </section>
      </div>
    </main>
  );
}
