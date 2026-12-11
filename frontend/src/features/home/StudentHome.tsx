import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { myAttempts } from "@/api/attempts";
import { getPlans, getSchedule } from "@/api/planning";
import { myPapers, practiceMastery } from "@/api/practice";
import type { AuthUser } from "@/api/types";
import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Hero } from "@/components/Hero";
import { formatActivity, formatTopicName } from "@/features/planning/taskLabels";
import { useApi } from "@/hooks/useApi";
import { paperTitle, when } from "@/lib/format";
import { practiceLink } from "@/lib/links";

import { beingMarked, firstName, lastMarked, nextTask, weakest } from "./homeData";

const WEAK_TOPICS_SHOWN = 3;

/**
 * What a signed-in student sees at "/": one card per part of the system.
 *
 * Each card loads on its own, so one service being down never blanks the page.
 */
export function StudentHome({ user }: { readonly user: AuthUser }) {
  return (
    <div className="space-y-8">
      <Hero eyebrow="A/L Chemistry" title={`Welcome back, ${firstName(user.name)}`}>
        <p>Here is where you are today, and what to do next.</p>
      </Hero>

      <ul className="grid gap-5 md:grid-cols-2">
        <li>
          <TodayPlanCard />
        </li>
        <li>
          <LastResultCard />
        </li>
        <li>
          <WeakTopicsCard />
        </li>
        <li>
          <KeepLearningCard />
        </li>
      </ul>
    </div>
  );
}

interface HomeCardProps {
  readonly title: string;
  readonly children: ReactNode;
  readonly actions: ReactNode;
}

function HomeCard({ title, children, actions }: HomeCardProps) {
  return (
    <Card className="flex h-full flex-col">
      <h2 className="text-xs font-semibold uppercase tracking-[0.15em] text-brand-600">{title}</h2>
      <div className="mt-3 flex-1 text-sm text-slate-600">{children}</div>
      <div className="mt-5 flex flex-wrap gap-2">{actions}</div>
    </Card>
  );
}

/** A button that goes to another page. */
function Go({ to, children, quiet = false }: { to: string; children: string; quiet?: boolean }) {
  return (
    <Link to={to}>
      <Button size="sm" variant={quiet ? "secondary" : "primary"}>
        {children}
      </Button>
    </Link>
  );
}

function Loading() {
  return <p className="text-slate-400">Loading...</p>;
}

/** The main line of a card, e.g. the task or the paper it is about. */
function Headline({ children }: { readonly children: ReactNode }) {
  return <p className="text-base font-semibold text-slate-900">{children}</p>;
}

async function loadNextTask() {
  const { plans } = await getPlans();
  const plan = plans[0];
  if (!plan) {
    return { hasPlan: false, task: null };
  }
  const schedule = await getSchedule(plan.id);
  return { hasPlan: true, task: nextTask(schedule.tasks, new Date()) };
}

function TodayPlanCard() {
  const { data, error, loading } = useApi(loadNextTask, []);
  const needsPlan = data !== null && !data.hasPlan;

  return (
    <HomeCard
      title="Today's plan"
      actions={
        needsPlan ? (
          <Go to="/planning/setup">Make a plan</Go>
        ) : (
          <Go to="/planning/plan">Open plan</Go>
        )
      }
    >
      {loading && <Loading />}
      {error && <p>The study planner is not answering right now. Try again in a moment.</p>}
      {needsPlan && <p>No study plan yet. Make one and your next task shows here.</p>}
      {data?.hasPlan && !data.task && <p>No tasks waiting. You are up to date.</p>}
      {data?.task && (
        <>
          <Headline>{formatTopicName(data.task)}</Headline>
          <p className="mt-1">
            {formatActivity(data.task.activity)} - {data.task.duration_min} min
          </p>
          <p className="mt-1 text-xs text-slate-500">Starts {when(data.task.start_at)}</p>
        </>
      )}
    </HomeCard>
  );
}

async function loadResults(signal: AbortSignal) {
  const [attempts, papers] = await Promise.all([myAttempts(signal), myPapers(signal)]);
  return { attempts, papers };
}

function LastResultCard() {
  const { data, error, loading } = useApi(loadResults, []);
  const marked = data ? lastMarked(data.attempts) : null;
  const waiting = data ? beingMarked(data.attempts) : 0;
  const nothingYet = data?.attempts.length === 0;

  return (
    <HomeCard
      title="Last result"
      actions={
        nothingYet ? <Go to="/papers">Browse papers</Go> : <Go to="/my-results">See results</Go>
      }
    >
      {loading && <Loading />}
      {error && <p>The marking service is not answering right now. Try again in a moment.</p>}
      {nothingYet && <p>No papers attempted yet. Do one and your marks show here.</p>}
      {data && marked && (
        <>
          <Headline>
            <Link to={`/attempts/${marked.id}`} className="hover:text-brand-700 hover:underline">
              {paperTitle(marked, data.papers)}
            </Link>
          </Headline>
          <p className="mt-1 flex flex-wrap items-center gap-2">
            <span>
              <strong className="text-slate-900">{marked.score ?? 0}</strong> / {marked.max_score}
            </span>
            {marked.score_is_provisional && <Badge tone="warn">may still change</Badge>}
          </p>
          <p className="mt-1 text-xs text-slate-500">Marked {when(marked.marked_at)}</p>
        </>
      )}
      {data && !marked && !nothingYet && waiting === 0 && (
        <p>No marked paper yet. Hand one in and your marks show here.</p>
      )}
      {waiting > 0 && (
        <p className={marked ? "mt-3" : ""}>
          {waiting === 1 ? "1 paper is" : `${waiting} papers are`} still being marked.
        </p>
      )}
    </HomeCard>
  );
}

function WeakTopicsCard() {
  const { data, error, loading } = useApi(practiceMastery, []);
  const topics = data ? weakest(data, WEAK_TOPICS_SHOWN) : [];

  return (
    <HomeCard
      title="Weak topics"
      actions={<Go to={practiceLink(topics.map((topic) => topic.topic_code))}>Practise</Go>}
    >
      {loading && <Loading />}
      {error && <p>The marking service is not answering right now. Try again in a moment.</p>}
      {data && topics.length === 0 && (
        <p>Nothing yet. Your weakest topics show here after your first marked paper.</p>
      )}
      {topics.length > 0 && (
        <ul className="space-y-2.5">
          {topics.map((topic) => (
            <li key={topic.topic_code}>
              <div className="flex items-baseline justify-between gap-3">
                <Link
                  to={practiceLink([topic.topic_code])}
                  className="font-medium text-slate-900 hover:text-brand-700 hover:underline"
                  aria-label={`Practise ${topic.topic_name}`}
                >
                  {topic.topic_name}
                </Link>
                <span className="shrink-0 text-xs text-slate-500">
                  {Math.round(topic.accuracy_pct ?? 0)}%
                </span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-slate-100" aria-hidden="true">
                <div
                  className="h-full rounded-full bg-brand-600"
                  style={{ width: `${Math.round(topic.accuracy_pct ?? 0)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </HomeCard>
  );
}

function KeepLearningCard() {
  return (
    <HomeCard
      title="Keep learning"
      actions={
        <>
          <Go to="/lab">Open lab</Go>
          <Go to="/tutor" quiet>
            Ask tutor
          </Go>
        </>
      }
    >
      <p>
        Practise a practical step by step in the virtual lab, or ask the tutor about anything you
        are stuck on.
      </p>
    </HomeCard>
  );
}
