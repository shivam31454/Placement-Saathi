import React from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
    Window,
    Button,
    Badge,
    Stat,
    EmptyState,
    PageHeader,
} from '../../components/ui';
import { CheckCircle2, XCircle, Clock, ArrowLeft, FileText, Award } from 'lucide-react';

const formatDurationMono = (seconds) => {
    const safe = Math.max(0, Number(seconds) || 0);
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const TestResult = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const state = location.state || {};
    const result = state.result;
    const testTitle = state.testTitle || 'Mock Assessment';
    const questions = Array.isArray(state.questions) ? state.questions : [];

    if (!result) {
        return (
            <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
                <Window filename="test.result">
                    <EmptyState
                        icon={<FileText className="w-6 h-6" />}
                        eyebrow={`submission:${id || 'unknown'}`}
                        title="Result details are not available after a refresh"
                        description="Detailed submission breakdowns are passed directly when a live test finishes and are not retained on page reload."
                        actionLabel="Back to dashboard"
                        onAction={() => navigate('/dashboard')}
                    />
                </Window>
            </div>
        );
    }

    const score = Number(result.score ?? 0);
    const totalMarks = Number(result.totalMarks ?? 0);
    const accuracy = Number(result.accuracy ?? 0);
    const isPassed = result.status
        ? ['pass', 'passed'].includes(String(result.status).toLowerCase())
        : accuracy >= 50;

    const answersList = Array.isArray(result.answers) ? result.answers : [];
    const questionMap = new Map(questions.map((q) => [String(q._id), q]));
    const canShowReview = questions.length > 0 && answersList.length > 0;

    return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
            <PageHeader
                eyebrow="assessment.summary"
                title={testTitle}
                description={`Submission ID: ${result._id || id}`}
                actions={
                    <div className="flex items-center gap-3">
                        <Badge variant={isPassed ? 'good' : 'bad'} className="font-mono uppercase">
                            {isPassed ? 'Pass' : 'Fail'}
                        </Badge>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate('/dashboard')}
                            icon={<ArrowLeft className="w-4 h-4" />}
                        >
                            Back to dashboard
                        </Button>
                    </div>
                }
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Stat
                    label="Score"
                    value={`${score} / ${totalMarks}`}
                    sublabel="Total marks obtained"
                    icon={<Award className="w-4 h-4" />}
                    tone={isPassed ? 'good' : 'bad'}
                />
                <Stat
                    label="Accuracy"
                    value={`${Math.round(accuracy)}%`}
                    sublabel="Correctness ratio"
                    tone={accuracy >= 70 ? 'good' : accuracy >= 50 ? 'warn' : 'bad'}
                />
                <Stat
                    label="Status"
                    value={isPassed ? 'PASS' : 'FAIL'}
                    sublabel="Result verdict"
                    tone={isPassed ? 'good' : 'bad'}
                />
                <Stat
                    label="Time taken"
                    value={<span className="font-mono">{formatDurationMono(result.timeTaken)}</span>}
                    sublabel="Elapsed mm:ss"
                    icon={<Clock className="w-4 h-4" />}
                    tone="accent"
                />
            </div>

            {canShowReview ? (
                <Window
                    filename="question.review"
                    headerRight={
                        <span className="font-mono text-xs text-muted">
                            {answersList.length} items
                        </span>
                    }
                >
                    <div className="space-y-4">
                        {answersList.map((ans, idx) => {
                            const question = questionMap.get(String(ans.questionId));
                            const isCoding = question?.type === 'CODING' || Boolean(ans.codeSubmitted && !ans.selectedOption);
                            const yourAnswer = isCoding
                                ? (ans.codeSubmitted || 'No code submitted')
                                : (ans.selectedOption || 'Not answered');
                            const correctOptionFromQuestion = Array.isArray(question?.content?.options)
                                ? question.content.options.find((opt) => opt?.isCorrect)?.text
                                : null;
                            const correctAnswer =
                                ans.correctAnswer ||
                                ans.correctOption ||
                                question?.correctAnswer ||
                                correctOptionFromQuestion ||
                                null;
                            const maxMarks = question?.marks;

                            return (
                                <div
                                    key={ans.questionId || idx}
                                    className="rounded-lg border border-line bg-panel-2/50 p-4 space-y-3"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                            <span className="font-mono text-xs text-muted">
                                                Q{idx + 1}
                                            </span>
                                            {question?.type && (
                                                <Badge variant="neutral" className="font-mono">
                                                    {question.type}
                                                </Badge>
                                            )}
                                            <Badge variant={ans.isCorrect ? 'good' : 'bad'}>
                                                <span className="inline-flex items-center gap-1">
                                                    {ans.isCorrect ? (
                                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                                    ) : (
                                                        <XCircle className="w-3.5 h-3.5" />
                                                    )}
                                                    {ans.isCorrect ? 'Correct' : 'Incorrect'}
                                                </span>
                                            </Badge>
                                        </div>
                                        <span className="font-mono text-xs text-muted">
                                            Marks: {ans.marksObtained ?? 0}
                                            {typeof maxMarks === 'number' ? ` / ${maxMarks}` : ''}
                                        </span>
                                    </div>

                                    {(question?.content?.text || question?.content?.prompt) && (
                                        <p className="text-sm text-ink leading-relaxed whitespace-pre-line">
                                            {question.content.text || question.content.prompt}
                                        </p>
                                    )}

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                                        <div className="rounded border border-line bg-panel p-3 space-y-1">
                                            <div className="font-mono uppercase tracking-wider text-muted">
                                                Your answer
                                            </div>
                                            {isCoding ? (
                                                <pre className="font-mono text-xs text-ink overflow-x-auto whitespace-pre-wrap break-words">
                                                    {yourAnswer}
                                                </pre>
                                            ) : (
                                                <div className="font-mono text-ink break-words">
                                                    {yourAnswer}
                                                </div>
                                            )}
                                        </div>

                                        <div className="rounded border border-line bg-panel p-3 space-y-1">
                                            <div className="font-mono uppercase tracking-wider text-muted">
                                                Correct answer
                                            </div>
                                            <div className="font-mono text-good break-words">
                                                {correctAnswer || (ans.isCorrect ? yourAnswer : 'Evaluated on server')}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </Window>
            ) : (
                <Window filename="question.review">
                    <EmptyState
                        icon={<FileText className="w-5 h-5" />}
                        title="Per-question breakdown unavailable"
                        description="Overall score and accuracy were recorded, but question metadata was not included with this submission."
                        actionLabel="Back to dashboard"
                        onAction={() => navigate('/dashboard')}
                    />
                </Window>
            )}
        </div>
    );
};

export default TestResult;
