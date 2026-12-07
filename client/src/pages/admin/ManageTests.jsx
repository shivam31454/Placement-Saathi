import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import adminService from '../../services/adminService';
import {
    Window,
    Input,
    Button,
    Badge,
    PageHeader,
    Skeleton,
    EmptyState,
    useConfirm,
    useToast,
} from '../../components/ui';
import { Trash2, Search, FileText, Clock, Plus, AlertTriangle } from 'lucide-react';

const SUBJECT_BADGE_VARIANTS = {
    DBMS: 'accent',
    OS: 'info',
    CN: 'warn',
    DSA: 'good',
};

const ManageTests = () => {
    const navigate = useNavigate();
    const confirm = useConfirm();
    const { toast } = useToast();

    const [tests, setTests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [deleteLoading, setDeleteLoading] = useState(null);

    const fetchTests = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const data = await adminService.getAllTests();
            setTests(Array.isArray(data?.data) ? data.data : []);
        } catch {
            setError('Failed to load tests. Please try again.');
            toast({
                title: 'Load failed',
                description: 'Could not retrieve tests from the server.',
                variant: 'bad',
            });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        fetchTests();
    }, [fetchTests]);

    const handleDelete = async (test) => {
        if (deleteLoading) return;

        const approved = await confirm({
            title: `Delete "${test.title}"?`,
            description: 'This will permanently delete the test and all associated questions.',
            confirmLabel: 'Delete test',
            cancelLabel: 'Cancel',
            variant: 'danger',
        });

        if (!approved) return;

        setDeleteLoading(test._id);
        try {
            await adminService.deleteTest(test._id);
            setTests((prev) => prev.filter((t) => t._id !== test._id));
            toast({
                title: 'Test deleted',
                description: `"${test.title}" has been removed.`,
                variant: 'good',
            });
        } catch {
            toast({
                title: 'Failed to delete test',
                description: 'Please check your connection and try again.',
                variant: 'bad',
            });
        } finally {
            setDeleteLoading(null);
        }
    };

    const filteredTests = useMemo(() => {
        const query = searchTerm.trim().toLowerCase();
        if (!query) return tests;
        return tests.filter(
            (test) =>
                (test.title || '').toLowerCase().includes(query) ||
                (test.subject || '').toLowerCase().includes(query)
        );
    }, [tests, searchTerm]);

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="tests.catalog"
                title="Manage tests"
                description="Review active mock assessments, inspect configurations, or remove outdated tests."
                actions={
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
                        <div className="relative w-full sm:w-64">
                            <Input
                                placeholder="Search tests..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-9"
                                aria-label="Search tests"
                            />
                            <Search
                                className="w-4 h-4 text-muted pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                                aria-hidden="true"
                            />
                        </div>
                        <Button
                            size="sm"
                            icon={<Plus className="w-4 h-4" />}
                            onClick={() => navigate('/admin/add-test')}
                        >
                            Add test
                        </Button>
                    </div>
                }
            />

            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[1, 2, 3].map((card) => (
                        <Window key={card} filename={`test-${card}`}>
                            <div className="space-y-3">
                                <Skeleton className="h-5 w-20" />
                                <Skeleton className="h-6 w-3/4" />
                                <Skeleton className="h-12 w-full" />
                                <Skeleton className="h-4 w-1/2" />
                            </div>
                        </Window>
                    ))}
                </div>
            ) : error ? (
                <Window filename="tests.error">
                    <EmptyState
                        icon={<AlertTriangle className="w-6 h-6 text-bad" />}
                        eyebrow="load_error"
                        title="Unable to load tests"
                        description={error}
                        actionLabel="Retry"
                        onAction={fetchTests}
                    />
                </Window>
            ) : tests.length === 0 ? (
                <Window filename="tests.catalog">
                    <EmptyState
                        icon={<FileText className="w-6 h-6" />}
                        title="No tests created yet"
                        description="Create your first mock test from the test builder."
                        actionLabel="Add test"
                        onAction={() => navigate('/admin/add-test')}
                    />
                </Window>
            ) : filteredTests.length === 0 ? (
                <Window filename="tests.catalog">
                    <EmptyState
                        icon={<Search className="w-6 h-6" />}
                        title="No matching tests"
                        description={`No tests matched "${searchTerm}".`}
                        actionLabel="Clear search"
                        onAction={() => setSearchTerm('')}
                    />
                </Window>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredTests.map((test) => {
                        const subjectKey = (test.subject || 'General').toUpperCase();
                        const badgeVariant = SUBJECT_BADGE_VARIANTS[subjectKey] || 'neutral';
                        const isDeleting = deleteLoading === test._id;

                        return (
                            <Window
                                key={test._id}
                                filename={`${(test.subject || 'general').toLowerCase()}.test`}
                                headerRight={
                                    <Badge variant={badgeVariant} className="font-mono uppercase">
                                        {test.subject || 'General'}
                                    </Badge>
                                }
                                className="flex flex-col h-full"
                                bodyClassName="flex-1 flex flex-col justify-between gap-4"
                            >
                                <div className="space-y-2.5">
                                    <h2 className="text-lg font-semibold text-ink line-clamp-2">
                                        {test.title}
                                    </h2>
                                    <p className="text-sm text-muted line-clamp-3 leading-relaxed">
                                        {test.description}
                                    </p>
                                </div>

                                <div className="space-y-3 pt-3 border-t border-line">
                                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-muted">
                                        <span className="inline-flex items-center gap-1.5">
                                            <Clock className="w-3.5 h-3.5 text-accent" />
                                            {test.duration}m
                                        </span>
                                        <span className="inline-flex items-center gap-1.5">
                                            <FileText className="w-3.5 h-3.5 text-info" />
                                            {test.questions?.length || 0} Qs
                                        </span>
                                        <span>
                                            {new Date(test.createdAt).toLocaleDateString()}
                                        </span>
                                    </div>

                                    <div className="flex justify-end">
                                        <Button
                                            variant="danger"
                                            size="sm"
                                            isLoading={isDeleting}
                                            disabled={Boolean(deleteLoading)}
                                            icon={<Trash2 className="w-3.5 h-3.5" />}
                                            onClick={() => handleDelete(test)}
                                        >
                                            Delete
                                        </Button>
                                    </div>
                                </div>
                            </Window>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default ManageTests;
