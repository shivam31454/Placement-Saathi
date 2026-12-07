import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BookOpen, Play, RefreshCw } from 'lucide-react';
import learningService from '../../services/learningService';
import NoteViewer from '../../components/learning/NoteViewer';
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  Select,
  Skeleton,
  Window,
} from '../../components/ui';

const difficultyVariant = (difficulty) => {
  if (difficulty === 'Easy') return 'good';
  if (difficulty === 'Medium') return 'warn';
  if (difficulty === 'Hard') return 'bad';
  return 'neutral';
};

const slugify = (text = 'notes') =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || 'notes';

const SubjectView = () => {
  const { subjectId } = useParams();
  const navigate = useNavigate();
  const [topics, setTopics] = useState([]);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingTopic, setLoadingTopic] = useState(false);
  const [error, setError] = useState('');

  const fetchTopicDetails = useCallback(async (topicId) => {
    setLoadingTopic(true);
    try {
      const res = await learningService.getTopic(topicId);
      if (res.success) {
        setSelectedTopic(res.data);
      }
    } catch (err) {
      console.error('Failed to fetch topic details', err);
    } finally {
      setLoadingTopic(false);
    }
  }, []);

  const fetchTopics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await learningService.getTopicsBySubject(subjectId);
      if (res.success) {
        const list = res.data || [];
        setTopics(list);
        if (list.length > 0) {
          fetchTopicDetails(list[0]._id);
        } else {
          setSelectedTopic(null);
        }
      } else {
        setError('Could not load topics for this subject.');
      }
    } catch (err) {
      console.error('Failed to fetch topics', err);
      setError(err.response?.data?.error || 'Failed to load topics. Try again.');
    } finally {
      setLoading(false);
    }
  }, [fetchTopicDetails, subjectId]);

  useEffect(() => {
    fetchTopics();
  }, [fetchTopics]);

  const handleTopicSelect = (topicId) => {
    if (!topicId) return;
    fetchTopicDetails(topicId);
  };

  const handlePracticeClick = () => {
    if (selectedTopic) {
      navigate(`/practice/${selectedTopic._id}`);
    }
  };

  const subjectName = selectedTopic?.subject?.name || 'Subject';

  return (
    <div className="max-w-content mx-auto px-4 sm:px-6 py-8 space-y-6">
      <PageHeader
        eyebrow="// subject.reader"
        title={selectedTopic?.title || subjectName}
        description={selectedTopic ? `Subject: ${subjectName}` : 'Read topic notes and jump into targeted MCQ practice.'}
        breadcrumbs={[
          { label: 'dashboard', to: '/dashboard' },
          { label: 'learning', to: '/learning' },
          { label: subjectName },
        ]}
        actions={
          selectedTopic && (
            <Button onClick={handlePracticeClick} icon={Play}>
              Practice now
            </Button>
          )
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Skeleton className="lg:col-span-4 h-72 w-full" />
          <Skeleton className="lg:col-span-8 h-96 w-full" />
        </div>
      ) : error ? (
        <Window filename="subject.error">
          <EmptyState
            icon={RefreshCw}
            eyebrow="// fetch failed"
            title="Could not load topics"
            description={error}
            actionLabel="Retry"
            onAction={fetchTopics}
          />
        </Window>
      ) : topics.length === 0 ? (
        <Window filename="topics.index">
          <EmptyState
            icon={BookOpen}
            eyebrow="// empty"
            title="No topics in this subject yet"
            description="Return to the subjects list to pick another track."
            actionLabel="Back to subjects"
            onAction={() => navigate('/learning')}
          />
        </Window>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Mobile Topic Selector */}
          <div className="lg:hidden">
            <Select
              label="Topic"
              value={selectedTopic?._id || topics[0]?._id || ''}
              onChange={(e) => handleTopicSelect(e.target.value)}
            >
              {topics.map((topic, idx) => (
                <option key={topic._id} value={topic._id}>
                  {String(idx + 1).padStart(2, '0')}. {topic.title} ({topic.difficulty})
                </option>
              ))}
            </Select>
          </div>

          {/* Desktop Sticky Topic List */}
          <div className="hidden lg:block lg:col-span-4 lg:sticky lg:top-[76px] z-20">
            <Window
              filename="topics.index"
              padding="none"
              headerRight={<Badge variant="neutral">{topics.length}</Badge>}
            >
              <nav aria-label="Subject topics" className="divide-y divide-line max-h-[calc(100vh-180px)] overflow-y-auto">
                {topics.map((topic, idx) => {
                  const isActive = selectedTopic?._id === topic._id;
                  return (
                    <button
                      key={topic._id}
                      type="button"
                      onClick={() => handleTopicSelect(topic._id)}
                      aria-current={isActive ? 'true' : undefined}
                      className={`w-full text-left px-4 py-3.5 transition-colors flex items-start justify-between gap-3 border-l-2 ${
                        isActive
                          ? 'border-l-accent bg-panel-2 text-ink'
                          : 'border-l-transparent hover:bg-panel-2/60 text-muted hover:text-ink'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="font-mono text-[11px] text-muted block mb-0.5">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="font-sans text-sm font-medium block">
                          {topic.title}
                        </span>
                      </div>
                      <Badge variant={difficultyVariant(topic.difficulty)}>
                        {topic.difficulty}
                      </Badge>
                    </button>
                  );
                })}
              </nav>
            </Window>
          </div>

          {/* Right Reading Pane */}
          <div className="lg:col-span-8">
            <Window
              filename={`${slugify(selectedTopic?.title)}.md`}
              headerRight={
                selectedTopic?.difficulty && (
                  <Badge variant={difficultyVariant(selectedTopic.difficulty)}>
                    {selectedTopic.difficulty}
                  </Badge>
                )
              }
            >
              {loadingTopic ? (
                <div className="space-y-4">
                  <Skeleton className="h-7 w-1/2" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                  <Skeleton className="h-32 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              ) : selectedTopic ? (
                <NoteViewer content={selectedTopic.content} />
              ) : (
                <EmptyState
                  icon={BookOpen}
                  eyebrow="// select topic"
                  title="Choose a topic"
                  description="Pick a topic from the list to read its study notes."
                />
              )}
            </Window>
          </div>
        </div>
      )}
    </div>
  );
};

export default SubjectView;
