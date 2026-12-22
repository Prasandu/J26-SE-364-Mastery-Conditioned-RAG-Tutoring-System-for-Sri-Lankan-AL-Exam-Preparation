// How a planned task is named on screen. No React in here, so the home page can use it too.

import { practiceLink } from "@/lib/links";
import { assessmentCodesFor } from "@/lib/topicRegistry";

export function formatTopicName(task: {
  topic_id: string;
  reason_details?: { topic?: string; sub_topic?: string | null } | null;
}): string {
  if (task.reason_details?.topic) {
    return task.reason_details.sub_topic
      ? `${task.reason_details.topic}, ${task.reason_details.sub_topic}`
      : task.reason_details.topic;
  }
  let clean = task.topic_id.replace(/^[a-z]+-u\d+-?/i, "");
  if (!clean || clean === task.topic_id) {
    clean = task.topic_id.replace(/^[a-z]+-/i, "");
  }
  const words = clean.split(/[-_]/).filter(Boolean);
  if (words.length > 0) {
    return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  }
  return task.topic_id;
}

const activityLabels: Record<string, string> = {
  theory: "Learn the theory",
  guided_practice: "Guided practice",
  structured_questions: "Structured questions",
  past_paper: "Past-paper practice",
  error_review: "Review mistakes",
  spaced_revision: "Quick revision",
  recovery_revision: "Recovery revision",
};

export function formatActivity(activity: string): string {
  if (activityLabels[activity]) return activityLabels[activity];
  const words = activity.replace(/_/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export interface TaskLink {
  to: string;
  label: string;
}

/**
 * Where in the rest of the system a task is done, by what kind of task it is.
 * Null when the tutor link next to it already covers the task (theory, revision).
 */
export function activityLink(task: { activity: string; topic_id: string }): TaskLink | null {
  switch (task.activity) {
    case "past_paper":
      return { to: "/papers", label: "Open the past papers" };
    case "structured_questions": {
      // Practice opens on this topic only when the reviewed topic map knows it.
      const codes = assessmentCodesFor(task.topic_id);
      return {
        to: practiceLink(codes),
        label: codes.length > 0 ? "Make a practice paper on this topic" : "Make a practice paper",
      };
    }
    case "guided_practice":
      return { to: "/tutor/practice", label: "Open guided practice with the tutor" };
    case "error_review":
      return { to: "/my-results", label: "Open my marked papers" };
    default:
      return null;
  }
}
