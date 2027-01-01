// Turning a paper into the flat list of things a student actually answers.
// Pure functions, no React, so they are easy to test.

import type { AnswerMode, PaperDetail, Question } from "@/api/types";

export interface Answerable {
  question: Question;
  label: string; // full label, e.g. "2(a)"
  sectionCode: string;
  mode: AnswerMode;
  stem: string[]; // the parent questions' wording, for context
}

/**
 * Only leaf questions are answered. A question with sub-questions is just a
 * heading, so its wording is carried down to its parts as `stem`.
 */
export function answerableQuestions(paper: PaperDetail): Answerable[] {
  return paper.sections.flatMap((section) =>
    walk(section.questions, section.code, section.answer_mode, "", []),
  );
}

function walk(
  questions: Question[],
  sectionCode: string,
  mode: AnswerMode,
  parentLabel: string,
  stem: string[],
): Answerable[] {
  return questions.flatMap((question) => {
    const label = parentLabel + question.label;
    if (question.sub_questions.length === 0) {
      return [{ question, label, sectionCode, mode, stem }];
    }
    const deeper = question.text ? [...stem, `${label} ${question.text}`] : stem;
    return walk(question.sub_questions, sectionCode, mode, label, deeper);
  });
}

/** MCQ questions are answered by clicking; everything else by writing. A past
 * paper's own question can be MCQ with no options recorded at all (its real
 * options are only printed on the stored PDF, never transcribed) - it is still
 * answered by clicking, just from DEFAULT_MCQ_OPTION_LABELS instead of its own
 * option text; see optionLabels. */
export function isMcq(item: Answerable): boolean {
  return item.mode === "mcq";
}

/** Sri Lankan A/L MCQ papers print five numbered options - the fallback used when
 * nothing in the paper's own data says otherwise (see optionLabels). */
export const DEFAULT_MCQ_OPTION_LABELS = ["1", "2", "3", "4", "5"];

/** The option labels this paper uses, e.g. 1..5 or A..E. */
export function optionLabels(paper: PaperDetail): string[] {
  for (const item of answerableQuestions(paper)) {
    if (item.question.options?.length) {
      return item.question.options.map((option) => option.label);
    }
  }
  return DEFAULT_MCQ_OPTION_LABELS;
}

export function hasMcq(paper: PaperDetail): boolean {
  return paper.sections.some((section) => section.answer_mode === "mcq");
}

/** A question's marks: its own, or what its parts add up to when it has none. */
export function marksOf(question: Question): number {
  if (question.max_marks !== null) {
    return question.max_marks;
  }
  return question.sub_questions.reduce((total, part) => total + marksOf(part), 0);
}

export interface PaperSize {
  questions: number; // whole questions, as numbered on the paper
  marks: number;
}

/**
 * How big the paper is. A section that says "answer any 2" counts only those 2,
 * since that is all a student can be marked on.
 */
export function paperSize(paper: PaperDetail): PaperSize {
  let questions = 0;
  let marks = 0;
  for (const section of paper.sections) {
    const counted = section.choose_count
      ? section.questions.slice(0, section.choose_count)
      : section.questions;
    questions += counted.length;
    marks += counted.reduce((total, question) => total + marksOf(question), 0);
  }
  return { questions, marks };
}

const MODE_NAMES: Record<AnswerMode, string> = {
  mcq: "Multiple choice",
  structured: "Structured essay",
  essay: "Essay",
};

/** "mcq" -> "Multiple choice": the kind of question, in the paper's own words. */
export function modeName(mode: AnswerMode): string {
  return MODE_NAMES[mode];
}

/** "II-A" -> "Paper II - Part A", the way the real paper names it. */
export function sectionName(code: string): string {
  const known = /^(I{1,2})(?:-([A-D]))?$/.exec(code.trim());
  if (!known) {
    return `Section ${code}`;
  }
  return known[2] ? `Paper ${known[1]} - Part ${known[2]}` : `Paper ${known[1]}`;
}
