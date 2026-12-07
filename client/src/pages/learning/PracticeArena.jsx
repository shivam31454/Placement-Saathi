import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import learningService from '../../services/learningService';
import practiceService from '../../services/practiceService';
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  Progress,
  Skeleton,
  Window,
  useToast,
} from '../../components/ui';

const PracticeArena = () => {
  const { topicId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [topicTitle, setTopicTitle] = useState('Topic practice');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [testSubmitted, setTestSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [startTime, setStartTime] = useState(() => Date.now());
  const [submitting, setSubmitting] = useState(false);

  const generateTest = useCallback(async () => {
    setLoading(true);
    setError('');
    setTestSubmitted(false);
    setSelectedAnswers({});
    setCurrentQuestionIndex(0);
    setScore(0);

    try {
      const [topicRes, practiceRes] = await Promise.allSettled([
        learningService.getTopic(topicId),
        practiceService.generatePracticeTest(topicId, 'Medium'),
      ]);

      if (topicRes.status === 'fulfilled' && topicRes.value?.success) {
        setTopicTitle(topicRes.value.data?.title || 'Topic practice');
      }

      if (practiceRes.status === 'fulfilled' && practiceRes.value?.success) {
        setQuestions(practiceRes.value.data || []);
        setStartTime(Date.now());
      } else {
        const msg =
          practiceRes.status === 'rejected'
            ? practiceRes.reason?.response?.data?.error || 'Failed to generate practice questions.'
            : 'Failed to generate practice questions.';
        setError(msg);
      }
    } catch (err) {
      console.error('Failed to generate test', err);
      setError('Failed to generate practice questions.');
    } finally {
      setLoading(false);
    }
  }, [topicId]);

  useEffect(() => {
    generateTest();
  }, [generateTest]);

  const handleOptionSelect = useCallback(
    (questionId, option) => {
      if (testSubmitted) return;
      setSelectedAnswers((prev) => ({
        ...prev,
        [questionId]: option,
      }));
    },
    [testSubmitted]
  );

  // Keyboard shortcuts: 1-4 pick option, ArrowLeft/ArrowRight navigate
  useEffect(() => {
    if (loading || testSubmitted || questions.length === 0) return;

    const onKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key >= '1' && e.key <= '4') {
        const idx = Number(e.key) - 1;
        const current = questions[currentQuestionIndex];
        if (current && current.options?.[idx] !== undefined) {
          e.preventDefault();
          handleOptionSelect(current._id, current.options[idx]);
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCurrentQuestionIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCurrentQuestionIndex((prev) => Math.min(questions.length - 1, prev + 1));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentQuestionIndex, handleOptionSelect, loading, questions, testSubmitted]);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const timeTaken = Math.floor((Date.now() - startTime) / 1000);
      const answersPayload = Object.keys(selectedAnswers).map((qId) => ({
        questionId: qId,
        userAnswer: selectedAnswers[qId],
      }));

      const res = await practiceService.submitTest(topicId, answersPayload, timeTaken);
      if (res.success) {
        setScore(res.data.score);
        setTestSubmitted(true);
        toast({
          title: 'Practice submitted',
          description: `Scored ${res.data.score} / ${questions.length}`,
          variant: 'good',
        });
      }
    } catch (err) {
      console.error('Failed to submit test', err);
      toast({
        title: 'Submission failed',
        description: err.response?.data?.error || 'Could not submit practice attempt.',
        variant: 'bad',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const currentQuestion = questions[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex === questions.length - 1;
  const accuracyPct =
    questions.length > 0 ? Math.round((score / questions.length) * 100) : 0;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <PageHeader
        eyebrow="// practice.arena"
        title={topicTitle}
        description="Single-question focus drill with instant answer review and explanations."
        breadcrumbs={[
          { label: 'dashboard', to: '/dashboard' },
          { label: 'learning', to: '/learning' },
          { label: 'practice' },
        ]}
      />

      {loading ? (
        <Window filename="practice.generating">
          <div className="space-y-4">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-7 w-3/4" />
            <div className="space-y-2.5 pt-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          </div>
        </Window>
      ) : error ? (
        <Window filename="practice.error">
          <EmptyState
            icon={RefreshCw}
            eyebrow="// generation failed"
            title="Could not generate practice set"
            description={error}
            actionLabel="Retry"
            onAction={generateTest}
            secondaryAction={
              <Button variant="secondary" size="sm" onClick={() => navigate('/learning')}>
                Back to subjects
              </Button>
            }
          />
        </Window>
      ) : questions.length === 0 ? (
        <Window filename="practice.arena">
          <EmptyState
            icon={BookOpen}
            eyebrow="// empty"
            title="No questions available"
            description="No practice questions could be loaded for this topic."
            actionLabel="Back to subjects"
            onAction={() => navigate('/learning')}
          />
        </Window>
      ) : !testSubmitted ? (
        <div className="space-y-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3 font-mono text-xs">
              <span className="text-muted">
                question {currentQuestionIndex + 1} / {questions.length}
              </span>
              <span className="text-ink">
                answered {Object.keys(selectedAnswers).length} / {questions.length}
              </span>
            </div>
            <Progress
              value={((currentQuestionIndex + 1) / questions.length) * 100}
              variant="accent"
            />
          </div>

          <Window
            filename={`question-${String(currentQuestionIndex + 1).padStart(2, '0')}.mcq`}
          >
            <p className="font-sans text-lg font-medium text-ink leading-relaxed mb-6">
              {currentQuestion.questionText}
            </p>

            <div className="space-y-2.5" role="radiogroup" aria-label="Answer options">
              {currentQuestion.options.map((option, idx) => {
                const isSelected = selectedAnswers[currentQuestion._id] === option;
                return (
                  <button
                    key={idx}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleOptionSelect(currentQuestion._id, option)}
                    className={`w-full text-left px-4 py-3.5 rounded-lg border transition-colors flex items-start gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                      isSelected
                        ? 'bg-accent-soft border-accent text-ink'
                        : 'bg-panel-2 border-line text-ink hover:border-accent/60'
                    }`}
                  >
                    <span
                      className={`font-mono text-xs font-bold px-2 py-0.5 rounded border shrink-0 ${
                        isSelected
                          ? 'bg-accent text-accent-ink border-accent'
                          : 'bg-panel border-line text-muted'
                      }`}
                    >
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="font-sans text-sm leading-relaxed">{option}</span>
                  </button>
                );
              })}
            </div>

            <p className="font-mono text-[11px] text-muted mt-5 pt-3 border-t border-line">
              shortcuts: 1-4 select option · left/right arrows navigate
            </p>
          </Window>

          <div className="flex items-center justify-between gap-3">
            <Button
              variant="secondary"
              icon={ArrowLeft}
              disabled={currentQuestionIndex === 0}
              onClick={() => setCurrentQuestionIndex((prev) => Math.max(0, prev - 1))}
            >
              Previous
            </Button>

            {isLastQuestion ? (
              <Button
                variant="primary"
                isLoading={submitting}
                onClick={handleSubmit}
              >
                {submitting ? 'Submitting...' : 'Submit test'}
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={() =>
                  setCurrentQuestionIndex((prev) => Math.min(questions.length - 1, prev + 1))
                }
              >
                <span>Next</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <Window
            filename="practice.result"
            headerRight={
              <Badge variant={accuracyPct >= 60 ? 'good' : 'bad'}>
                {accuracyPct}% accuracy
              </Badge>
            }
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <p className="font-mono text-xs text-accent mb-1">// completed</p>
                <div className="font-mono text-4xl sm:text-5xl font-bold tabular-nums text-ink">
                  {score}{' '}
                  <span className="text-xl text-muted">/ {questions.length}</span>
                </div>
                <p className="font-sans text-sm text-muted mt-2">
                  Review each question below to check your answers and explanations.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Button variant="secondary" onClick={() => navigate('/learning')}>
                  Back to subjects
                </Button>
                <Button variant="primary" icon={RotateCcw} onClick={generateTest}>
                  Retake practice
                </Button>
              </div>
            </div>
          </Window>

          <div className="space-y-4">
            {questions.map((q, idx) => {
              const userAns = selectedAnswers[q._id];
              const isCorrect = userAns === q.correctAnswer;
              return (
                <Window
                  key={q._id}
                  filename={`q${String(idx + 1).padStart(2, '0')}.review`}
                  headerRight={
                    <Badge variant={isCorrect ? 'good' : 'bad'}>
                      {isCorrect ? (
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      {isCorrect ? 'correct' : 'wrong'}
                    </Badge>
                  }
                >
                  <p className="font-sans text-base font-medium text-ink mb-4">
                    {idx + 1}. {q.questionText}
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono text-xs mb-3">
                    <div
                      className={`p-3 rounded-lg border ${
                        isCorrect
                          ? 'bg-good-soft border-good text-good'
                          : 'bg-bad-soft border-bad text-bad'
                      }`}
                    >
                      <span className="block text-[11px] uppercase opacity-80 mb-1">
                        your answer
                      </span>
                      <span>{userAns || 'Not answered'}</span>
                    </div>
                    <div className="p-3 rounded-lg border bg-good-soft border-good text-good">
                      <span className="block text-[11px] uppercase opacity-80 mb-1">
                        correct answer
                      </span>
                      <span>{q.correctAnswer}</span>
                    </div>
                  </div>
                  {q.explanation && (
                    <div className="border-l-2 border-info bg-panel-2 rounded-r-lg p-3">
                      <p className="font-mono text-[11px] text-info mb-0.5">// explanation</p>
                      <p className="font-sans text-sm text-muted">{q.explanation}</p>
                    </div>
                  )}
                </Window>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default PracticeArena;
