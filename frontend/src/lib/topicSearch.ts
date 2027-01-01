// Finding a topic in the syllabus by typing part of its name or code.

import type { Topic } from "@/api/types";

export interface UnitMatch {
  unit: Topic;
  // Parts that match when the unit's own name does not, to explain why it is listed.
  matched: Topic[];
}

export function partsOf(unit: Topic, topics: Topic[]): Topic[] {
  return topics.filter((topic) => topic.parent_id === unit.id);
}

/** The units to list for what was typed: all of them when nothing was. */
export function matchingUnits(topics: Topic[], typed: string): UnitMatch[] {
  const words = typed.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (topic: Topic) => {
    const text = `${topic.code} ${topic.name}`.toLowerCase();
    return words.every((word) => text.includes(word));
  };

  const found: UnitMatch[] = [];
  for (const unit of topics.filter((topic) => topic.parent_id === null)) {
    if (matches(unit)) {
      found.push({ unit, matched: [] });
      continue;
    }
    const matched = partsOf(unit, topics).filter(matches);
    if (matched.length > 0) {
      found.push({ unit, matched });
    }
  }
  return found;
}
