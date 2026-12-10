import {
  calculateWatchProgress,
  getLastWatchPosition,
  getLessonProgress,
  getLessonProgressForCourse,
  markLessonInProgress,
} from "./progress";

type LessonForProgress = {
  id: number;
  videoUrl: string | null;
  durationMinutes: number | null;
};

/**
 * Marks the lesson in progress for this learner and reads back their
 * progress: this lesson's status, every lesson's status in the course (for
 * the curriculum sidebar), and the video watch state. Nobody — `null` — gets
 * empty progress and nothing is written.
 */
export function loadLearnerProgress(
  learnerId: number | null,
  lesson: LessonForProgress,
  courseId: number
) {
  const lessonProgressMap: Record<number, string> = {};
  if (learnerId === null) {
    return {
      lessonStatus: null as string | null,
      lastWatchPosition: 0,
      watchProgress: 0,
      lessonProgressMap,
    };
  }

  markLessonInProgress(learnerId, lesson.id);
  const lessonStatus = getLessonProgress(learnerId, lesson.id)?.status ?? null;

  for (const record of getLessonProgressForCourse(learnerId, courseId)) {
    lessonProgressMap[record.lessonId] = record.status;
  }

  return {
    lessonStatus: lessonStatus as string | null,
    ...watchState(learnerId, lesson),
    lessonProgressMap,
  };
}

function watchState(learnerId: number, lesson: LessonForProgress) {
  if (!lesson.videoUrl) return { lastWatchPosition: 0, watchProgress: 0 };

  const lastWatchPosition = getLastWatchPosition(learnerId, lesson.id);
  const videoDurationSeconds = (lesson.durationMinutes ?? 0) * 60;
  const watchProgress =
    videoDurationSeconds > 0
      ? calculateWatchProgress(learnerId, lesson.id, videoDurationSeconds)
      : 0;
  return { lastWatchPosition, watchProgress };
}
