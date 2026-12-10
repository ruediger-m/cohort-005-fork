import { loadLessonPage } from "./lib/load";

export { loadLessonPage } from "./lib/load";
export { markLessonComplete } from "./lib/progress";
export { getCommentById as findComment } from "./lib/thread";
export { computeResult as scoreQuiz, getQuizById } from "./lib/quiz";

/** What the lesson page renders: the locked or the full view of a lesson. */
export type LessonPage = Awaited<ReturnType<typeof loadLessonPage>>;
