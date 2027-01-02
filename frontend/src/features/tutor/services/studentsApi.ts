import { authFetch, requestJson } from "./apiClient";
import type { Dashboard, InterventionHistoryItem } from "../types/dashboard";
import type { Intervention } from "../types/intervention";
import type { WivaranaReport } from "../types/report";

import { API_BASE_URL } from "./config";

export async function getInterventions(studentId: string): Promise<Intervention[]> {
  const res = await authFetch(`${API_BASE_URL}/api/v1/students/${studentId}/interventions`);
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}

export async function getDashboard(studentId: string): Promise<Dashboard> {
  const res = await authFetch(`${API_BASE_URL}/api/v1/students/${studentId}/dashboard`);
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}

export async function getInterventionHistory(
  studentId: string,
): Promise<InterventionHistoryItem[]> {
  const res = await authFetch(`${API_BASE_URL}/api/v1/students/${studentId}/intervention-history`);
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}

export function getWivaranaReport(studentId: string): Promise<WivaranaReport> {
  return requestJson(`/api/v1/students/${studentId}/wivarana-report`);
}
