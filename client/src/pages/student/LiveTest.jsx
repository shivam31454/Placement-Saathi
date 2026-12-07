import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useTestStore from '../../store/useTestStore';
import useTimer from '../../hooks/useTimer';
import api from '../../services/api';
import {
    Window,
    Button,
    Badge,
    Select,
    ThemeToggle,
    useConfirm,
    useToast,
} from '../../components/ui';
import {
    ChevronRight,
    ChevronLeft,
    Flag,
    LayoutGrid,
    Play,
    Terminal,
    X,
} from 'lucide-react';
import { clsx } from 'clsx';
import Editor from '@monaco-editor/react';

const LiveTest = () => {
    const navigate = useNavigate();
    const confirm = useConfirm();
    const { toast } = useToast();
    const [isRunning, setIsRunning] = useState(false);
    const [output, setOutput] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [tabSwitchCount, setTabSwitchCount] = useState(0);
    const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);
    const [isDark, setIsDark] = useState(
        () => !document.documentElement.classList.contains('light')
    );
    const isSubmittingRef = useRef(false);
    const tabSwitchRef = useRef(0);
    const latestAnswersRef = useRef([]);
    const latestTimeLeftRef = useRef(0);

    const {
        activeTest,
        questions,
        currentQuestionIndex,
        setCurrentQuestion,
        answers,
        setAnswer,
        toggleReview,
        finishTest
    } = useTestStore();

    // Redirect if no active test
    useEffect(() => {
        if (!activeTest) {
            navigate('/dashboard');
        }
    }, [activeTest, navigate]);

    // Sync Monaco theme with document root light/dark class
    useEffect(() => {
        const root = document.documentElement;
        const syncTheme = () => {
            setIsDark(!root.classList.contains('light'));
        };
        const observer = new MutationObserver(syncTheme);
        observer.observe(root, { attributes: true, attributeFilter: ['class'] });
        return () => observer.disconnect();
    }, []);

    // Track tab switches via visibilitychange without modifying timer or auto-submitting
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.hidden && !isSubmittingRef.current) {
                tabSwitchRef.current += 1;
                setTabSwitchCount(tabSwitchRef.current);
                toast({
                    title: 'Tab switch detected',
                    description: `Please stay on the test window (switches recorded: ${tabSwitchRef.current}).`,
                    variant: 'warn',
                });
            }
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
    }, [toast]);

    // Timer Logic
    const handleTimeUp = () => {
        submitTest(true);
    };

    // activeTest.duration is in minutes
    const { formatTime, timeLeft } = useTimer(activeTest?.duration || 60, handleTimeUp);

    useEffect(() => {
        latestAnswersRef.current = answers;
    }, [answers]);

    useEffect(() => {
        latestTimeLeftRef.current = timeLeft;
    }, [timeLeft]);

    // Prevent accidental close
    useEffect(() => {
        const handleBeforeUnload = (e) => {
            e.preventDefault();
            e.returnValue = '';
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, []);

    const getQuestionMeta = (idx) => {
        const qId = questions[idx]?._id;
        const ans = answers.find((a) => a.questionId === qId);
        const isCurrent = idx === currentQuestionIndex;
        const isMarked = Boolean(ans?.markedForReview);
        const isAnswered = Boolean(ans?.selectedOption || ans?.codeSubmitted);

        let paletteStatus = 'not-visited';
        if (isCurrent) paletteStatus = 'current';
        else if (isMarked) paletteStatus = 'review';
        else if (isAnswered) paletteStatus = 'answered';

        const labelStatus = isMarked
            ? 'marked for review'
            : isAnswered
                ? 'answered'
                : 'not visited';

        return { isCurrent, isMarked, isAnswered, paletteStatus, labelStatus };
    };

    const answeredCount = questions.reduce(
        (count, _, idx) => (getQuestionMeta(idx).isAnswered ? count + 1 : count),
        0
    );

    const markedCount = questions.reduce(
        (count, _, idx) => (getQuestionMeta(idx).isMarked ? count + 1 : count),
        0
    );

    const unansweredCount = Math.max(0, questions.length - answeredCount);

    const submitTest = async (autoSubmit = false) => {
        if (isSubmittingRef.current) return;

        if (!autoSubmit) {
            const approved = await confirm({
                title: 'Submit test?',
                description: `Answered: ${answeredCount}, Marked for review: ${markedCount}, Unanswered: ${unansweredCount}. You cannot modify your answers after submission.`,
                confirmLabel: 'Submit test',
                cancelLabel: 'Continue test',
                variant: 'danger',
            });
            if (!approved || isSubmittingRef.current) return;
        }

        isSubmittingRef.current = true;
        setIsSubmitting(true);

        try {
            const timeTaken = (activeTest.duration * 60) - latestTimeLeftRef.current;
            const res = await api.post(`/tests/${activeTest._id}/submit`, {
                answers: latestAnswersRef.current,
                timeTaken
            });
            const submittedTestTitle = activeTest.title;
            const submittedQuestions = questions;
            finishTest(); // Clear store
            navigate(`/test/result/${res.data.data._id}`, {
                state: {
                    result: res.data.data,
                    testTitle: submittedTestTitle,
                    questions: submittedQuestions,
                }
            });
        } catch (err) {
            console.error("Submission failed", err);
            isSubmittingRef.current = false;
            setIsSubmitting(false);
            toast({
                title: 'Submission failed',
                description: 'Please check your connection and try again. Your answers are preserved.',
                variant: 'bad',
            });
        }
    };

    if (!activeTest || !questions.length) return null;

    const currentQuestion = questions[currentQuestionIndex];
    const currentAnswer = answers.find(a => a.questionId === currentQuestion._id);

    const renderPaletteGrid = (onSelectQuestion) => (
        <>
            <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-4 gap-2.5">
                {questions.map((_, idx) => {
                    const { isCurrent, paletteStatus, labelStatus } = getQuestionMeta(idx);
                    let statusClass = 'bg-panel-2 text-muted border-line hover:border-ink/40';
                    if (paletteStatus === 'current') {
                        statusClass = 'bg-accent/15 border-accent text-accent ring-2 ring-accent/30';
                    } else if (paletteStatus === 'review') {
                        statusClass = 'bg-warn/15 border-warn text-warn';
                    } else if (paletteStatus === 'answered') {
                        statusClass = 'bg-good/15 border-good text-good';
                    }

                    return (
                        <button
                            key={idx}
                            type="button"
                            aria-label={`Question ${idx + 1}, ${labelStatus}`}
                            aria-current={isCurrent ? 'step' : undefined}
                            onClick={() => {
                                setCurrentQuestion(idx);
                                if (onSelectQuestion) onSelectQuestion();
                            }}
                            className={clsx(
                                'h-10 rounded-md flex items-center justify-center font-mono font-semibold text-sm border transition-colors',
                                statusClass
                            )}
                        >
                            {idx + 1}
                        </button>
                    );
                })}
            </div>

            <div className="mt-6 pt-4 border-t border-line grid grid-cols-2 lg:grid-cols-1 gap-2.5 text-xs text-muted">
                <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-sm bg-good/20 border border-good shrink-0" />
                    <span>Answered ({answeredCount})</span>
                </div>
                <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-sm bg-warn/20 border border-warn shrink-0" />
                    <span>Marked for review ({markedCount})</span>
                </div>
                <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-sm bg-accent/20 border border-accent ring-1 ring-accent/40 shrink-0" />
                    <span>Current</span>
                </div>
                <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-sm bg-panel-2 border border-line shrink-0" />
                    <span>Not visited</span>
                </div>
            </div>
        </>
    );

    return (
        <div className="min-h-screen lg:h-screen flex flex-col lg:flex-row bg-canvas text-ink lg:overflow-hidden">
            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0 lg:h-full">
                {/* Sticky Top Bar */}
                <header aria-label="Test topbar" className="sticky top-0 z-40 bg-canvas border-b border-line pt-[env(safe-area-inset-top,0px)]">
                    <div className="px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                            <h1 className="text-base sm:text-lg font-bold text-ink truncate">
                                {activeTest.title}
                            </h1>
                            <div className="font-mono text-xs text-muted truncate">
                                subject: {currentQuestion.subject}
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                            <Badge
                                variant={tabSwitchCount > 0 ? 'warn' : 'neutral'}
                                className="font-mono"
                            >
                                Tab switches: {tabSwitchCount}
                            </Badge>

                            <div
                                className={clsx(
                                    'px-3 py-1.5 rounded-md border font-mono text-sm font-semibold tabular-nums',
                                    timeLeft < 300
                                        ? 'border-bad/50 bg-bad/15 text-bad'
                                        : 'border-line bg-panel-2 text-ink'
                                )}
                            >
                                {formatTime(timeLeft)}
                            </div>

                            <ThemeToggle />

                            <Button
                                variant="danger"
                                size="sm"
                                isLoading={isSubmitting}
                                disabled={isSubmitting}
                                onClick={() => submitTest()}
                            >
                                Submit test
                            </Button>
                        </div>
                    </div>
                </header>

                {/* Question Area */}
                <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] lg:pb-[calc(2rem+env(safe-area-inset-bottom,0px))]">
                    <div className="max-w-4xl mx-auto">
                        <Window
                            filename={`question-${currentQuestionIndex + 1}`}
                            headerRight={
                                <div className="flex items-center gap-2">
                                    <Badge variant="neutral" className="font-mono">
                                        {currentQuestion.type}
                                    </Badge>
                                    <Badge variant="info" className="font-mono">
                                        +{currentQuestion.marks} marks
                                    </Badge>
                                </div>
                            }
                            padding="lg"
                        >
                            <div className="flex flex-col min-h-[420px]">
                                <div className="mb-3 font-mono text-xs uppercase tracking-widest text-muted">
                                    Question {currentQuestionIndex + 1} of {questions.length}
                                </div>

                                <h2 className="text-base sm:text-lg font-medium text-ink mb-6 leading-relaxed whitespace-pre-line">
                                    {currentQuestion.content.text}
                                </h2>

                                {/* Answer Section */}
                                <div className="flex-1">
                                    {currentQuestion.type === 'MCQ' ? (
                                        <div className="space-y-3 max-w-2xl">
                                            {currentQuestion.content.options.map((opt, idx) => {
                                                const isSelected = currentAnswer?.selectedOption === opt.text;
                                                return (
                                                    <button
                                                        key={idx}
                                                        type="button"
                                                        aria-pressed={isSelected}
                                                        onClick={() => setAnswer(currentQuestion._id, { selectedOption: opt.text })}
                                                        className={clsx(
                                                            'w-full text-left p-4 border rounded-lg cursor-pointer transition-colors flex items-center gap-3',
                                                            isSelected
                                                                ? 'border-accent bg-accent/10 text-ink'
                                                                : 'border-line bg-panel-2/40 text-ink hover:border-ink/30'
                                                        )}
                                                    >
                                                        <span
                                                            className={clsx(
                                                                'w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0',
                                                                isSelected ? 'border-accent' : 'border-muted'
                                                            )}
                                                        >
                                                            {isSelected && (
                                                                <span className="w-2.5 h-2.5 rounded-full bg-accent" />
                                                            )}
                                                        </span>
                                                        <span className="text-sm sm:text-base">{opt.text}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <div className="flex flex-col gap-4">
                                            <div className="flex flex-wrap justify-between items-center gap-3 bg-panel-2 p-2.5 rounded-lg border border-line">
                                                <div className="w-52">
                                                    <Select disabled aria-label="Programming language">
                                                        <option>JavaScript (Node.js 18)</option>
                                                        {/* <option>Python 3</option> */}
                                                        {/* Future: Add language selector logic linking to Piston versions */}
                                                    </Select>
                                                </div>
                                                <Button
                                                    variant="secondary"
                                                    size="sm"
                                                    isLoading={isRunning}
                                                    disabled={isRunning}
                                                    icon={<Play className="w-3.5 h-3.5" />}
                                                    onClick={async () => {
                                                        const code = currentAnswer?.codeSubmitted || currentQuestion.content.codeStub || '';
                                                        if (!code) return;

                                                        setIsRunning(true);
                                                        setOutput('Compiling...');

                                                        try {
                                                            const res = await fetch('https://emkc.org/api/v2/piston/execute', {
                                                                method: 'POST',
                                                                headers: { 'Content-Type': 'application/json' },
                                                                body: JSON.stringify({
                                                                    language: 'javascript',
                                                                    version: '18.15.0',
                                                                    files: [{ content: code }]
                                                                })
                                                            });
                                                            const data = await res.json();
                                                            setOutput(data.run.output || 'No Output');
                                                        } catch {
                                                            setOutput('Error: Failed to execute code via Piston API');
                                                        } finally {
                                                            setIsRunning(false);
                                                        }
                                                    }}
                                                >
                                                    {isRunning ? 'Running...' : 'Run code'}
                                                </Button>
                                            </div>

                                            <div className="border border-line rounded-lg overflow-hidden">
                                                <Editor
                                                    height="350px"
                                                    defaultLanguage="javascript"
                                                    theme={isDark ? 'vs-dark' : 'light'}
                                                    value={currentAnswer?.codeSubmitted || currentQuestion.content.codeStub || '// Write your code here...'}
                                                    onChange={(value) => setAnswer(currentQuestion._id, { codeSubmitted: value })}
                                                    options={{
                                                        minimap: { enabled: false },
                                                        fontSize: 14,
                                                        scrollBeyondLastLine: false,
                                                        padding: { top: 16 }
                                                    }}
                                                />
                                            </div>

                                            {/* Output Console */}
                                            <Window
                                                filename="console.output"
                                                padding="sm"
                                                headerRight={
                                                    output ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => setOutput('')}
                                                            className="font-mono text-xs text-muted hover:text-ink transition-colors"
                                                        >
                                                            Clear
                                                        </button>
                                                    ) : (
                                                        <Terminal className="w-3.5 h-3.5 text-muted" />
                                                    )
                                                }
                                            >
                                                <pre className="font-mono text-xs sm:text-sm min-h-[7rem] max-h-40 overflow-y-auto whitespace-pre-wrap text-good">
                                                    {output || (
                                                        <span className="text-muted italic">
                                                            Run code to see output...
                                                        </span>
                                                    )}
                                                </pre>
                                            </Window>
                                        </div>
                                    )}
                                </div>

                                {/* Footer Controls */}
                                <div className="mt-8 pt-5 border-t border-line flex flex-wrap justify-between items-center gap-3 pb-[calc(0.25rem+env(safe-area-inset-bottom,0px))]">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        aria-pressed={Boolean(currentAnswer?.markedForReview)}
                                        icon={<Flag className="w-4 h-4" />}
                                        className={clsx(
                                            currentAnswer?.markedForReview &&
                                                'border-warn bg-warn/15 text-warn hover:bg-warn/20'
                                        )}
                                        onClick={() => toggleReview(currentQuestion._id)}
                                    >
                                        {currentAnswer?.markedForReview ? 'Unmark review' : 'Mark for review'}
                                    </Button>

                                    <div className="flex items-center gap-2.5 ml-auto">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setCurrentQuestion(Math.max(0, currentQuestionIndex - 1))}
                                            disabled={currentQuestionIndex === 0}
                                            icon={<ChevronLeft className="w-4 h-4" />}
                                        >
                                            Previous
                                        </Button>
                                        <Button
                                            size="sm"
                                            onClick={() => {
                                                // Save is automatic via state, just move next
                                                if (currentQuestionIndex < questions.length - 1) {
                                                    setCurrentQuestion(currentQuestionIndex + 1);
                                                }
                                            }}
                                            disabled={currentQuestionIndex === questions.length - 1}
                                        >
                                            <span>Save and next</span>
                                            <ChevronRight className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </Window>
                    </div>
                </main>
            </div>

            {/* Desktop Right Sidebar: Question Palette (>= 1024px) */}
            <aside className="hidden lg:flex w-80 bg-panel border-l border-line flex-col shrink-0">
                <div className="px-4 py-3.5 border-b border-line bg-panel-2 flex items-center justify-between">
                    <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink flex items-center gap-2">
                        <LayoutGrid className="w-4 h-4 text-accent" />
                        question.palette
                    </h3>
                    <span className="font-mono text-xs text-muted">
                        answered {answeredCount} / {questions.length}
                    </span>
                </div>

                <div className="p-4 flex-1 overflow-y-auto">
                    {renderPaletteGrid()}
                </div>
            </aside>

            {/* Mobile Bottom Palette Trigger (< 1024px) */}
            <div className="lg:hidden fixed inset-x-0 bottom-0 z-40 bg-panel border-t border-line px-4 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] flex items-center justify-between gap-3">
                <span className="font-mono text-xs text-muted">
                    Q{currentQuestionIndex + 1}/{questions.length}
                </span>
                <Button
                    variant="outline"
                    size="sm"
                    icon={<LayoutGrid className="w-4 h-4" />}
                    onClick={() => setMobilePaletteOpen(true)}
                >
                    answered {answeredCount} / {questions.length}
                </Button>
            </div>

            {/* Mobile Bottom Drawer (< 1024px) */}
            {mobilePaletteOpen && (
                <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
                    <div
                        className="absolute inset-0 bg-canvas/80"
                        onClick={() => setMobilePaletteOpen(false)}
                    />
                    <div className="relative bg-panel border-t border-line rounded-t-xl max-h-[75vh] flex flex-col pb-[env(safe-area-inset-bottom,0px)]">
                        <div className="px-4 py-3 border-b border-line bg-panel-2 rounded-t-xl flex items-center justify-between">
                            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-ink">
                                question.palette · answered {answeredCount} / {questions.length}
                            </span>
                            <button
                                type="button"
                                aria-label="Close question palette"
                                onClick={() => setMobilePaletteOpen(false)}
                                className="p-1.5 rounded-md text-muted hover:text-ink hover:bg-panel"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="p-4 overflow-y-auto">
                            {renderPaletteGrid(() => setMobilePaletteOpen(false))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default LiveTest;
