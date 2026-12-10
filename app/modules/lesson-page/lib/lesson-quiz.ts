import {
  getBestAttempt,
  getQuizByLessonId,
  getQuizWithQuestions,
} from "./quiz";

type LessonQuiz = {
  id: number;
  title: string;
  passingScore: number;
  questions: Array<{
    id: number;
    questionText: string;
    questionType: string;
    position: number;
    options: Array<{ id: number; optionText: string }>;
  }>;
};

/**
 * The quiz attached to this lesson, if any, without the answers, and this
 * learner's best attempt at it.
 */
export function loadLessonQuiz(lessonId: number, learnerId: number | null) {
  const quizRecord = getQuizByLessonId(lessonId);
  if (!quizRecord) {
    return {
      quiz: null as LessonQuiz | null,
      bestAttempt: null as { score: number; passed: boolean } | null,
    };
  }

  const best = learnerId ? getBestAttempt(learnerId, quizRecord.id) : undefined;
  return {
    quiz: withoutAnswers(getQuizWithQuestions(quizRecord.id)),
    bestAttempt: best ? { score: best.score, passed: best.passed } : null,
  };
}

// Strip isCorrect from options so answers aren't leaked to the client
function withoutAnswers(
  quizData: ReturnType<typeof getQuizWithQuestions>
): LessonQuiz | null {
  if (!quizData) return null;
  return {
    id: quizData.id,
    title: quizData.title,
    passingScore: quizData.passingScore,
    questions: quizData.questions.map((q) => ({
      id: q.id,
      questionText: q.questionText,
      questionType: q.questionType,
      position: q.position,
      options: q.options.map((o) => ({ id: o.id, optionText: o.optionText })),
    })),
  };
}
