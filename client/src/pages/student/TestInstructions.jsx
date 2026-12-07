import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import useTestStore from '../../store/useTestStore';
import {
    Window,
    Button,
    Badge,
    Table,
    TableHeader,
    TableBody,
    TableRow,
    TableHead,
    TableCell,
    Skeleton,
    EmptyState,
} from '../../components/ui';
import { Clock, AlertTriangle, CheckCircle2, FileText, ArrowLeft, Play } from 'lucide-react';

const TestInstructions = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [test, setTest] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const { startTest } = useTestStore();

    const fetchTestHeader = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const res = await api.get(`/tests/${id}`);
            setTest(res.data.data);
        } catch {
            setError('Failed to load test briefing. Please try again.');
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchTestHeader();
    }, [fetchTestHeader]);

    const handleStart = () => {
        if (!test) return;
        const questionsList = test.questions.map((q) => ({
            ...q.questionId,
            marks: q.marks,
        }));

        startTest(test, questionsList);
        navigate(`/test/${id}/live`);
    };

    if (loading) {
        return (
            <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
                <Window filename="briefing">
                    <div className="space-y-4">
                        <Skeleton className="h-7 w-2/3" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-40 w-full" />
                        <Skeleton className="h-11 w-full" />
                    </div>
                </Window>
            </div>
        );
    }

    if (error || !test) {
        return (
            <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
                <Window filename="briefing">
                    <EmptyState
                        icon={<FileText className="w-6 h-6" />}
                        eyebrow={error ? 'load_error' : 'not_found'}
                        title={error ? 'Unable to load test briefing' : 'Test not found'}
                        description={error || 'The requested assessment could not be found or is no longer available.'}
                        actionLabel={error ? 'Retry' : 'Back to dashboard'}
                        onAction={error ? fetchTestHeader : () => navigate('/dashboard')}
                        secondaryAction={
                            error ? (
                                <Button variant="outline" onClick={() => navigate('/dashboard')}>
                                    Back to dashboard
                                </Button>
                            ) : null
                        }
                    />
                </Window>
            </div>
        );
    }

    const questionCount = Array.isArray(test.questions) ? test.questions.length : 0;

    return (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
            <div className="flex items-center justify-between gap-4">
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate('/dashboard')}
                    icon={<ArrowLeft className="w-4 h-4" />}
                >
                    Back to dashboard
                </Button>
                <Badge variant="info" className="font-mono">
                    {questionCount} questions
                </Badge>
            </div>

            <Window filename="briefing" padding="lg">
                <div className="space-y-6">
                    <div className="space-y-2 border-b border-line pb-5">
                        <div className="font-mono text-xs uppercase tracking-wider text-accent">
                            assessment.briefing
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
                            {test.title}
                        </h1>
                        {test.description && (
                            <p className="text-sm text-muted leading-relaxed">
                                {test.description}
                            </p>
                        )}
                    </div>

                    <div className="border border-line rounded-lg overflow-hidden bg-panel-2/40">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Parameter</TableHead>
                                    <TableHead>Specification</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                <TableRow>
                                    <TableCell className="font-mono text-xs text-muted whitespace-nowrap">
                                        <span className="inline-flex items-center gap-2">
                                            <Clock className="w-4 h-4 text-accent" />
                                            duration
                                        </span>
                                    </TableCell>
                                    <TableCell className="font-mono text-sm text-ink">
                                        {test.duration} min timed session
                                    </TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell className="font-mono text-xs text-muted whitespace-nowrap">
                                        <span className="inline-flex items-center gap-2">
                                            <FileText className="w-4 h-4 text-info" />
                                            question_format
                                        </span>
                                    </TableCell>
                                    <TableCell className="font-mono text-sm text-ink">
                                        {questionCount} items (MCQ &amp; Coding)
                                    </TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell className="font-mono text-xs text-muted whitespace-nowrap">
                                        <span className="inline-flex items-center gap-2">
                                            <AlertTriangle className="w-4 h-4 text-warn" />
                                            tab_switch_warning
                                        </span>
                                    </TableCell>
                                    <TableCell className="font-mono text-sm text-ink">
                                        Active focus tracked; tab switches are logged
                                    </TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell className="font-mono text-xs text-muted whitespace-nowrap">
                                        <span className="inline-flex items-center gap-2">
                                            <CheckCircle2 className="w-4 h-4 text-good" />
                                            marking_scheme
                                        </span>
                                    </TableCell>
                                    <TableCell className="font-mono text-sm text-ink">
                                        +5 MCQ / +10 coding (no negative marking)
                                    </TableCell>
                                </TableRow>
                            </TableBody>
                        </Table>
                    </div>

                    <div className="rounded-lg border border-line bg-panel-2 px-4 py-3 font-mono text-xs text-muted">
                        Starting the test immediately begins the countdown timer. Keep this tab active until submission.
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-end gap-3 pt-2">
                        <Button
                            variant="outline"
                            onClick={() => navigate('/dashboard')}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleStart}
                            size="lg"
                            icon={<Play className="w-4 h-4" />}
                            disabled={questionCount === 0}
                        >
                            Start test
                        </Button>
                    </div>
                </div>
            </Window>
        </div>
    );
};

export default TestInstructions;
