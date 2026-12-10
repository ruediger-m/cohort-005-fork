import type { LessonPage } from "~/modules/lesson-page/index.server";
import { useFetcher } from "react-router";
import { CommentThread } from "~/components/comment-thread";
import { Card, CardContent } from "~/components/ui/card";
import { YouTubePlayer } from "~/components/youtube-player";
import { CurriculumSidebar } from "./curriculum-sidebar";
import { LessonBreadcrumb } from "./lesson-breadcrumb";
import { LessonCompletion } from "./lesson-completion";
import { LessonHeader } from "./lesson-header";
import { LessonNote } from "./lesson-note";
import { LessonPager } from "./lesson-pager";
import { QuizSection } from "./quiz-section";
import { useAutoplay } from "./use-autoplay";

type FullLessonData = Extract<LessonPage, { view: "full" }>;

export function FullLesson({ data }: { data: FullLessonData }) {
  const { course, lesson, enrolled, currentUserId } = data;
  const isLearner = enrolled && !!currentUserId;

  return (
    <div className="flex">
      <CurriculumSidebar
        course={course}
        curriculum={data.curriculum}
        currentLessonId={lesson.id}
        lessonProgressMap={data.lessonProgressMap}
        enrolled={enrolled}
      />

      <div className="flex-1 p-6 lg:p-8">
        <LessonBreadcrumb
          course={course}
          mod={data.module}
          lessonTitle={lesson.title}
        />

        <div className="mx-auto max-w-4xl">
          <LessonHeader
            lesson={lesson}
            bookmarked={currentUserId ? data.bookmarked : null}
          />
          <LessonVideo data={data} />

          {/* Note — under the video, so the Student can write while they watch */}
          {currentUserId && <LessonNote key={lesson.id} note={data.note} />}

          <LessonContent contentHtml={data.contentHtml} lesson={lesson} />

          {data.quiz && isLearner && (
            <LessonQuiz
              lessonId={lesson.id}
              quiz={data.quiz}
              bestAttempt={data.bestAttempt}
            />
          )}

          <LessonFooter data={data} />
        </div>
      </div>
    </div>
  );
}

function LessonFooter({ data }: { data: FullLessonData }) {
  const { course, lesson } = data;
  return (
    <>
      {data.enrolled && data.currentUserId && (
        <div className="mb-8">
          <LessonCompletion
            lessonId={lesson.id}
            courseSlug={course.slug}
            lessonStatus={data.lessonStatus}
            nextLesson={data.nextLesson}
          />
        </div>
      )}

      {/* Questions & Discussion — confidential to people with access */}
      <CommentThread
        comments={data.comments}
        currentUserId={data.currentUserId}
        canModerate={data.canModerate}
        canPost
        instructorName={data.instructorName}
      />

      <LessonPager
        course={course}
        prevLesson={data.prevLesson}
        nextLesson={data.nextLesson}
      />
    </>
  );
}

function LessonVideo({ data }: { data: FullLessonData }) {
  const [autoplay, toggleAutoplay] = useAutoplay();
  const { lesson } = data;
  if (!lesson.videoUrl) return null;

  return (
    <YouTubePlayer
      videoUrl={lesson.videoUrl}
      lessonId={lesson.id}
      title={lesson.title}
      startPosition={data.lastWatchPosition}
      durationMinutes={lesson.durationMinutes}
      watchProgress={data.watchProgress}
      trackingEnabled={data.enrolled && !!data.currentUserId}
      autoplay={autoplay}
      onToggleAutoplay={toggleAutoplay}
    />
  );
}

function LessonContent({
  contentHtml,
  lesson,
}: {
  contentHtml: string | null;
  lesson: { videoUrl: string | null };
}) {
  if (contentHtml) {
    return (
      <div
        className="prose prose-neutral dark:prose-invert mb-8 max-w-none"
        // oxlint-disable-next-line react/no-danger -- the instructor wrote this Markdown
        dangerouslySetInnerHTML={{ __html: contentHtml }}
      />
    );
  }
  if (lesson.videoUrl) return null;

  return (
    <Card className="mb-8">
      <CardContent className="py-12 text-center text-muted-foreground">
        No content has been added to this lesson yet.
      </CardContent>
    </Card>
  );
}

function LessonQuiz({
  lessonId,
  quiz,
  bestAttempt,
}: {
  lessonId: number;
  quiz: NonNullable<FullLessonData["quiz"]>;
  bestAttempt: FullLessonData["bestAttempt"];
}) {
  const quizFetcher = useFetcher({ key: `quiz-${lessonId}` });
  return (
    <QuizSection
      quiz={quiz}
      bestAttempt={bestAttempt}
      quizResult={quizFetcher.data?.quizResult ?? null}
      quizFetcher={quizFetcher}
      isSubmitting={quizFetcher.state !== "idle"}
    />
  );
}
