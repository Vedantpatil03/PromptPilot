import { apiRequest } from "./api";

import {
  getAgentConfig,
  getAllAgents,
  normalizeAgentId,
} from "../utils/agentConfig";

// Returns { success, total_agents, agents }.
export function listAgents({ signal } = {}) {
  return apiRequest("/agents", { signal });
}

function isText(value) {
  return typeof value === "string" && Boolean(value.trim());
}

// Keep the backend identity, description, capabilities and availability.
// Local configuration supplies UI styling and suggested task templates.
export function normalizeAgentCatalog(response) {
  if (
    response?.success !== true ||
    !Array.isArray(response.agents) ||
    response.total_agents !== response.agents.length
  ) {
    throw new Error("The backend returned an invalid agent catalog.");
  }

  const seenIds = new Set();

  return response.agents.map((record) => {
    if (
      !isText(record?.agent_id) ||
      !isText(record.name) ||
      !isText(record.description) ||
      !isText(record.status) ||
      !Array.isArray(record.capabilities) ||
      !record.capabilities.every(isText)
    ) {
      throw new Error("The backend returned invalid agent information.");
    }

    const id = normalizeAgentId(record.agent_id);

    if (id === "unknown" || seenIds.has(id)) {
      throw new Error("The backend returned an invalid or duplicate agent identifier.");
    }

    seenIds.add(id);

    const config = getAgentConfig(id);
    const known = config.id !== "unknown";

    return {
      ...config,
      id,
      agent_id: record.agent_id,
      name: record.name,
      shortName: known ? config.shortName : record.name,
      role: known ? config.role : "Registered AI Agent",
      description: record.description,
      detailedDescription: record.description,
      capabilities: [...record.capabilities],
      status: record.status,
    };
  });
}

export async function getLiveAgentCatalog({ signal } = {}) {
  const response = await listAgents({ signal });
  signal?.throwIfAborted();
  return normalizeAgentCatalog(response);
}

// Explicit demonstration-mode catalog; never used after a live API failure.
export function getConfiguredAgentCatalog() {
  return getAllAgents().map((agent) => ({
    ...agent,
    agent_id: agent.id,
    status: "configured",
  }));
}
