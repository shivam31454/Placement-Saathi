import React, { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  Calendar,
  ChevronRight,
  Plus,
  RefreshCw,
  Search,
  Tag,
  ThumbsUp,
  User,
} from 'lucide-react';
import api from '../../services/api';
import useAuthStore from '../../store/useAuthStore';
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  Skeleton,
  Tabs,
  Textarea,
  Window,
  useToast,
} from '../../components/ui';

const slugify = (text = 'story') =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || 'story';

const outcomeVariant = (status) => {
  if (status === 'Selected') return 'good';
  if (status === 'Rejected') return 'bad';
  return 'warn';
};

const difficultyVariant = (difficulty) => {
  if (difficulty === 'Easy') return 'good';
  if (difficulty === 'Medium') return 'warn';
  if (difficulty === 'Hard') return 'bad';
  return 'neutral';
};

const createInitialShareForm = (authorName = '') => ({
  company: '',
  role: '',
  author: authorName,
  batch: '',
  difficulty: 'Medium',
  offerStatus: 'Selected',
  tags: '',
  content: '',
});

const InterviewExperiences = () => {
  const { user } = useAuthStore();
  const { toast } = useToast();

  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('All');
  const [experiences, setExperiences] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Reader & Share Modals
  const [readingExp, setReadingExp] = useState(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareForm, setShareForm] = useState(() => createInitialShareForm(user?.name || ''));
  const [shareErrors, setShareErrors] = useState({});
  const [submittingShare, setSubmittingShare] = useState(false);

  const fetchExperiences = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      let url = '/experiences';
      if (filter !== 'All') {
        url += `?status=${filter}`;
      }
      const response = await api.get(url);
      setExperiences(response.data?.data || []);
    } catch (err) {
      console.error('Error fetching experiences:', err);
      setError('Failed to load interview experiences. Try again.');
    } finally {
      setIsLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchExperiences();
  }, [fetchExperiences]);

  const openShareModal = () => {
    setShareForm(createInitialShareForm(user?.name || ''));
    setShareErrors({});
    setShareOpen(true);
  };

  const handleShareChange = (e) => {
    const { name, value } = e.target;
    setShareForm((prev) => ({ ...prev, [name]: value }));
    if (shareErrors[name]) {
      setShareErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validateShare = () => {
    const errs = {};
    if (!shareForm.company.trim()) errs.company = 'Company name is required.';
    if (!shareForm.role.trim()) errs.role = 'Role is required.';
    if (!shareForm.author.trim()) errs.author = 'Author name is required.';
    if (!shareForm.content.trim() || shareForm.content.trim().length < 20) {
      errs.content = 'Share at least 20 characters about your rounds.';
    }
    setShareErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleShareSubmit = async (e) => {
    e.preventDefault();
    if (!validateShare()) return;

    setSubmittingShare(true);
    try {
      const tagsArray = shareForm.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const payload = {
        company: shareForm.company.trim(),
        role: shareForm.role.trim(),
        author: shareForm.author.trim(),
        batch: shareForm.batch.trim() || undefined,
        difficulty: shareForm.difficulty,
        offerStatus: shareForm.offerStatus,
        tags: tagsArray,
        content: shareForm.content.trim(),
      };

      const res = await api.post('/experiences', payload);
      if (res.data?.success) {
        toast({
          title: 'Experience published',
          description: `${payload.company} story added to the community feed.`,
          variant: 'good',
        });
        setShareOpen(false);
        await fetchExperiences();
      }
    } catch (err) {
      console.error('Error submitting experience:', err);
      const apiErr = err.response?.data?.error;
      const msg = Array.isArray(apiErr)
        ? apiErr.join(', ')
        : apiErr || 'Could not publish experience. Try again.';
      toast({
        title: 'Publish failed',
        description: msg,
        variant: 'bad',
      });
    } finally {
      setSubmittingShare(false);
    }
  };

  const filteredExperiences = experiences.filter(
    (exp) =>
      exp.company?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      exp.role?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-content mx-auto px-4 sm:px-6 py-8 space-y-6">
      <PageHeader
        eyebrow="// experiences.feed"
        title="Interview Experiences"
        description="Real rounds, questions asked, and outcomes shared by students."
        breadcrumbs={[
          { label: 'dashboard', to: '/dashboard' },
          { label: 'experiences' },
        ]}
        actions={
          <Button icon={Plus} onClick={openShareModal}>
            Share your experience
          </Button>
        }
      />

      {/* Search & Filter Chips */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex-1 max-w-xl">
          <Input
            label="Search company or role"
            placeholder="Search by company (e.g. Amazon) or role..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="font-mono text-xs uppercase tracking-wider text-muted">
            Outcome filter
          </span>
          <Tabs
            value={filter}
            onChange={setFilter}
            items={[
              { value: 'All', label: 'All' },
              { value: 'Selected', label: 'Selected' },
              { value: 'Rejected', label: 'Rejected' },
            ]}
          />
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="h-56 w-full" />
          ))}
        </div>
      ) : error ? (
        <Window filename="experiences.error">
          <EmptyState
            icon={RefreshCw}
            eyebrow="// fetch failed"
            title="Could not load experiences"
            description={error}
            actionLabel="Try again"
            onAction={fetchExperiences}
          />
        </Window>
      ) : filteredExperiences.length === 0 ? (
        <Window filename="experiences.feed">
          <EmptyState
            icon={searchTerm || filter !== 'All' ? Search : Briefcase}
            eyebrow="// no stories"
            title="No experiences found"
            description="Adjust your search/filter or share the first interview story."
            actionLabel={searchTerm || filter !== 'All' ? 'Reset filters' : 'Share your experience'}
            onAction={() => {
              if (searchTerm || filter !== 'All') {
                setSearchTerm('');
                setFilter('All');
              } else {
                openShareModal();
              }
            }}
          />
        </Window>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredExperiences.map((exp) => (
            <Window
              key={exp._id}
              filename={`${slugify(exp.company)}.story`}
              className="flex flex-col"
              bodyClassName="flex flex-col flex-1 gap-4"
              headerRight={
                <Badge variant={outcomeVariant(exp.offerStatus)}>
                  {exp.offerStatus}
                </Badge>
              }
            >
              <div className="flex items-center gap-3">
                <Avatar name={exp.company} size="lg" />
                <div className="min-w-0">
                  <h2 className="font-sans text-lg font-bold text-ink truncate">
                    {exp.company}
                  </h2>
                  <p className="font-sans text-sm text-muted truncate">{exp.role}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-xs text-muted">
                <span className="inline-flex items-center gap-1">
                  <User className="w-3.5 h-3.5" aria-hidden="true" />
                  {exp.author}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  {new Date(exp.date).toLocaleDateString()}
                </span>
                <Badge variant={difficultyVariant(exp.difficulty)}>
                  {exp.difficulty}
                </Badge>
              </div>

              <p className="font-sans text-sm text-ink/90 line-clamp-3 flex-1 leading-relaxed">
                {exp.content}
              </p>

              <div className="pt-3 border-t border-line flex items-center justify-between gap-3">
                <span
                  className="inline-flex items-center gap-1.5 font-mono text-xs text-muted"
                  aria-label={`${exp.likes || 0} likes`}
                >
                  <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{exp.likes || 0}</span>
                </span>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setReadingExp(exp)}
                >
                  <span>Read full story</span>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Button>
              </div>
            </Window>
          ))}
        </div>
      )}

      {/* Reader Modal */}
      <Modal
        isOpen={Boolean(readingExp)}
        onClose={() => setReadingExp(null)}
        filename={readingExp ? `${slugify(readingExp.company)}.story` : 'story.md'}
        title={readingExp ? `${readingExp.company} — ${readingExp.role}` : ''}
        size="lg"
        footer={
          <Button variant="secondary" size="sm" onClick={() => setReadingExp(null)}>
            Close
          </Button>
        }
      >
        {readingExp && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={outcomeVariant(readingExp.offerStatus)}>
                {readingExp.offerStatus}
              </Badge>
              <Badge variant={difficultyVariant(readingExp.difficulty)}>
                {readingExp.difficulty}
              </Badge>
              {readingExp.batch && (
                <Badge variant="neutral">batch {readingExp.batch}</Badge>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-muted pb-3 border-b border-line">
              <span className="inline-flex items-center gap-1">
                <User className="w-3.5 h-3.5" aria-hidden="true" />
                {readingExp.author}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                {new Date(readingExp.date).toLocaleDateString()}
              </span>
              <span className="inline-flex items-center gap-1">
                <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                {readingExp.likes || 0} likes
              </span>
            </div>

            <div className="font-sans text-sm text-ink leading-relaxed whitespace-pre-wrap">
              {readingExp.content}
            </div>

            {readingExp.tags?.length > 0 && (
              <div className="pt-3 border-t border-line flex flex-wrap items-center gap-2">
                <Tag className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
                {readingExp.tags.map((tag, i) => (
                  <Badge key={`${tag}-${i}`} variant="info">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Share Experience Modal */}
      <Modal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        filename="share.experience"
        title="Share your interview experience"
        size="lg"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setShareOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="share-experience-form"
              size="sm"
              isLoading={submittingShare}
            >
              Publish story
            </Button>
          </>
        }
      >
        <form id="share-experience-form" onSubmit={handleShareSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Company"
              name="company"
              placeholder="e.g. Amazon"
              value={shareForm.company}
              onChange={handleShareChange}
              error={shareErrors.company}
              required
            />
            <Input
              label="Role"
              name="role"
              placeholder="e.g. SDE Intern"
              value={shareForm.role}
              onChange={handleShareChange}
              error={shareErrors.role}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Your name"
              name="author"
              placeholder="Author name"
              value={shareForm.author}
              onChange={handleShareChange}
              error={shareErrors.author}
              required
            />
            <Input
              label="Batch (optional)"
              name="batch"
              placeholder="e.g. 2026"
              value={shareForm.batch}
              onChange={handleShareChange}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Difficulty"
              name="difficulty"
              value={shareForm.difficulty}
              onChange={handleShareChange}
            >
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </Select>
            <Select
              label="Outcome"
              name="offerStatus"
              value={shareForm.offerStatus}
              onChange={handleShareChange}
            >
              <option value="Selected">Selected</option>
              <option value="Rejected">Rejected</option>
              <option value="Pending">Pending</option>
            </Select>
          </div>

          <Input
            label="Tags (comma-separated, optional)"
            name="tags"
            placeholder="DSA, DBMS, System Design"
            value={shareForm.tags}
            onChange={handleShareChange}
          />

          <Textarea
            label="Interview rounds and questions"
            name="content"
            rows={5}
            placeholder="Describe each round, topics covered, and advice for peers..."
            value={shareForm.content}
            onChange={handleShareChange}
            error={shareErrors.content}
            required
          />
        </form>
      </Modal>
    </div>
  );
};

export default InterviewExperiences;
