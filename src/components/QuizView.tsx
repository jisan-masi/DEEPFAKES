import { useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { QUIZ_QUESTIONS } from '../data/projectData';

export function QuizView() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [revealedQuestions, setRevealedQuestions] = useState<Record<number, boolean>>({});
  const [isCompleted, setIsCompleted] = useState(false);

  const currentQuestion = QUIZ_QUESTIONS[currentIndex];
  const selectedOption = selectedAnswers[currentQuestion.id];
  const isRevealed = Boolean(revealedQuestions[currentQuestion.id]);

  const totalScore = QUIZ_QUESTIONS.reduce((acc, q) => {
    return selectedAnswers[q.id] === q.correctIndex ? acc + 1 : acc;
  }, 0);

  const handleSelectOption = (optionIndex: number) => {
    if (isRevealed) return;
    setSelectedAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionIndex }));
    setRevealedQuestions((prev) => ({ ...prev, [currentQuestion.id]: true }));
  };

  const handleNext = () => {
    if (currentIndex < QUIZ_QUESTIONS.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setIsCompleted(true);
    }
  };

  const handleRetake = () => {
    setCurrentIndex(0);
    setSelectedAnswers({});
    setRevealedQuestions({});
    setIsCompleted(false);
  };

  if (isCompleted) {
    return (
      <div className="space-y-6">
        {/* Final Score Summary */}
        <section className="rounded-2xl border border-slate-800/90 bg-[#131C31] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/30">
                <Award className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <p className="font-mono text-xs text-blue-400">Quiz Completed</p>
                <h2 className="mt-1 font-display text-2xl font-bold text-slate-100 tabular-nums">
                  Your Score: {totalScore} / {QUIZ_QUESTIONS.length}
                </h2>
                <p className="mt-1 text-sm text-slate-300">
                  {totalScore === 5
                    ? 'Excellent work—you identified every deepfake and verification principle accurately.'
                    : totalScore >= 3
                      ? 'Solid media literacy foundation. Review the explanations below for any missed questions.'
                      : 'Good start—review the explanations below and visit the Awareness section to sharpen your verification instincts.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRetake}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-500 whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Retake Quiz</span>
            </button>
          </div>
        </section>

        {/* Question-by-Question Review */}
        <section className="space-y-4">
          <h3 className="font-display text-lg font-semibold text-slate-100">
            Answer Review &amp; Explanations
          </h3>

          <div className="space-y-4">
            {QUIZ_QUESTIONS.map((q, index) => {
              const userChoice = selectedAnswers[q.id];
              const isCorrect = userChoice === q.correctIndex;

              return (
                <article
                  key={q.id}
                  className="rounded-2xl border border-slate-800/90 bg-[#131C31] p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      Question 0{index + 1} · {q.topic}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                        isCorrect ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          <span>Correct</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4" aria-hidden="true" />
                          <span>Incorrect</span>
                        </>
                      )}
                    </span>
                  </div>

                  <h4 className="mt-2 font-display text-base font-semibold text-slate-100">
                    {q.question}
                  </h4>

                  <div className="mt-3 space-y-1.5 text-sm">
                    {!isCorrect && typeof userChoice === 'number' && (
                      <p className="text-rose-300">
                        Your answer: {q.options[userChoice]}
                      </p>
                    )}
                    <p className="text-emerald-300">
                      Correct answer: {q.options[q.correctIndex]}
                    </p>
                  </div>

                  <p className="mt-3 border-t border-slate-800/80 pt-3 text-sm leading-relaxed text-slate-300">
                    {q.explanation}
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  const progressPercent = ((currentIndex + 1) / QUIZ_QUESTIONS.length) * 100;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Progress Header */}
      <div className="rounded-2xl border border-slate-800/90 bg-[#131C31] p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
          <span className="font-mono tabular-nums">
            Question {currentIndex + 1} of {QUIZ_QUESTIONS.length}
          </span>
          <span>{currentQuestion.topic}</span>
        </div>

        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-blue-500 transition-all duration-200"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Active Question Card */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#131C31] p-6 sm:p-8">
        <h2 className="font-display text-lg font-semibold leading-snug text-slate-100 sm:text-xl">
          {currentQuestion.question}
        </h2>

        <div className="mt-6 space-y-3">
          {currentQuestion.options.map((option, idx) => {
            const isSelected = selectedOption === idx;
            const isCorrectOption = idx === currentQuestion.correctIndex;

            let optionClasses =
              'border-slate-800 bg-[#0E1629] text-slate-200 hover:border-slate-600 hover:bg-slate-800/60';

            if (isRevealed) {
              if (isCorrectOption) {
                optionClasses =
                  'border-emerald-500/60 bg-emerald-500/15 text-emerald-100';
              } else if (isSelected && !isCorrectOption) {
                optionClasses = 'border-rose-500/60 bg-rose-500/15 text-rose-100';
              } else {
                optionClasses = 'border-slate-800/70 bg-[#0E1629]/70 text-slate-400';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={isRevealed}
                onClick={() => handleSelectOption(idx)}
                className={`flex w-full items-start justify-between gap-3 rounded-xl border p-4 text-left text-sm leading-relaxed transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 disabled:cursor-default ${optionClasses}`}
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 font-mono text-xs font-semibold opacity-75">
                    {String.fromCharCode(65 + idx)}.
                  </span>
                  <span>{option}</span>
                </div>

                {isRevealed && isCorrectOption && (
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400"
                    aria-hidden="true"
                  />
                )}
                {isRevealed && isSelected && !isCorrectOption && (
                  <XCircle
                    className="mt-0.5 h-5 w-5 shrink-0 text-rose-400"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Immediate Answer Explanation */}
        {isRevealed && (
          <div className="mt-6 space-y-4 border-t border-slate-800/80 pt-5">
            <div className="space-y-1.5">
              <p
                className={`text-sm font-semibold ${
                  selectedOption === currentQuestion.correctIndex
                    ? 'text-emerald-400'
                    : 'text-rose-400'
                }`}
              >
                {selectedOption === currentQuestion.correctIndex
                  ? 'Correct Answer'
                  : 'Incorrect Answer'}
              </p>
              <p className="text-sm leading-relaxed text-slate-300">
                {currentQuestion.explanation}
              </p>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-500 whitespace-nowrap"
              >
                <span>
                  {currentIndex < QUIZ_QUESTIONS.length - 1
                    ? 'Next Question'
                    : 'View Final Score'}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
