import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import adminService from '../../services/adminService';
import {
    Window,
    Input,
    Button,
    PageHeader,
    Table,
    TableHeader,
    TableBody,
    TableRow,
    TableHead,
    TableCell,
    Skeleton,
    EmptyState,
    Badge,
} from '../../components/ui';
import { Search, TrendingUp, ArrowUpDown, ArrowUp, ArrowDown, Users, AlertTriangle } from 'lucide-react';

const PAGE_SIZE = 10;

const StudentManagement = () => {
    const navigate = useNavigate();
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [sortField, setSortField] = useState('joined');
    const [sortOrder, setSortOrder] = useState('desc');
    const [currentPage, setCurrentPage] = useState(1);

    const fetchStudents = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const response = await adminService.getStudents();
            setStudents(Array.isArray(response?.data) ? response.data : []);
        } catch {
            setError('Failed to load student directory. Please try again.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchStudents();
    }, [fetchStudents]);

    const handleSort = (field) => {
        setCurrentPage(1);
        if (sortField === field) {
            setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortField(field);
            setSortOrder(field === 'joined' ? 'desc' : 'asc');
        }
    };

    const sortedFilteredStudents = useMemo(() => {
        const query = searchTerm.trim().toLowerCase();
        const filtered = students.filter((student) => {
            if (!query) return true;
            const nameMatch = (student.name || '').toLowerCase().includes(query);
            const emailMatch = (student.email || '').toLowerCase().includes(query);
            return nameMatch || emailMatch;
        });

        return [...filtered].sort((a, b) => {
            let cmp = 0;
            if (sortField === 'name') {
                cmp = (a.name || '').localeCompare(b.name || '');
            } else if (sortField === 'email') {
                cmp = (a.email || '').localeCompare(b.email || '');
            } else {
                cmp = new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
            }
            return sortOrder === 'asc' ? cmp : -cmp;
        });
    }, [students, searchTerm, sortField, sortOrder]);

    const totalPages = Math.max(1, Math.ceil(sortedFilteredStudents.length / PAGE_SIZE));
    const safePage = Math.min(currentPage, totalPages);
    const paginatedStudents = sortedFilteredStudents.slice(
        (safePage - 1) * PAGE_SIZE,
        safePage * PAGE_SIZE
    );

    const renderSortIcon = (field) => {
        if (sortField !== field) return <ArrowUpDown className="w-3.5 h-3.5 text-muted" />;
        return sortOrder === 'asc'
            ? <ArrowUp className="w-3.5 h-3.5 text-accent" />
            : <ArrowDown className="w-3.5 h-3.5 text-accent" />;
    };

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="admin.students"
                title="Student management"
                description="Search registered students, sort columns, and inspect test analytics."
                actions={
                    <div className="relative w-full sm:w-72">
                        <Input
                            placeholder="Search name or email..."
                            value={searchTerm}
                            onChange={(e) => {
                                setSearchTerm(e.target.value);
                                setCurrentPage(1);
                            }}
                            className="pl-9"
                            aria-label="Search students"
                        />
                        <Search
                            className="w-4 h-4 text-muted pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                            aria-hidden="true"
                        />
                    </div>
                }
            />

            {loading ? (
                <Window filename="students.table">
                    <div className="space-y-3">
                        {[1, 2, 3, 4, 5].map((row) => (
                            <Skeleton key={row} className="h-11 w-full" />
                        ))}
                    </div>
                </Window>
            ) : error ? (
                <Window filename="students.error">
                    <EmptyState
                        icon={<AlertTriangle className="w-6 h-6 text-bad" />}
                        eyebrow="load_error"
                        title="Unable to load students"
                        description={error}
                        actionLabel="Retry"
                        onAction={fetchStudents}
                    />
                </Window>
            ) : sortedFilteredStudents.length === 0 ? (
                <Window filename="students.table">
                    <EmptyState
                        icon={<Users className="w-6 h-6" />}
                        title={searchTerm ? 'No students match your search' : 'No students registered yet'}
                        description={
                            searchTerm
                                ? `No accounts matched "${searchTerm}".`
                                : 'Students who create accounts will appear in this directory.'
                        }
                        actionLabel={searchTerm ? 'Clear search' : undefined}
                        onAction={searchTerm ? () => {
                            setSearchTerm('');
                            setCurrentPage(1);
                        } : undefined}
                    />
                </Window>
            ) : (
                <Window
                    filename="students.table"
                    padding="none"
                    headerRight={
                        <Badge variant="neutral" className="font-mono">
                            {sortedFilteredStudents.length} students
                        </Badge>
                    }
                >
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>
                                    <button
                                        type="button"
                                        onClick={() => handleSort('name')}
                                        className="inline-flex items-center gap-1.5 text-left hover:text-ink transition-colors"
                                    >
                                        <span>Name</span>
                                        {renderSortIcon('name')}
                                    </button>
                                </TableHead>
                                <TableHead>
                                    <button
                                        type="button"
                                        onClick={() => handleSort('email')}
                                        className="inline-flex items-center gap-1.5 text-left hover:text-ink transition-colors"
                                    >
                                        <span>Email</span>
                                        {renderSortIcon('email')}
                                    </button>
                                </TableHead>
                                <TableHead>
                                    <button
                                        type="button"
                                        onClick={() => handleSort('joined')}
                                        className="inline-flex items-center gap-1.5 text-left hover:text-ink transition-colors"
                                    >
                                        <span>Joined</span>
                                        {renderSortIcon('joined')}
                                    </button>
                                </TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {paginatedStudents.map((student) => (
                                <TableRow key={student._id}>
                                    <TableCell className="font-medium text-ink">
                                        {student.name}
                                    </TableCell>
                                    <TableCell className="font-mono text-xs text-muted">
                                        {student.email}
                                    </TableCell>
                                    <TableCell className="font-mono text-xs text-muted whitespace-nowrap">
                                        {new Date(student.createdAt).toLocaleDateString()}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            icon={<TrendingUp className="w-4 h-4 text-accent" />}
                                            onClick={() => navigate(`/admin/student/${student._id}`)}
                                        >
                                            View performance
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>

                    <div className="px-4 py-3 border-t border-line bg-panel-2/40 flex flex-wrap items-center justify-between gap-3">
                        <span className="font-mono text-xs text-muted">
                            Page {safePage} of {totalPages} · {sortedFilteredStudents.length} total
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
            )}
        </div>
    );
};

export default StudentManagement;
