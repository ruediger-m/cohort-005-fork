import { useState, useEffect, type Dispatch, type SetStateAction } from "react";
import { useFetcher } from "react-router";
import { toast } from "sonner";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import type { Quiz, QuizQuestion, QuizResult } from "./quiz-types";
import { PassedQuizCard, QuizResultCard } from "./quiz-result";
import { QuizHeading } from "./quiz-heading";

type Answers = Record<number, number>;

export function QuizSection({
  quiz,
  bestAttempt,
  quizResult,
  quizFetcher,
  isSubmitting,
}: {
  quiz: Quiz;
  bestAttempt: { score: number; passed: boolean } | null;
  quizResult: QuizResult | null;
  quizFetcher: ReturnType<typeof useFetcher>;
  isSubmitting: boolean;
}) {
  const [selectedAnswers, setSelectedAnswers] = useState<Answers>({});
  const [showQuiz, setShowQuiz] = useState(!bestAttempt?.passed);
  const [retaking, setRetaking] = useState(false);

  useQuizResultToast(quizResult, retaking);

  if (quizResult && !retaking) {
    return (
      <QuizResultCard
        quiz={quiz}
        quizResult={quizResult}
        onRetake={() => {
          setSelectedAnswers({});
          setRetaking(true);
        }}
      />
    );
  }

  if (!showQuiz && bestAttempt?.passed) {
    return (
      <PassedQuizCard
        title={quiz.title}
        bestScore={bestAttempt.score}
        onRetake={() => setShowQuiz(true)}
      />
    );
  }

  return (
    <QuizForm
      quiz={quiz}
      answers={[selectedAnswers, setSelectedAnswers]}
      quizFetcher={quizFetcher}
      isSubmitting={isSubmitting}
      onSubmit={() => setRetaking(false)}
    />
  );
}

function useQuizResultToast(quizResult: QuizResult | null, retaking: boolean) {
  useEffect(() => {
    if (quizResult && !retaking) {
      const score = Math.round(quizResult.score * 100);
      if (quizResult.passed) {
        toast.success(`Quiz passed! Score: ${score}%`);
      } else {
        toast.error(`Quiz not passed. Score: ${score}%`);
      }
    }
  }, [quizResult, retaking]);
}

function QuizForm({
  quiz,
  answers: [selectedAnswers, setSelectedAnswers],
  quizFetcher,
  isSubmitting,
  onSubmit,
}: {
  quiz: Quiz;
  answers: [Answers, Dispatch<SetStateAction<Answers>>];
  quizFetcher: ReturnType<typeof useFetcher>;
  isSubmitting: boolean;
  onSubmit: () => void;
}) {
  const allAnswered = quiz.questions.every(
    (q) => selectedAnswers[q.id] !== undefined
  );

  return (
    <Card className="mb-8">
      <CardContent className="p-6">
        <QuizHeading title={quiz.title} />
        <p className="mb-6 text-sm text-muted-foreground">
          Answer all questions and submit. Passing score:{" "}
          {Math.round(quiz.passingScore * 100)}%.
        </p>

        <quizFetcher.Form method="post" onSubmit={onSubmit}>
          <input type="hidden" name="intent" value="submit-quiz" />
          <input type="hidden" name="quizId" value={quiz.id} />

          <div className="space-y-6">
            {quiz.questions.map((question, qIndex) => (
              <QuizQuestionField
                key={question.id}
                number={qIndex + 1}
                question={question}
                selected={selectedAnswers[question.id]}
                onSelect={(optionId) =>
                  setSelectedAnswers((prev) => ({
                    ...prev,
                    [question.id]: optionId,
                  }))
                }
              />
            ))}
          </div>

          <SubmitQuiz allAnswered={allAnswered} isSubmitting={isSubmitting} />
        </quizFetcher.Form>
      </CardContent>
    </Card>
  );
}

function SubmitQuiz({
  allAnswered,
  isSubmitting,
}: {
  allAnswered: boolean;
  isSubmitting: boolean;
}) {
  return (
    <div className="mt-6">
      <Button type="submit" disabled={!allAnswered || isSubmitting}>
        {isSubmitting ? "Submitting..." : "Submit Quiz"}
      </Button>
      {!allAnswered && (
        <p className="mt-2 text-sm text-muted-foreground">
          Please answer all questions before submitting.
        </p>
      )}
    </div>
  );
}

function QuizQuestionField({
  number,
  question,
  selected,
  onSelect,
}: {
  number: number;
  question: QuizQuestion;
  selected: number | undefined;
  onSelect: (optionId: number) => void;
}) {
  return (
    <div className="rounded-lg border p-4">
      <p className="mb-3 font-medium">
        {number}. {question.questionText}
      </p>
      <div className="space-y-2">
        {question.options.map((option) => (
          <label
            key={option.id}
            className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 hover:bg-muted"
          >
            <input
              type="radio"
              name={`question-${question.id}`}
              value={option.id}
              checked={selected === option.id}
              onChange={() => onSelect(option.id)}
              className="size-4 accent-primary"
            />
            <span className="text-sm">{option.optionText}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
