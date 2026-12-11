// Links from one component's page into another's. No React in here.
//
// Only text and the assessment's own topic codes travel in these links. The planner
// uses different topic ids, and the team rule (DAT-009, shared/contracts/
// topic-registry.v1.json) is that one is never guessed from the other.

// The tutor refuses a longer question (MAX_QUESTION_LENGTH in services/tutor).
export const TUTOR_QUESTION_LIMIT = 1000;

/** The practice page, with these assessment topic codes already chosen. */
export function practiceLink(topicCodes: string[]): string {
  if (topicCodes.length === 0) {
    return "/practice";
  }
  return `/practice?${new URLSearchParams({ topics: topicCodes.join(",") }).toString()}`;
}

/** The tutor chat, with this question already typed in. The student still sends it. */
export function askTutorLink(question: string): string {
  const ask = question.trim().slice(0, TUTOR_QUESTION_LIMIT);
  return `/tutor/chat?${new URLSearchParams({ ask }).toString()}`;
}
