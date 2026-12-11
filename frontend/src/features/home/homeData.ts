// Picks what the student home cards show out of what the services return.
// No React in here, so it is easy to test.

import type { ScheduledTask } from "@/api/planning";
import type { Attempt, TopicMastery } from "@/api/types";

/** The next task still to do: the earliest planned one from the start of today on. */
export function nextTask(tasks: ScheduledTask[], now: Date): ScheduledTask | null {
  const dayStart = new Date(now);
  dayStart.setHours(0, 0, 0, 0);

  const waiting = tasks
    .filter((task) => task.status === "planned" && startTime(task) >= dayStart.getTime())
    .sort((first, second) => startTime(first) - startTime(second));
  return waiting[0] ?? null;
}

function startTime(task: ScheduledTask): number {
  return new Date(task.start_at).getTime();
}

/** The newest attempt that has its marks. `attempts` arrives newest first. */
export function lastMarked(attempts: Attempt[]): Attempt | null {
  return attempts.find((attempt) => attempt.status === "marked") ?? null;
}

/** How many handed-in papers are still being marked. */
export function beingMarked(attempts: Attempt[]): number {
  return attempts.filter((attempt) => attempt.status === "submitted").length;
}

/** The lowest-scoring topics. A topic never attempted is not a weak one, so it is left out. */
export function weakest(mastery: TopicMastery[], count: number): TopicMastery[] {
  return mastery
    .filter((topic) => topic.accuracy_pct !== null)
    .sort((first, second) => (first.accuracy_pct ?? 0) - (second.accuracy_pct ?? 0))
    .slice(0, count);
}

/** "Nimal Perera" -> "Nimal", for the greeting. */
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? "";
}
