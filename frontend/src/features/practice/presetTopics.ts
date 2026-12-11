// Topics chosen for the student before they touch the page, from a link such as
// /practice?topics=U03_5 (see practiceLink). No React in here.

import type { Topic } from "@/api/types";

/**
 * The codes to start with. A code the syllabus does not have is dropped. A part of a
 * unit brings its unit with it, the same as ticking the unit and then choosing the
 * part by hand - otherwise the list would not show it as chosen.
 */
export function presetTopics(topics: Topic[], asked: string | null): Set<string> {
  const chosen = new Set<string>();
  if (!asked) {
    return chosen;
  }

  for (const code of asked.split(",")) {
    const topic = topics.find((other) => other.code === code.trim());
    if (!topic) {
      continue;
    }
    chosen.add(topic.code);
    const unit = topics.find((other) => other.id === topic.parent_id);
    if (unit) {
      chosen.add(unit.code);
    }
  }
  return chosen;
}
