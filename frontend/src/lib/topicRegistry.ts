// The reviewed topic map between components (DAT-009). No React in here.
//
// The planner and the assessment name topics differently. The only bridge is
// shared/contracts/topic-registry.v1.json, and only the aliases a Chemistry
// reviewer approved count - the same rule the planner applies to marks. A code
// with no approved alias is not guessed: the caller gets nothing and shows a
// plain link instead.

import registry from "../../../shared/contracts/topic-registry.v1.json";
import catalogue from "../../../shared/contracts/topics.json";

export interface TopicAlias {
  source: string;
  code: string;
  topicId: string;
  status: string;
}

export interface CatalogueNode {
  id: string;
  topics?: CatalogueNode[];
}

/** The topic itself, then each topic above it, up to its unit. */
export function withParents(topicId: string, units: CatalogueNode[]): string[] {
  function find(nodes: CatalogueNode[], above: string[]): string[] | null {
    for (const node of nodes) {
      if (node.id === topicId) {
        return [node.id, ...above];
      }
      const below = find(node.topics ?? [], [node.id, ...above]);
      if (below) {
        return below;
      }
    }
    return null;
  }
  return find(units, []) ?? [];
}

/**
 * The assessment topic codes that stand for a planner topic. When the topic has
 * none of its own, the nearest topic above it answers, so a part of a unit leads
 * to that whole unit - broader, never a different topic.
 */
export function assessmentCodesFor(
  plannerTopicId: string,
  aliases: TopicAlias[] = registry.aliases,
  units: CatalogueNode[] = catalogue.units,
): string[] {
  const approved = aliases.filter(
    (alias) => alias.source === "assessment" && alias.status === "approved",
  );
  for (const topicId of withParents(plannerTopicId, units)) {
    const codes = approved.filter((alias) => alias.topicId === topicId).map((alias) => alias.code);
    if (codes.length > 0) {
      return codes;
    }
  }
  return [];
}
