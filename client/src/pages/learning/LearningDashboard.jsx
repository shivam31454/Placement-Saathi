import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Code2,
  Cpu,
  Database,
  Network,
  RefreshCw,
} from 'lucide-react';
import learningService from '../../services/learningService';
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  Skeleton,
  Window,
} from '../../components/ui';

const slugify = (name = 'subject') =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || 'subject';

const getSubjectIcon = (name = '') => {
  const lower = name.toLowerCase();
  if (lower.includes('dbms') || lower.includes('database') || lower.includes('sql')) return Database;
  if (lower.includes('os') || lower.includes('operating')) return Cpu;
  if (lower.includes('network') || lower.includes('cn')) return Network;
  if (lower.includes('dsa') || lower.includes('algorithm') || lower.includes('data')) return Code2;
  return BookOpen;
};

const LearningDashboard = () => {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchSubjects = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await learningService.getSubjects();
      if (res.success) {
        setSubjects(res.data || []);
      } else {
        setError('Could not load learning subjects.');
      }
    } catch (err) {
      console.error('Failed to fetch subjects', err);
      setError(err.response?.data?.error || 'Failed to load subjects. Try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSubjects();
  }, [fetchSubjects]);

  return (
    <div className="max-w-content mx-auto px-4 sm:px-6 py-8 space-y-6">
      <PageHeader
        eyebrow="// learning.index"
        title="Learning Modules"
        description="Structured core CS notes and topic-level AI practice sets across your placement subjects."
        breadcrumbs={[
          { label: 'dashboard', to: '/dashboard' },
          { label: 'learning' },
        ]}
      />

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-48 w-full" />
          ))}
        </div>
      ) : error ? (
        <Window filename="learning.error">
          <EmptyState
            icon={RefreshCw}
            eyebrow="// fetch failed"
            title="Could not load subjects"
            description={error}
            actionLabel="Retry"
            onAction={fetchSubjects}
          />
        </Window>
      ) : subjects.length === 0 ? (
        <Window filename="learning.index">
          <EmptyState
            icon={BookOpen}
            eyebrow="// empty"
            title="No subjects found"
            description="Learning tracks have not been published yet. Check back soon."
          />
        </Window>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {subjects.map((subject) => {
            const SubjectIcon = getSubjectIcon(subject.name);
            const topicCount = subject.topicCount ?? subject.topics?.length;
            const filename = `${slugify(subject.name)}.track`;

            return (
              <Window
                key={subject._id}
                filename={filename}
                className="flex flex-col"
                bodyClassName="flex flex-col flex-1 gap-4"
                headerRight={
                  typeof topicCount === 'number' ? (
                    <Badge variant="neutral">{topicCount} topics</Badge>
                  ) : null
                }
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg border border-line bg-panel-2 flex items-center justify-center text-accent shrink-0">
                    <SubjectIcon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-sans text-lg font-bold text-ink tracking-tight">
                      {subject.name}
                    </h2>
                  </div>
                </div>

                <p className="font-sans text-sm text-muted line-clamp-3 flex-1">
                  {subject.description || `Review notes and practice questions for ${subject.name}.`}
                </p>

                <div className="pt-3 border-t border-line flex items-center justify-between">
                  <Link to={`/learning/${subject._id}`} className="w-full">
                    <Button variant="secondary" size="sm" className="w-full justify-between">
                      <span>Open subject</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Button>
                  </Link>
                </div>
              </Window>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default LearningDashboard;
