import { data } from "react-router";
import type { CourseDecisions } from "~/modules/permissions/course-permissions.server";
import { db } from "~/db";
import { isBookmarked } from "~/lib/bookmarks.server";
import { getNote } from "~/lib/notes.server";
import { renderMarkdown } from "~/lib/markdown.server";
import {
  flattenCourseLessons,
  getCourseWithDetails,
  getLessonById,
  getModuleById,
  getUserById,
} from "./course";
import { loadLearnerProgress } from "./learner-progress";
import { loadLessonQuiz } from "./lesson-quiz";
import { getLessonThread, renderThread } from "./thread";

type FoundDecisions = Extract<CourseDecisions, { found: true }>;
type CourseWithDetails = NonNullable<ReturnType<typeof getCourseWithDetails>>;
type Lesson = NonNullable<ReturnType<typeof getLessonById>>;
type Module = NonNullable<ReturnType<typeof getModuleById>>;

/**
 * Everything the lesson page shows for one lesson. Someone who may not view
 * the content gets the locked shape; everyone else gets the full lesson.
 * Throws 404 when the lesson or its module is missing.
 */
export async function loadLessonPage(
  decisions: FoundDecisions,
  lessonId: number
) {
  const courseWithDetails = getCourseWithDetails(decisions.course.id);
  const lesson = getLessonById(lessonId);
  const mod = lesson ? getModuleById(lesson.moduleId) : undefined;
  if (!courseWithDetails || !lesson || !mod) {
    throw data("Lesson not found", { status: 404 });
  }

  // Someone who can't view the content gets the lesson's title, its module and
  // the course outline — never the body, video or quiz — plus the reason, so
  // the page can show the right call to action.
  if (!decisions.view.allowed) {
    return {
      view: "locked" as const,
      ...outline(courseWithDetails, mod),
      lesson: { id: lesson.id, title: lesson.title },
      enrolled: decisions.enrolled,
      lockedReason: decisions.view.reason,
    };
  }

  return loadFullLesson(decisions, { courseWithDetails, lesson, mod });
}

function outline(courseWithDetails: CourseWithDetails, mod: Module) {
  return {
    course: {
      id: courseWithDetails.id,
      title: courseWithDetails.title,
      slug: courseWithDetails.slug,
    },
    curriculum: courseWithDetails.modules.map((m) => ({
      id: m.id,
      title: m.title,
      lessons: m.lessons.map((l) => ({ id: l.id, title: l.title })),
    })),
    module: { id: mod.id, title: mod.title },
  };
}

async function loadFullLesson(
  decisions: FoundDecisions,
  found: { courseWithDetails: CourseWithDetails; lesson: Lesson; mod: Module }
) {
  const { course, person, enrolled, take, manage } = decisions;
  const { courseWithDetails, lesson, mod } = found;
  const currentUserId = person?.id ?? null;

  // Progress is recorded only for people who can take the course, so a
  // Student under a Country Lock gets none.
  const progress = loadLearnerProgress(
    currentUserId && take.allowed ? currentUserId : null,
    lesson,
    course.id
  );

  // Everything from here on is behind the can-view-content bar:
  // comments, Bookmarks and Notes are confidential to the course.
  const instructor = getUserById(course.instructorId);
  const comments = await renderThread(getLessonThread(lesson.id));
  const bookmarked = currentUserId
    ? isBookmarked(db, currentUserId, lesson.id)
    : false;
  const note = currentUserId
    ? getNote(db, currentUserId, lesson.id)
    : undefined;

  const contentHtml = lesson.content
    ? await renderMarkdown(lesson.content)
    : null;

  return {
    view: "full" as const,
    ...outline(courseWithDetails, mod),
    lesson,
    contentHtml,
    ...progress,
    enrolled,
    currentUserId,
    ...adjacentLessons(courseWithDetails, lesson.id),
    ...loadLessonQuiz(lesson.id, currentUserId),
    comments,
    canModerate: manage.allowed,
    instructorName: instructor?.name ?? "your instructor",
    bookmarked,
    note: note ? { body: note.body, updatedAt: note.updatedAt } : null,
  };
}

function adjacentLessons(
  courseWithDetails: CourseWithDetails,
  lessonId: number
) {
  const allLessons = flattenCourseLessons(courseWithDetails);
  const currentIndex = allLessons.findIndex((l) => l.id === lessonId);
  const prevLesson = currentIndex > 0 ? allLessons[currentIndex - 1] : null;
  const nextLesson =
    currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1] : null;
  return { prevLesson, nextLesson };
}
