// Which papers the papers page shows, in what order, and how far the student has got
// with each. Pure functions, no React, so they are easy to test.

import type { Attempt, PaperSummary } from "@/api/types";

import { paperSubtitle } from "./format";

export type PaperGroup = "all" | "practice" | "past" | "model";
export type PaperSort = "newest" | "year" | "title";

export const GROUPS: readonly { key: PaperGroup; label: string }[] = [
  { key: "all", label: "All" },
  { key: "practice", label: "My practice" },
  { key: "past", label: "Past papers" },
  { key: "model", label: "Model papers" },
];

export const SORTS: readonly { key: PaperSort; label: string }[] = [
  { key: "newest", label: "Newest first" },
  { key: "year", label: "Exam year" },
  { key: "title", label: "Title A-Z" },
];

/** The one group a paper belongs to, besides "all". */
function groupOf(paper: PaperSummary): PaperGroup {
  return paper.is_practice ? "practice" : paper.kind;
}

export function inGroup(papers: PaperSummary[], group: PaperGroup): PaperSummary[] {
  return group === "all" ? papers : papers.filter((paper) => groupOf(paper) === group);
}

/** Papers whose title, kind or year has every word typed, in any order. */
export function searchPapers(papers: PaperSummary[], typed: string): PaperSummary[] {
  const words = typed.toLowerCase().split(/\s+/).filter(Boolean);
  return papers.filter((paper) => {
    const text = `${paper.title} ${paperSubtitle(paper)} ${paper.year ?? ""}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

/** A sorted copy. Papers with no date or year go last; ties go to the newer paper. */
export function sortPapers(papers: PaperSummary[], sort: PaperSort): PaperSummary[] {
  const madeAt = (paper: PaperSummary) => Date.parse(paper.created_at ?? "") || 0;
  const newest = (a: PaperSummary, b: PaperSummary) => madeAt(b) - madeAt(a) || b.id - a.id;
  const order = {
    newest,
    year: (a: PaperSummary, b: PaperSummary) => (b.year ?? 0) - (a.year ?? 0) || newest(a, b),
    title: (a: PaperSummary, b: PaperSummary) =>
      a.title.localeCompare(b.title, "en", { numeric: true }) || newest(a, b),
  };
  return [...papers].sort(order[sort]);
}

/** The student's latest attempt at each paper. The service sends attempts newest first. */
export function latestAttempts(attempts: Attempt[]): Map<number, Attempt> {
  const latest = new Map<number, Attempt>();
  for (const attempt of attempts) {
    if (!latest.has(attempt.paper_id)) {
      latest.set(attempt.paper_id, attempt);
    }
  }
  return latest;
}

export interface PaperProgress {
  label: string;
  tone: "neutral" | "good" | "warn";
}

/** "Not started", "In progress", "Being marked", or the marks once they are in. */
export function paperProgress(attempt: Attempt | undefined): PaperProgress {
  if (!attempt) {
    return { label: "Not started", tone: "neutral" };
  }
  if (attempt.status === "in_progress") {
    return { label: "In progress", tone: "warn" };
  }
  if (attempt.status === "submitted" || attempt.score === null) {
    return { label: "Being marked", tone: "neutral" };
  }
  return { label: `Marked ${attempt.score} / ${attempt.max_score}`, tone: "good" };
}
