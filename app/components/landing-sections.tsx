import { Link } from "react-router";
import { ArrowRight, BookOpen, GraduationCap, PlayCircle } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "~/components/ui/button";
import type {
  LandingStats as Stats,
  Topic,
} from "~/modules/landing-page/index.server";

export function LandingHero({
  topics,
  isSignedIn,
}: {
  topics: Topic[];
  isSignedIn: boolean;
}) {
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-20 lg:grid-cols-[3fr_2fr] lg:py-28">
      <div>
        <p className="mb-4 text-sm font-semibold uppercase tracking-wider text-primary">
          Courses for developers
        </p>
        <h1 className="text-5xl font-bold tracking-tight sm:text-6xl">
          Learn to code,
          <br />
          <span className="text-muted-foreground">at your own pace</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg text-muted-foreground">
          Structured courses built by experienced instructors. Track your
          progress, take quizzes, and build real-world skills.
        </p>
        <div className="mt-10 flex flex-wrap items-center gap-4">
          <Button asChild size="lg">
            <Link to="/courses">
              Browse Courses
              <ArrowRight className="ml-2 size-4" />
            </Link>
          </Button>
          {!isSignedIn && (
            <Button asChild size="lg" variant="outline">
              <Link to="/signup">Create an account</Link>
            </Button>
          )}
        </div>
      </div>
      {topics.length > 0 && <TopicList topics={topics} />}
    </section>
  );
}

function TopicList({ topics }: { topics: Topic[] }) {
  return (
    <nav
      aria-label="Explore by topic"
      className="rounded-xl border border-border bg-card p-6 shadow-sm"
    >
      <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
        Explore by topic
      </h2>
      <ul className="mt-4 divide-y divide-border">
        {topics.map((topic) => (
          <li key={topic.slug}>
            <Link
              to={`/courses?category=${encodeURIComponent(topic.slug)}`}
              className="group flex items-center justify-between py-3"
            >
              <span className="font-medium group-hover:text-primary">
                {topic.name}
              </span>
              <span className="flex items-center gap-2 text-sm text-muted-foreground">
                {pluralise(topic.courseCount, "course")}
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function LandingStats({ stats }: { stats: Stats }) {
  return (
    <section className="border-y border-border bg-muted/50 py-12">
      <dl className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-6 sm:grid-cols-3">
        <Stat icon={BookOpen} value={stats.courseCount} label="Courses" />
        <Stat icon={GraduationCap} value={stats.topicCount} label="Topics" />
        <Stat icon={PlayCircle} value={stats.lessonCount} label="Lessons" />
      </dl>
    </section>
  );
}

function Stat({
  icon: Icon,
  value,
  label,
}: {
  icon: LucideIcon;
  value: number;
  label: string;
}) {
  return (
    <div className="flex items-center gap-4">
      <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-primary/10">
        <Icon className="size-6 text-primary" />
      </div>
      <div className="flex flex-col-reverse">
        <dt className="text-sm text-muted-foreground">{label}</dt>
        <dd className="text-2xl font-bold">{value}</dd>
      </div>
    </div>
  );
}

export function LandingFooter() {
  return (
    <footer className="border-t border-border py-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 text-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-semibold">Cadence</p>
          <p className="text-muted-foreground">
            Learn to code at your own pace.
          </p>
        </div>
        <Link
          to="/courses"
          className="font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          Browse all courses
        </Link>
      </div>
    </footer>
  );
}

function pluralise(count: number, noun: string) {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}
