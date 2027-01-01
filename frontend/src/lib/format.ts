// Plain helpers. No React in here, so they are easy to test.

import type { Attempt, PaperSummary } from "@/api/types";

export function marks(value: number | null): string {
  if (value === null) {
    return "";
  }
  const rounded = Number.isInteger(value) ? value.toString() : value.toFixed(1);
  return `${rounded} ${value === 1 ? "mark" : "marks"}`;
}

/** What kind of paper this is, in the words a student uses. */
export function paperKind(paper: PaperSummary): string {
  if (paper.is_practice) {
    return "Practice paper";
  }
  return paper.kind === "past" ? "Past paper" : "Model paper";
}

export function paperSubtitle(paper: PaperSummary): string {
  const kind = paperKind(paper);
  // A practice paper is known by when it was made, not by an exam year.
  if (paper.is_practice) {
    return paper.created_at ? `${kind} - made ${when(paper.created_at)}` : kind;
  }
  return paper.year ? `${kind} - ${paper.year}` : kind;
}

/** An attempt carries a paper id, not a title, so the paper list supplies the name. */
export function paperTitle(attempt: Attempt, papers: PaperSummary[]): string {
  const paper = papers.find((other) => other.id === attempt.paper_id);
  return paper ? paper.title : `Paper ${attempt.paper_id}`;
}

/** "1" + "(b)" + "(i)" -> "1(b)(i)", the way the marking scheme writes it. */
export function fullLabel(parentLabel: string, label: string): string {
  return parentLabel + label;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "11 Oct 2026, 14:05" in the reader's own timezone. Built by hand, so it never
 * changes shape between browsers the way toLocaleString does. */
export function when(iso: string | null): string {
  if (!iso) {
    return "";
  }
  const at = new Date(iso);
  if (Number.isNaN(at.getTime())) {
    return iso;
  }
  const pad = (value: number) => String(value).padStart(2, "0");
  const day = `${at.getDate()} ${MONTHS[at.getMonth()]} ${at.getFullYear()}`;
  return `${day}, ${pad(at.getHours())}:${pad(at.getMinutes())}`;
}
