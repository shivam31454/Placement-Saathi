import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Circle, Map, RefreshCw } from 'lucide-react';
import api from '../../services/api';
import useAuthStore from '../../store/useAuthStore';
import {
  Badge,
  EmptyState,
  PageHeader,
  Progress,
  Skeleton,
  Window,
} from '../../components/ui';

const readSavedTasks = (storageKey) => {
  try {
    const raw = localStorage.getItem(storageKey);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const RoadmapTimeline = ({ storageKey, roadmap }) => {
  const [completedTasks, setCompletedTasks] = useState(() => readSavedTasks(storageKey));

  const toggleTask = (weekIndex, taskIndex) => {
    const key = `${weekIndex}-${taskIndex}`;
    setCompletedTasks((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  const totalTasks = roadmap.reduce((acc, week) => acc + (week.tasks?.length || 0), 0);
  const doneCount = roadmap.reduce((acc, week, wIdx) => {
    const weekDone = (week.tasks || []).filter((_, tIdx) => completedTasks[`${wIdx}-${tIdx}`]).length;
    return acc + weekDone;
  }, 0);
  const pct = totalTasks > 0 ? Math.round((doneCount / totalTasks) * 100) : 0;

  return (
    <div className="space-y-8">
      <Window
        filename="roadmap.progress"
        headerRight={
          <Badge variant={doneCount === totalTasks && totalTasks > 0 ? 'good' : 'accent'}>
            {doneCount} of {totalTasks} tasks done
          </Badge>
        }
      >
        <Progress
          label="Overall roadmap completion"
          value={pct}
          showValue
          variant={doneCount === totalTasks && totalTasks > 0 ? 'good' : 'accent'}
        />
      </Window>

      <div className="relative pl-6 sm:pl-8 border-l border-line space-y-6">
        {roadmap.map((week, wIdx) => {
          const weekTasks = week.tasks || [];
          const weekDone = weekTasks.filter((_, tIdx) => completedTasks[`${wIdx}-${tIdx}`]).length;

          return (
            <div key={wIdx} className="relative">
              <div
                aria-hidden="true"
                className="absolute -left-[37px] sm:-left-[45px] top-3 w-6 h-6 rounded-full border border-accent bg-panel flex items-center justify-center font-mono text-[10px] font-bold text-accent"
              >
                {String(week.week).padStart(2, '0')}
              </div>

              <Window
                filename={`week-${String(week.week).padStart(2, '0')}.plan`}
                headerRight={
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-muted">
                      {weekDone}/{weekTasks.length}
                    </span>
                    <Badge variant="info">{week.focus}</Badge>
                  </div>
                }
              >
                <h2 className="font-sans text-lg font-bold text-ink mb-1">
                  {week.title}
                </h2>
                <p className="font-sans text-sm text-muted mb-4">
                  {week.description}
                </p>

                <div className="space-y-2">
                  {weekTasks.map((task, tIdx) => {
                    const isDone = Boolean(completedTasks[`${wIdx}-${tIdx}`]);
                    return (
                      <button
                        key={tIdx}
                        type="button"
                        aria-pressed={isDone}
                        onClick={() => toggleTask(wIdx, tIdx)}
                        className={`w-full text-left flex items-center gap-3 px-3.5 py-2.5 rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                          isDone
                            ? 'bg-good-soft border-good/50'
                            : 'bg-panel-2 border-line hover:border-accent'
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-4 h-4 text-good shrink-0" aria-hidden="true" />
                        ) : (
                          <Circle className="w-4 h-4 text-muted shrink-0" aria-hidden="true" />
                        )}
                        <span
                          className={`font-sans text-sm ${
                            isDone ? 'text-muted line-through' : 'text-ink'
                          }`}
                        >
                          {task}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </Window>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const StudyRoadmap = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [roadmap, setRoadmap] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const userId = user?._id || user?.id;
  const storageKey = userId ? `roadmap_done_${userId}` : 'roadmap_done_guest';

  const fetchRoadmap = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/analytics/roadmap');
      setRoadmap(res.data?.data || []);
    } catch (err) {
      console.error('Failed to fetch roadmap', err);
      setError(err.response?.data?.error || 'Could not load study roadmap.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRoadmap();
  }, [fetchRoadmap]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <PageHeader
        eyebrow="// study.roadmap"
        title="Personalized Study Roadmap"
        description="A week-by-week remediation plan generated from your test accuracy across CS subjects."
        breadcrumbs={[
          { label: 'dashboard', to: '/dashboard' },
          { label: 'roadmap' },
        ]}
      />

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : error ? (
        <Window filename="roadmap.error">
          <EmptyState
            icon={RefreshCw}
            eyebrow="// fetch failed"
            title="Could not load roadmap"
            description={error}
            actionLabel="Retry"
            onAction={fetchRoadmap}
          />
        </Window>
      ) : roadmap.length === 0 ? (
        <Window filename="study.roadmap">
          <EmptyState
            icon={Map}
            eyebrow="// empty"
            title="No roadmap generated yet"
            description="Complete a mock test on your dashboard so we can identify weak areas."
            actionLabel="Go to dashboard"
            onAction={() => navigate('/dashboard')}
          />
        </Window>
      ) : (
        <RoadmapTimeline key={storageKey} storageKey={storageKey} roadmap={roadmap} />
      )}
    </div>
  );
};

export default StudyRoadmap;
