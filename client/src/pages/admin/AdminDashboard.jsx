import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import adminService from '../../services/adminService';
import {
    Window,
    Button,
    Stat,
    PageHeader,
    Skeleton,
    EmptyState,
} from '../../components/ui';
import { Users, FileText, Activity, ArrowRight, Plus, ClipboardList, AlertTriangle } from 'lucide-react';

const AdminDashboard = () => {
    const navigate = useNavigate();
    const [stats, setStats] = useState({
        totalStudents: 0,
        testsCreated: 0,
        activeUsers: 0,
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const fetchStats = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const response = await adminService.getDashboardStats();
            if (response && response.data) {
                setStats(response.data);
            } else {
                setError('Unexpected response while loading admin metrics.');
            }
        } catch (err) {
            setError(err?.message || 'Failed to load dashboard statistics.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchStats();
    }, [fetchStats]);

    if (loading) {
        return (
            <div className="space-y-6">
                <PageHeader
                    eyebrow="admin.console"
                    title="admin.overview"
                    description="Platform metrics and assessment administration."
                />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[1, 2, 3].map((item) => (
                        <Window key={item} filename={`metric-${item}`}>
                            <Skeleton className="h-4 w-28 mb-3" />
                            <Skeleton className="h-8 w-20" />
                        </Window>
                    ))}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[1, 2, 3].map((item) => (
                        <Window key={item} filename={`action-${item}`}>
                            <Skeleton className="h-5 w-36 mb-2" />
                            <Skeleton className="h-4 w-full mb-4" />
                            <Skeleton className="h-9 w-32" />
                        </Window>
                    ))}
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="space-y-6">
                <PageHeader
                    eyebrow="admin.console"
                    title="admin.overview"
                    description="Platform metrics and assessment administration."
                />
                <Window filename="admin.error">
                    <EmptyState
                        icon={<AlertTriangle className="w-6 h-6 text-bad" />}
                        eyebrow="load_error"
                        title="Unable to load admin overview"
                        description={error}
                        actionLabel="Retry"
                        onAction={fetchStats}
                    />
                </Window>
            </div>
        );
    }

    const quickActions = [
        {
            filename: 'students.directory',
            title: 'Students',
            description: 'Inspect registered students, search rosters, and drill into test accuracy history.',
            cta: 'Open students',
            to: '/admin/students',
            icon: <Users className="w-4 h-4 text-accent" />,
        },
        {
            filename: 'tests.catalog',
            title: 'Manage tests',
            description: 'Review published mock assessments, inspect question counts, or remove outdated tests.',
            cta: 'Manage tests',
            to: '/admin/manage-tests',
            icon: <ClipboardList className="w-4 h-4 text-info" />,
        },
        {
            filename: 'tests.builder',
            title: 'Add test',
            description: 'Author a new timed MCQ mock assessment with configured options and correct answers.',
            cta: 'Create test',
            to: '/admin/add-test',
            icon: <Plus className="w-4 h-4 text-good" />,
        },
    ];

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="admin.console"
                title="admin.overview"
                description="Platform metrics and quick administration shortcuts."
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Stat
                    label="Total students"
                    value={<span className="font-mono">{stats.totalStudents ?? 0}</span>}
                    sublabel="Registered student accounts"
                    icon={<Users className="w-4 h-4" />}
                    tone="accent"
                />
                <Stat
                    label="Tests created"
                    value={<span className="font-mono">{stats.testsCreated ?? 0}</span>}
                    sublabel="Active assessment modules"
                    icon={<FileText className="w-4 h-4" />}
                    tone="info"
                />
                <Stat
                    label="Active users"
                    value={<span className="font-mono">{stats.activeUsers ?? 0}</span>}
                    sublabel="Students with recent activity"
                    icon={<Activity className="w-4 h-4" />}
                    tone="good"
                />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {quickActions.map((action) => (
                    <Window
                        key={action.filename}
                        filename={action.filename}
                        headerRight={action.icon}
                        className="flex flex-col"
                        bodyClassName="flex-1 flex flex-col justify-between gap-4"
                    >
                        <div className="space-y-1.5">
                            <h2 className="text-lg font-semibold text-ink">{action.title}</h2>
                            <p className="text-sm text-muted leading-relaxed">{action.description}</p>
                        </div>
                        <div>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => navigate(action.to)}
                            >
                                <span>{action.cta}</span>
                                <ArrowRight className="w-4 h-4" />
                            </Button>
                        </div>
                    </Window>
                ))}
            </div>
        </div>
    );
};

export default AdminDashboard;
