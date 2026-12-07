import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import adminService from '../../services/adminService';
import {
    Window,
    Input,
    Textarea,
    Select,
    Button,
    Badge,
    PageHeader,
    useConfirm,
    useToast,
} from '../../components/ui';
import { Plus, Trash2, Copy, ArrowUp, ArrowDown, Save, ArrowLeft } from 'lucide-react';

const createEmptyQuestion = () => ({
    text: '',
    options: [
        { text: '', isCorrect: true },
        { text: '', isCorrect: false },
        { text: '', isCorrect: false },
        { text: '', isCorrect: false },
    ],
    correctOptionIndex: 0,
});

const AddTest = () => {
    const navigate = useNavigate();
    const confirm = useConfirm();
    const { toast } = useToast();

    const [testDetails, setTestDetails] = useState({
        title: '',
        description: '',
        duration: 60,
        subject: 'DBMS',
    });

    const [questions, setQuestions] = useState([createEmptyQuestion()]);
    const [errors, setErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);

    const clearErrorKey = (key) => {
        setErrors((prev) => {
            if (!prev[key]) return prev;
            const next = { ...prev };
            delete next[key];
            return next;
        });
    };

    const handleTestChange = (e) => {
        const { name, value } = e.target;
        setTestDetails((prev) => ({ ...prev, [name]: value }));
        clearErrorKey(name);
    };

    const handleQuestionChange = (index, field, value) => {
        setQuestions((prev) =>
            prev.map((q, idx) => (idx === index ? { ...q, [field]: value } : q))
        );
        clearErrorKey(`q-${index}-text`);
    };

    const handleOptionChange = (qIndex, oIndex, value) => {
        setQuestions((prev) =>
            prev.map((q, idx) => {
                if (idx !== qIndex) return q;
                return {
                    ...q,
                    options: q.options.map((opt, optIdx) =>
                        optIdx === oIndex ? { ...opt, text: value } : opt
                    ),
                };
            })
        );
        clearErrorKey(`q-${qIndex}-opt-${oIndex}`);
    };

    const handleCorrectOptionChange = (qIndex, oIndex) => {
        setQuestions((prev) =>
            prev.map((q, idx) => {
                if (idx !== qIndex) return q;
                return {
                    ...q,
                    correctOptionIndex: oIndex,
                    options: q.options.map((opt, optIdx) => ({
                        ...opt,
                        isCorrect: optIdx === oIndex,
                    })),
                };
            })
        );
    };

    const addQuestion = () => {
        setQuestions((prev) => [...prev, createEmptyQuestion()]);
    };

    const duplicateQuestion = (index) => {
        setQuestions((prev) => {
            const target = prev[index];
            if (!target) return prev;
            const clone = {
                text: target.text,
                correctOptionIndex: target.correctOptionIndex,
                options: target.options.map((opt) => ({ ...opt })),
            };
            const next = [...prev];
            next.splice(index + 1, 0, clone);
            return next;
        });
        setErrors({});
    };

    const moveQuestion = (index, direction) => {
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= questions.length) return;
        setQuestions((prev) => {
            const next = [...prev];
            const [item] = next.splice(index, 1);
            next.splice(targetIndex, 0, item);
            return next;
        });
        setErrors({});
    };

    const removeQuestion = async (index) => {
        if (questions.length <= 1) {
            toast({
                title: 'Cannot remove question',
                description: 'A test must include at least one question.',
                variant: 'warn',
            });
            return;
        }

        const approved = await confirm({
            title: `Delete Question ${index + 1}?`,
            description: 'This question and all four of its options will be removed from the builder.',
            confirmLabel: 'Delete question',
            cancelLabel: 'Keep',
            variant: 'danger',
        });

        if (!approved) return;

        setQuestions((prev) => prev.filter((_, idx) => idx !== index));
        setErrors({});
    };

    const validateForm = () => {
        const nextErrors = {};

        if (!testDetails.title.trim()) {
            nextErrors.title = 'Test title is required.';
        }
        if (!testDetails.description.trim()) {
            nextErrors.description = 'Test description is required.';
        }
        const durationNum = Number(testDetails.duration);
        if (!Number.isFinite(durationNum) || durationNum < 1) {
            nextErrors.duration = 'Duration must be at least 1 minute.';
        }

        questions.forEach((q, qIndex) => {
            if (!q.text.trim()) {
                nextErrors[`q-${qIndex}-text`] = 'Question prompt is required.';
            }
            q.options.forEach((opt, oIndex) => {
                if (!opt.text.trim()) {
                    nextErrors[`q-${qIndex}-opt-${oIndex}`] = `Option ${oIndex + 1} is required.`;
                }
            });
        });

        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;

        if (!validateForm()) {
            toast({
                title: 'Validation error',
                description: 'Please fill in all required test details, question prompts, and options.',
                variant: 'bad',
            });
            return;
        }

        setSubmitting(true);
        try {
            const payload = {
                ...testDetails,
                questions: questions.map((q) => ({
                    text: q.text,
                    options: q.options.map((opt) => ({
                        text: opt.text,
                        isCorrect: opt.isCorrect,
                    })),
                })),
            };

            await adminService.createTest(payload);
            toast({
                title: 'Test created',
                description: `"${testDetails.title}" is now live for students.`,
                variant: 'good',
            });
            navigate('/admin/dashboard');
        } catch (err) {
            toast({
                title: 'Failed to create test',
                description: err?.response?.data?.message || 'Please review your inputs and try again.',
                variant: 'bad',
            });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <PageHeader
                eyebrow="tests.builder"
                title="Add test"
                description="Configure test metadata and build multiple-choice questions."
                actions={
                    <Button
                        variant="outline"
                        size="sm"
                        icon={<ArrowLeft className="w-4 h-4" />}
                        onClick={() => navigate('/admin/manage-tests')}
                    >
                        Manage tests
                    </Button>
                }
            />

            <form onSubmit={handleSubmit} noValidate className="space-y-6">
                <Window filename="test.details" padding="lg">
                    <div className="space-y-5">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Input
                                label="Title"
                                name="title"
                                placeholder="e.g. DBMS Normalization & Indexing Mock"
                                value={testDetails.title}
                                onChange={handleTestChange}
                                error={errors.title}
                                required
                            />
                            <Select
                                label="Subject"
                                name="subject"
                                value={testDetails.subject}
                                onChange={handleTestChange}
                            >
                                <option value="DBMS">DBMS</option>
                                <option value="OS">Operating Systems</option>
                                <option value="CN">Computer Networks</option>
                                <option value="DSA">DSA</option>
                            </Select>
                        </div>

                        <Textarea
                            label="Description"
                            name="description"
                            rows={3}
                            placeholder="Topics covered, difficulty, and target placement focus..."
                            value={testDetails.description}
                            onChange={handleTestChange}
                            error={errors.description}
                            required
                        />

                        <div className="max-w-xs">
                            <Input
                                label="Duration (minutes)"
                                type="number"
                                min={1}
                                name="duration"
                                value={testDetails.duration}
                                onChange={handleTestChange}
                                error={errors.duration}
                                className="font-mono"
                                required
                            />
                        </div>
                    </div>
                </Window>

                <Window
                    filename="questions.builder"
                    padding="lg"
                    headerRight={
                        <div className="flex items-center gap-2">
                            <Badge variant="neutral" className="font-mono">
                                {questions.length} Qs
                            </Badge>
                            <Button
                                type="button"
                                size="sm"
                                icon={<Plus className="w-4 h-4" />}
                                onClick={addQuestion}
                            >
                                Add question
                            </Button>
                        </div>
                    }
                >
                    <div className="space-y-6">
                        {questions.map((q, qIndex) => (
                            <div
                                key={qIndex}
                                className="rounded-lg border border-line bg-panel-2/40 p-4 sm:p-5 space-y-4"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line">
                                    <div className="flex items-center gap-2">
                                        <span className="font-mono text-xs uppercase tracking-wider text-accent">
                                            Question #{qIndex + 1}
                                        </span>
                                        <Badge variant="good" className="font-mono">
                                            Correct: Opt {q.correctOptionIndex + 1}
                                        </Badge>
                                    </div>

                                    <div className="flex items-center gap-1.5">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => duplicateQuestion(qIndex)}
                                            aria-label={`Duplicate question ${qIndex + 1}`}
                                            title="Duplicate question"
                                            icon={<Copy className="w-3.5 h-3.5" />}
                                        >
                                            Duplicate
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => moveQuestion(qIndex, -1)}
                                            disabled={qIndex === 0}
                                            aria-label={`Move question ${qIndex + 1} up`}
                                            title="Move up"
                                        >
                                            <ArrowUp className="w-4 h-4" />
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => moveQuestion(qIndex, 1)}
                                            disabled={qIndex === questions.length - 1}
                                            aria-label={`Move question ${qIndex + 1} down`}
                                            title="Move down"
                                        >
                                            <ArrowDown className="w-4 h-4" />
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => removeQuestion(qIndex)}
                                            aria-label={`Delete question ${qIndex + 1}`}
                                            title="Delete question"
                                            className="text-bad hover:bg-bad/10"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </div>

                                <Input
                                    label="Question prompt"
                                    value={q.text}
                                    onChange={(e) => handleQuestionChange(qIndex, 'text', e.target.value)}
                                    placeholder="Enter question text..."
                                    error={errors[`q-${qIndex}-text`]}
                                    required
                                />

                                <div className="space-y-2">
                                    <div className="font-mono text-xs uppercase tracking-wider text-muted">
                                        Options (select radio for the correct answer)
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {q.options.map((opt, oIndex) => {
                                            const isSelectedCorrect = q.correctOptionIndex === oIndex;
                                            return (
                                                <div
                                                    key={oIndex}
                                                    className="flex items-start gap-2.5"
                                                >
                                                    <input
                                                        type="radio"
                                                        name={`correct-${qIndex}`}
                                                        checked={isSelectedCorrect}
                                                        onChange={() => handleCorrectOptionChange(qIndex, oIndex)}
                                                        aria-label={`Mark option ${oIndex + 1} of question ${qIndex + 1} as correct`}
                                                        className="mt-3 h-4 w-4 accent-[var(--good)] cursor-pointer shrink-0"
                                                    />
                                                    <Input
                                                        value={opt.text}
                                                        onChange={(e) =>
                                                            handleOptionChange(qIndex, oIndex, e.target.value)
                                                        }
                                                        placeholder={`Option ${oIndex + 1}`}
                                                        aria-label={`Question ${qIndex + 1}, Option ${oIndex + 1}`}
                                                        error={errors[`q-${qIndex}-opt-${oIndex}`]}
                                                        className={
                                                            isSelectedCorrect
                                                                ? 'border-good focus:border-good'
                                                                : undefined
                                                        }
                                                        required
                                                    />
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </Window>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={addQuestion}
                        icon={<Plus className="w-4 h-4" />}
                    >
                        Add another question
                    </Button>
                    <Button
                        type="submit"
                        size="lg"
                        isLoading={submitting}
                        disabled={submitting}
                        icon={<Save className="w-4 h-4" />}
                    >
                        Save test
                    </Button>
                </div>
            </form>
        </div>
    );
};

export default AddTest;
