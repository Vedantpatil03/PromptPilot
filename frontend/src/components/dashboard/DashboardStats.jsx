import {
  Layers,
  CheckCircle2,
  Bot,
  FolderOpen,
} from "lucide-react";

import StatCard from "./StatCard";


// ========================================
// DASHBOARD STATISTICS
// ========================================

export default function DashboardStats({
  stats = {},
  loading = false,
}) {

  const statistics = [

    {
      id: "total-tasks",
      title: "Total Tasks",
      value: stats.totalTasks ?? null,
      description: "All task executions",
      icon: Layers,
      variant: "primary",
    },

    {
      id: "completed-tasks",
      title: "Completed Tasks",
      value: stats.completedTasks ?? null,
      description: "Successfully completed tasks",
      icon: CheckCircle2,
      variant: "success",
    },

    {
      id: "ai-agents",
      title: "AI Agents",
      value: stats.totalAgents ?? null,
      description: "Specialized AI agents",
      icon: Bot,
      variant: "purple",
    },

    {
      id: "generated-files",
      title: "Generated Files",
      value: stats.generatedFiles ?? null,
      description: "Documents and generated outputs",
      icon: FolderOpen,
      variant: "blue",
    },

  ];


  return (
    <section aria-label="Workspace statistics">

      <div className="grid grid-cols-1
                      gap-4 sm:grid-cols-2
                      xl:grid-cols-4">

        {statistics.map((item) => (

          <StatCard
            key={item.id}
            title={item.title}
            value={item.value}
            description={item.description}
            icon={item.icon}
            variant={item.variant}
            loading={loading}
          />

        ))}

      </div>

    </section>
  );
}