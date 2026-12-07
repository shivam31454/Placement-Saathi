import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import adminService from '../../services/adminService';
import { Line } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
} from 'chart.js';
import {
    Window,
    Button,
    Badge,
    PageHeader,
    Table,
    TableHeader,
    TableBody,
    TableRow,
    TableHead,
    TableCell,
    Skeleton,
    EmptyState,
} from '../../components/ui';
import { ArrowLeft, ArrowUpDown, ArrowUp, ArrowDown, BarChart3, AlertTriangle } from 'lucide-react';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend
);

const PAGE_SIZE = 10;

const readChartTokens = () => {
    const styles = getComputedStyle(document.documentElement);
    const val = (name, fallback) => styles.getPropertyValue(name).trim() || fallback;
    return {
        accent: val('--cyan', 'rgb(95 227 240)'),
        panel: val('--panel', 'rgb(21 26 44)'),
        line: val('--line', 'rgb(42 50 80)'),
        ink: val('--text', 'rgb(231 234 246)'),
        muted: val('--muted', 'rgb(140 149 179)'),
    };
};

const StudentPerformance = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [performanceData, setPerformanceData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [sortField, setSortField] = useState('date');
    const [sortOrder, setSortOrder] = useState('desc');
    const [currentPage, setCurrentPage] = useState(1);
    const [tokens, setTokens] = useState(() => readChartTokens());

    useEffect(() => {
        const root = document.documentElement;
        const observer = new MutationObserver(() => {
            setTokens(readChartTokens());
        });
        observer.observe(root, { attributes: true, attributeFilter: ['class'] });
        return () => observer.disconnect();
    }, []);

    const fetchPerformance = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const response = await adminService.getStudentPerformance(id);
            setPerformanceData(Array.isArray(response?.data) ? response.data : []);
        } catch {
            setError('Failed to load performance history. Please try again.');
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchPerformance();
    }, [fetchPerformance]);

    const handleSort = (field) => {
        setCurrentPage(1);
        if (sortField === field) {
            setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortField(field);
            setSortOrder(field === 'date' ? 'desc' : 'asc');
        }
    };

    const sortedHistory = useMemo(() => {
        return [...performanceData].sort((a, b) => {
            let cmp = 0;
            if (sortField === 'test') {
                cmp = (a.test?.title || 'Unknown Test').localeCompare(b.test?.title || 'Unknown Test');
            } else if (sortField === 'score') {
                cmp = Number(a.accuracy || 0) - Number(b.accuracy || 0);
            } else if (sortField === 'status') {
                cmp = (a.status || '').localeCompare(b.status || '');
            } else {
                cmp = new Date(a.completedAt || 0).getTime() - new Date(b.completedAt || 0).getTime();
            }
            return sortOrder === 'asc' ? cmp : -cmp;
        });
    }, [performanceData, sortField, sortOrder]);

    const totalPages = Math.max(1, Math.ceil(sortedHistory.length / PAGE_SIZE));
    const safePage = Math.min(currentPage, totalPages);
    const paginatedHistory = sortedHistory.slice(
        (safePage - 1) * PAGE_SIZE,
        safePage * PAGE_SIZE
    );

    const renderSortIcon = (field) => {
        if (sortField !== field) return <ArrowUpDown className="w-3.5 h-3.5 text-muted" />;
        return sortOrder === 'asc'
            ? <ArrowUp className="w-3.5 h-3.5 text-accent" />
            : <ArrowDown className="w-3.5 h-3.5 text-accent" />;
    };

    // Chart uses chronological order (API returns most recent first)
    const chronologicalData = [...performanceData].reverse();

    const chartData = {
        labels: chronologicalData.map((result) =>
            new Date(result.completedAt).toLocaleDateString()
        ),
        datasets: [
            {
                label: 'Accuracy (%)',
                data: chronologicalData.map((result) => result.accuracy),
                borderColor: tokens.accent,
                backgroundColor: tokens.accent,
                borderWidth: 2,
                fill: false,
                tension: 0.25,
                pointRadius: 3.5,
                pointHoverRadius: 5,
                pointBackgroundColor: tokens.panel,
                pointBorderColor: tokens.accent,
                pointBorderWidth: 2,
            },
        ],
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: false,
            },
            tooltip: {
                backgroundColor: tokens.panel,
                borderColor: tokens.line,
                borderWidth: 1,
                titleColor: tokens.ink,
                bodyColor: tokens.muted,
                titleFont: { family: "'JetBrains Mono', monospace", size: 12 },
                bodyFont: { family: "'JetBrains Mono', monospace", size: 12 },
                padding: 10,
                displayColors: false,
                callbacks: {
                    label: (ctx) => `Accuracy: ${ctx.parsed.y}%`,
                },
            },
        },
        scales: {
            y: {
                beginAtZero: true,
                max: 100,
                grid: { color: tokens.line },
                ticks: {
                    color: tokens.muted,
                    font: { family: "'JetBrains Mono', monospace", size: 11 },
                    callback: (value) => `${value}%`,
                },
            },
            x: {
                grid: { display: false },
                ticks: {
                    color: tokens.muted,
                    font: { family: "'JetBrains Mono', monospace", size: 11 },
                },
            },
        },
    };

    return (
        <div className="space-y-6">
            <div>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate('/admin/students')}
                    icon={<ArrowLeft className="w-4 h-4" />}
                >
                    Back to students
                </Button>
            </div>

            <PageHeader
                eyebrow="student.analytics"
                title="Student performance"
                description="Accuracy trajectory and completed mock test attempts."
            />

            {loading ? (
                <div className="space-y-6">
                    <Window filename="accuracy.history">
                        <Skeleton className="h-72 w-full" />
                    </Window>
                    <Window filename="test.history">
                        <div className="space-y-3">
                            {[1, 2, 3, 4].map((row) => (
                                <Skeleton key={row} className="h-10 w-full" />
                            ))}
                        </div>
                    </Window>
                </div>
            ) : error ? (
                <Window filename="performance.error">
                    <EmptyState
                        icon={<AlertTriangle className="w-6 h-6 text-bad" />}
                        eyebrow="load_error"
                        title="Unable to load performance data"
                        description={error}
                        actionLabel="Retry"
                        onAction={fetchPerformance}
                    />
                </Window>
            ) : performanceData.length === 0 ? (
                <Window filename="accuracy.history">
                    <EmptyState
                        icon={<BarChart3 className="w-6 h-6" />}
                        title="No test history yet"
                        description="This student has not taken any tests yet."
                        actionLabel="Back to students"
                        onAction={() => navigate('/admin/students')}
                    />
                </Window>
            ) : (
                <>
                    <Window
                        filename="accuracy.history"
                        headerRight={
                            <span className="font-mono text-xs text-muted">
                                {performanceData.length} attempts
                            </span>
                        }
                    >
                        <div className="h-80 w-full">
                            <Line options={options} data={chartData} />
                        </div>
                    </Window>

                    <Window
                        filename="test.history"
                        padding="none"
                        headerRight={
                            <Badge variant="neutral" className="font-mono">
                                {sortedHistory.length} records
                            </Badge>
                        }
                    >
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>
                                        <button
                                            type="button"
                                            onClick={() => handleSort('test')}
                                            className="inline-flex items-center gap-1.5 text-left hover:text-ink transition-colors"
                                        >
                                            <span>Test name</span>
                                            {renderSortIcon('test')}
                                        </button>
                                    </TableHead>
                                    <TableHead>
                                        <button
                                            type="button"
                                            onClick={() => handleSort('date')}
                                            className="inline-flex items-center gap-1.5 text-left hover:text-ink transition-colors"
                                        >
                                            <span>Date</span>
                                            {renderSortIcon('date')}
                                        </button>
                                    </TableHead>
                                    <TableHead numeric>
                                        <button
                                            type="button"
                                            onClick={() => handleSort('score')}
                                            className="inline-flex items-center gap-1.5 ml-auto hover:text-ink transition-colors"
                                        >
                                            <span>Score</span>
                                            {renderSortIcon('score')}
                                        </button>
                                    </TableHead>
                                    <TableHead>
                                        <button
                                            type="button"
                                            onClick={() => handleSort('status')}
                                            className="inline-flex items-center gap-1.5 text-left hover:text-ink transition-colors"
                                        >
                                            <span>Status</span>
                                            {renderSortIcon('status')}
                                        </button>
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {paginatedHistory.map((item) => {
                                    const passed = String(item.status || '').toLowerCase() === 'pass';
                                    return (
                                        <TableRow key={item._id}>
                                            <TableCell className="font-medium text-ink">
                                                {item.test?.title || 'Unknown Test'}
                                            </TableCell>
                                            <TableCell className="font-mono text-xs text-muted whitespace-nowrap">
                                                {new Date(item.completedAt).toLocaleDateString()}
                                            </TableCell>
                                            <TableCell numeric className="font-mono text-xs text-ink whitespace-nowrap">
                                                {item.score}/{item.totalMarks}{' '}
                                                <span className="text-muted">({item.accuracy}%)</span>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={passed ? 'good' : 'bad'} className="font-mono">
                                                    {item.status}
                                                </Badge>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>

                        <div className="px-4 py-3 border-t border-line bg-panel-2/40 flex flex-wrap items-center justify-between gap-3">
                            <span className="font-mono text-xs text-muted">
                                Page {safePage} of {totalPages} · {sortedHistory.length} total
                            </span>
                            <div className="flex items-center gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                    disabled={safePage <= 1}
                                >
                                    Previous
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                    disabled={safePage >= totalPages}
                                >
                                    Next
                                </Button>
                            </div>
                        </div>
                    </Window>
                </>
            )}
        </div>
    );
};

export default StudentPerformance;
