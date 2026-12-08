import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Award,
  BarChart2,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  Lightbulb,
  Link2,
  Map,
  Mic,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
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
import { Line } from 'react-chartjs-2';
import api from '../../services/api';
import useAuthStore from '../../store/useAuthStore';
import OnboardingTour from '../../components/guide/OnboardingTour';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Progress,
  Skeleton,
  Stat,
  Tabs,
  Window,
  useConfirm,
  useToast,
} from '../../components/ui';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const readThemeTokens = () => {
  if (typeof window === 'undefined') {
    return {
      cyan: 'rgb(95 227 240)',
      green: 'rgb(126 231 135)',
      muted: 'rgb(140 149 179)',
      line: 'rgb(42 50 80)',
      panel: 'rgb(21 26 44)',
      text: 'rgb(231 234 246)',
    };
  }
  const styles = getComputedStyle(document.documentElement);
  return {
    cyan: styles.getPropertyValue('--cyan').trim() || 'rgb(95 227 240)',
    green: styles.getPropertyValue('--green').trim() || 'rgb(126 231 135)',
    muted: styles.getPropertyValue('--muted').trim() || 'rgb(140 149 179)',
    line: styles.getPropertyValue('--line').trim() || 'rgb(42 50 80)',
    panel: styles.getPropertyValue('--panel').trim() || 'rgb(21 26 44)',
    text: styles.getPropertyValue('--text').trim() || 'rgb(231 234 246)',
  };
};

const difficultyVariant = (difficulty) => {
  if (difficulty === 'Easy') return 'good';
  if (difficulty === 'Medium') return 'warn';
  if (difficulty === 'Hard') return 'bad';
  return 'neutral';
};

const formatRemainingTime = (ms) => {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
};

const Dashboard = () => {
  const { user, refreshUser } = useAuthStore();
  const navigate = useNavigate();
  const { toast } = useToast();
  const confirm = useConfirm();

  const [tests, setTests] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [graphType, setGraphType] = useState('tests');
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [insights, setInsights] = useState(null);
  const [insightsLoading, setInsightsLoading] = useState(true);
  const [insightsNotice, setInsightsNotice] = useState('');
  const [chartTokens, setChartTokens] = useState(readThemeTokens);

  // LeetCode verification UI state (status & pending code come strictly from server auth user)
  const [isVerifyingLc, setIsVerifyingLc] = useState(false);
  const [verificationError, setVerificationError] = useState('');
  const [expiredNotice, setExpiredNotice] = useState('');
  const [lcUsernameInput, setLcUsernameInput] = useState('');
  const [initiatingLc, setInitiatingLc] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const lcInputRef = useRef(null);
  const expiredSyncDoneRef = useRef(false);

  useEffect(() => {
    const updateChartTokens = () => setChartTokens(readThemeTokens());
    const observer = new MutationObserver(updateChartTokens);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    setInsightsLoading(true);

    try {
      const [testsRes, analyticsRes] = await Promise.all([
        api.get('/tests'),
        api.get('/analytics/student'),
      ]);

      setTests(testsRes.data?.data || []);
      const analyticsData = analyticsRes.data?.data || {};

      let isVerifiedUser = useAuthStore.getState().user?.leetcodeStatus === 'verified';
      if (!useAuthStore.getState().user && refreshUser) {
        const loaded = await refreshUser();
        isVerifiedUser = loaded?.leetcodeStatus === 'verified';
      }

      if (isVerifiedUser) {
        try {
          const leetcodeRes = await api.get('/leetcode/analytics');
          analyticsData.leetcode = leetcodeRes.data?.data || null;
        } catch {
          analyticsData.leetcode = null;
        }
      } else {
        analyticsData.leetcode = null;
      }

      setAnalytics(analyticsData);
      setLoading(false);

      setInsightsNotice('');
      try {
        const insightsRes = await api.post('/ai/insights', {
          testPerformance: analyticsData.history || [],
          leetCodeStats: analyticsData.leetcode || {},
        });
        if (insightsRes.data?.success) {
          setInsights(insightsRes.data);
        } else {
          setInsights({
            short_summary: 'Complete a mock test or link LeetCode to unlock tailored study insights.',
            action_item: 'Take an initial test or link your LeetCode username above.',
          });
        }
      } catch (insightsErr) {
        const status = insightsErr?.response?.status;
        const retryAfter = insightsErr?.response?.data?.retryAfter;
        let notice = '';
        if (status === 429) {
          notice = retryAfter
            ? `Insights rate limit reached. Try again in ${retryAfter}s.`
            : insightsErr?.response?.data?.error || 'Too many insights requests. Please wait a moment.';
          toast({ title: 'AI insights rate limited', description: notice, variant: 'warn' });
        } else if (status === 503) {
          notice = insightsErr?.response?.data?.error || 'AI is temporarily unavailable right now.';
          toast({ title: 'AI insights unavailable', description: notice, variant: 'danger' });
        }
        if (notice) {
          setInsightsNotice(notice);
        }
        setInsights({
          short_summary: 'Keep practicing consistently across your target topics.',
          action_item: 'Take a timed mock test to generate fresh performance signals.',
        });
      } finally {
        setInsightsLoading(false);
      }
    } catch (err) {
      console.error('Error fetching dashboard data', err);
      setFetchError(err.response?.data?.error || 'Could not load dashboard metrics.');
      setLoading(false);
      setInsightsLoading(false);
    }
  }, [refreshUser, toast]);

  const pendingExpiresAtMs = user?.leetcodePending?.expiresAt
    ? new Date(user.leetcodePending.expiresAt).getTime()
    : null;
  const isServerPending =
    user?.leetcodeStatus === 'pending' &&
    Boolean(user?.leetcodePending?.code) &&
    Number.isFinite(pendingExpiresAtMs);
  const pendingRemainingMs = isServerPending ? pendingExpiresAtMs - nowMs : 0;
  const effectiveLcStatus =
    user?.leetcodeStatus === 'verified'
      ? 'verified'
      : isServerPending && pendingRemainingMs > 0
      ? 'pending'
      : 'none';

  useEffect(() => {
    if (!isServerPending) {
      expiredSyncDoneRef.current = false;
      return undefined;
    }

    setNowMs(Date.now());
    const intervalId = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [isServerPending, pendingExpiresAtMs]);

  useEffect(() => {
    if (isServerPending && pendingRemainingMs <= 0 && !expiredSyncDoneRef.current) {
      expiredSyncDoneRef.current = true;
      setExpiredNotice('Verification code expired. Start linking again.');
      setVerificationError('');
      refreshUser();
    }
  }, [isServerPending, pendingRemainingMs, refreshUser]);

  useEffect(() => {
    fetchData();

    const hasSeenOnboarding = localStorage.getItem('onboarding_completed');
    let timerId;
    if (!hasSeenOnboarding) {
      timerId = window.setTimeout(() => setShowOnboarding(true), 1000);
    }
    return () => {
      if (timerId) window.clearTimeout(timerId);
    };
  }, [fetchData]);

  const focusLeetCodeInput = () => {
    lcInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => lcInputRef.current?.focus(), 180);
  };

  const handleInitiateVerification = async (e) => {
    e?.preventDefault();
    if (!lcUsernameInput.trim()) {
      toast({
        title: 'Username required',
        description: 'Enter your LeetCode username first.',
        variant: 'warn',
      });
      lcInputRef.current?.focus();
      return;
    }

    setInitiatingLc(true);
    setVerificationError('');
    setExpiredNotice('');
    try {
      const res = await api.post('/leetcode/initiate-verification', {
        username: lcUsernameInput.trim(),
      });
      if (res.data?.success) {
        await refreshUser();
      }
    } catch (err) {
      toast({
        title: 'Verification setup failed',
        description: err.response?.data?.error || 'Failed to initiate verification.',
        variant: 'bad',
      });
    } finally {
      setInitiatingLc(false);
    }
  };

  const handleVerifyLeetCode = async () => {
    setIsVerifyingLc(true);
    setVerificationError('');
    try {
      const res = await api.post('/leetcode/verify');
      if (res.data?.success) {
        toast({
          title: 'LeetCode verified',
          description: 'Your problem analytics are now synced.',
          variant: 'good',
        });
        setLcUsernameInput('');
        setExpiredNotice('');
        await refreshUser();
        await fetchData();
      }
    } catch (err) {
      const message =
        err.response?.data?.error ||
        'Verification failed. Confirm your Display Name and try again.';
      setVerificationError(message);
      await refreshUser();
    } finally {
      setIsVerifyingLc(false);
    }
  };

  const handleCancelVerification = async () => {
    try {
      await api.post('/leetcode/cancel-verification');
      setVerificationError('');
      setExpiredNotice('');
      await refreshUser();
      await fetchData();
    } catch (err) {
      toast({
        title: 'Cancel failed',
        description: err.response?.data?.error || 'Could not cancel verification.',
        variant: 'bad',
      });
    }
  };

  const handleDismissResetNotice = async () => {
    try {
      await api.post('/leetcode/dismiss-reset-notice');
      await refreshUser();
    } catch {
      // ignore non-critical dismiss failure
    }
  };

  const handleUnlinkLeetCode = async () => {
    const ok = await confirm({
      title: 'Unlink LeetCode account',
      description: `Disconnect ${user?.leetcodeUsername || 'your LeetCode profile'} from Placement Saathi?`,
      confirmLabel: 'Unlink',
      cancelLabel: 'Keep linked',
      variant: 'danger',
    });
    if (!ok) return;

    try {
      await api.post('/leetcode/unlink');
      toast({
        title: 'LeetCode unlinked',
        description: 'You can link another handle anytime.',
        variant: 'info',
      });
      setGraphType('tests');
      await refreshUser();
      await fetchData();
    } catch (err) {
      toast({
        title: 'Unlink failed',
        description: err.response?.data?.error || 'Could not unlink LeetCode account.',
        variant: 'bad',
      });
    }
  };

  const handleCopyCode = async () => {
    const code = user?.leetcodePending?.code;
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      toast({
        title: 'Verification code copied',
        description: code,
        variant: 'good',
      });
    } catch {
      toast({
        title: 'Copy failed',
        description: 'Select and copy the code manually.',
        variant: 'warn',
      });
    }
  };

  const totalTests = analytics?.stats?.totalTests || 0;
  const totalPass = analytics?.stats?.totalPass || 0;
  const hasLeetCode = effectiveLcStatus === 'verified';
  const isNewUser = totalTests === 0 && !hasLeetCode;
  const rawAccuracy = analytics?.stats?.avgScore ?? analytics?.stats?.avgAccuracy;
  const accuracyDisplay = totalTests > 0 && rawAccuracy !== undefined && rawAccuracy !== null
    ? `${Math.round(rawAccuracy)}%`
    : '-';

  const performanceData =
    graphType === 'tests'
      ? {
          labels: analytics?.history?.map((_, i) => `T${i + 1}`) || [],
          datasets: [
            {
              label: 'Accuracy (%)',
              data: analytics?.history?.map((h) => Math.round(h.accuracy)) || [],
              borderColor: chartTokens.cyan,
              backgroundColor: chartTokens.cyan,
              fill: false,
              tension: 0.25,
              borderWidth: 2,
              pointRadius: 4,
              pointHoverRadius: 6,
              pointBackgroundColor: chartTokens.panel,
              pointBorderColor: chartTokens.cyan,
              pointBorderWidth: 2,
            },
          ],
        }
      : {
          labels:
            analytics?.leetcode?.submissionHistory?.map((h) => {
              const date = new Date(h.date);
              return `${date.getDate()}/${date.getMonth() + 1}`;
            }) || [],
          datasets: [
            {
              label: 'Problems solved',
              data: analytics?.leetcode?.submissionHistory?.map((h) => h.count) || [],
              borderColor: chartTokens.green,
              backgroundColor: chartTokens.green,
              fill: false,
              tension: 0.25,
              borderWidth: 2,
              pointRadius: 4,
              pointHoverRadius: 6,
              pointBackgroundColor: chartTokens.panel,
              pointBorderColor: chartTokens.green,
              pointBorderWidth: 2,
            },
          ],
        };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        enabled: true,
        backgroundColor: chartTokens.panel,
        borderColor: chartTokens.line,
        borderWidth: 1,
        titleColor: chartTokens.text,
        bodyColor: chartTokens.muted,
        titleFont: { family: 'JetBrains Mono', size: 12, weight: 'bold' },
        bodyFont: { family: 'JetBrains Mono', size: 12 },
        padding: 10,
        cornerRadius: 8,
        displayColors: false,
        callbacks: {
          title: (items) =>
            graphType === 'tests' ? `Test ${items[0]?.label}` : `Date ${items[0]?.label}`,
          label: (context) =>
            graphType === 'tests'
              ? `Accuracy: ${context.parsed.y}%`
              : `Solved: ${context.parsed.y}`,
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: graphType === 'tests' ? 100 : undefined,
        grid: { color: chartTokens.line },
        border: { display: false },
        ticks: {
          color: chartTokens.muted,
          font: { family: 'JetBrains Mono', size: 11 },
          stepSize: graphType === 'leetcode' ? 1 : undefined,
          callback: (value) => {
            if (graphType === 'leetcode' && !Number.isInteger(value)) return '';
            return graphType === 'tests' ? `${value}%` : value;
          },
        },
      },
      x: {
        grid: { color: chartTokens.line },
        border: { display: false },
        ticks: {
          color: chartTokens.muted,
          font: { family: 'JetBrains Mono', size: 11 },
        },
      },
    },
    interaction: { mode: 'index', intersect: false },
  };

  const hasChartData =
    (graphType === 'tests' && (analytics?.history?.length || 0) > 0) ||
    (graphType === 'leetcode' && (analytics?.leetcode?.submissionHistory?.length || 0) > 0);

  if (loading) {
    return (
      <div className="max-w-content mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-col md:flex-row justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-8 w-56" />
          </div>
          <Skeleton className="h-12 w-full md:w-80" />
        </div>
        <Skeleton className="h-28 w-full" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-72 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="max-w-content mx-auto px-4 sm:px-6 py-10">
        <Window filename="dashboard.error">
          <EmptyState
            icon={RefreshCw}
            eyebrow="// fetch failed"
            title="Could not load dashboard"
            description={fetchError}
            actionLabel="Retry"
            onAction={fetchData}
          />
        </Window>
      </div>
    );
  }

  const firstTestPath =
    tests.length > 0 ? `/test/${tests[0]._id}/instructions` : '/learning';

  const onboardingChecklist = [
    {
      id: 'leetcode',
      label: 'Link your LeetCode account',
      done: hasLeetCode,
      action: (
        <Button size="sm" variant={hasLeetCode ? 'ghost' : 'secondary'} onClick={focusLeetCodeInput}>
          {hasLeetCode ? 'Connected' : 'Link account'}
        </Button>
      ),
    },
    {
      id: 'test',
      label: 'Take your first mock test',
      done: totalTests > 0,
      action: (
        <Link to={firstTestPath}>
          <Button size="sm" variant={totalTests > 0 ? 'ghost' : 'secondary'}>
            {tests.length > 0 ? 'Start test' : 'Browse practice'}
          </Button>
        </Link>
      ),
    },
    {
      id: 'interview',
      label: 'Try an AI mock interview',
      done: false,
      action: (
        <Link to="/mock-interview">
          <Button size="sm" variant="secondary">
            Open studio
          </Button>
        </Link>
      ),
    },
  ];

  const lcStep = effectiveLcStatus === 'verified' ? 3 : effectiveLcStatus === 'pending' ? 2 : 1;

  return (
    <div className="max-w-content mx-auto px-4 sm:px-6 py-8 space-y-8">
      {showOnboarding && <OnboardingTour onComplete={() => setShowOnboarding(false)} />}

      {/* Greeting row + 3-state LeetCode verification */}
      <section className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
        <div>
          <p className="font-mono text-xs text-accent mb-1.5">// student.dashboard</p>
          <h1 className="font-sans text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Hello, {user?.name?.split(' ')[0] || 'Student'}
          </h1>
          <p className="font-sans text-sm text-muted mt-1">
            Track weak LeetCode topics, mock test accuracy, and next study actions.
          </p>
        </div>

        <Window
          filename="leetcode.link"
          className="w-full lg:max-w-md"
          headerRight={
            <Badge variant={hasLeetCode ? 'good' : lcStep === 2 ? 'warn' : 'neutral'}>
              step {lcStep}/3
            </Badge>
          }
        >
          {effectiveLcStatus === 'verified' ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-good shrink-0" aria-hidden="true" />
                <span className="font-mono text-xs text-muted">verified:</span>
                <span className="font-mono text-xs font-bold text-good truncate">
                  {user?.leetcodeUsername}
                </span>
              </div>
              <Button size="sm" variant="danger" onClick={handleUnlinkLeetCode}>
                Unlink
              </Button>
            </div>
          ) : effectiveLcStatus === 'pending' ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-sans text-xs text-muted">
                  Verify <span className="font-mono font-bold text-ink">{user?.leetcodePending?.username}</span>: add this temporary code to your Display Name.
                </p>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-warn">
                  <Clock className="w-3 h-3" aria-hidden="true" />
                  {formatRemainingTime(pendingRemainingMs)} left
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 bg-panel-2 border border-line rounded-lg px-3 py-2">
                <code className="font-mono text-sm font-bold text-good tracking-wider">
                  {user?.leetcodePending?.code}
                </code>
                <Button size="sm" variant="secondary" icon={Copy} onClick={handleCopyCode}>
                  Copy
                </Button>
              </div>

              <ol className="space-y-1 font-mono text-xs text-muted">
                <li>
                  1. Open{' '}
                  <a
                    href="https://leetcode.com/profile/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent hover:underline inline-flex items-center gap-1"
                  >
                    leetcode.com/profile
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </li>
                <li>2. Add the code to your Display Name and save.</li>
                <li>3. Click Verify now (you can remove it afterward).</li>
              </ol>

              {verificationError && (
                <p role="alert" className="font-mono text-xs text-bad bg-bad-soft border border-bad rounded-lg p-2.5">
                  {verificationError}
                </p>
              )}

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  className="flex-1"
                  isLoading={isVerifyingLc}
                  onClick={handleVerifyLeetCode}
                >
                  Verify now
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleCancelVerification}
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {user?.leetcodeResetNotice && (
                <div role="status" className="flex items-start justify-between gap-2 font-mono text-xs text-warn bg-warn/10 border border-warn/40 rounded-lg p-2.5">
                  <span>
                    Your previous unverified LeetCode link was reset. Start linking again.
                  </span>
                  <button
                    type="button"
                    onClick={handleDismissResetNotice}
                    className="text-muted hover:text-ink underline shrink-0"
                  >
                    Dismiss
                  </button>
                </div>
              )}
              {expiredNotice && (
                <p role="status" className="font-mono text-xs text-warn bg-warn/10 border border-warn/40 rounded-lg p-2.5">
                  {expiredNotice}
                </p>
              )}
              <form onSubmit={handleInitiateVerification} className="flex flex-col sm:flex-row gap-2">
                <div className="flex-1">
                  <Input
                    id="leetcode-username-input"
                    ref={lcInputRef}
                    type="text"
                    placeholder="LeetCode username"
                    aria-label="LeetCode username"
                    value={lcUsernameInput}
                    onChange={(e) => setLcUsernameInput(e.target.value)}
                  />
                </div>
                <Button type="submit" size="md" isLoading={initiatingLc} icon={Link2}>
                  Link
                </Button>
              </form>
            </div>
          )}
        </Window>
      </section>

      {/* New-user Get Started Checklist */}
      {isNewUser && (
        <Window filename="first-steps.md">
          <div className="mb-4">
            <p className="font-mono text-xs text-accent mb-1">// getting started</p>
            <h2 className="font-sans text-lg font-bold text-ink">
              Complete your first three steps
            </h2>
          </div>
          <div className="divide-y divide-line border border-line rounded-lg bg-panel-2">
            {onboardingChecklist.map((step, idx) => (
              <div
                key={step.id}
                className="px-4 py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {step.done ? (
                    <CheckCircle2 className="w-4 h-4 text-good shrink-0" aria-hidden="true" />
                  ) : (
                    <Circle className="w-4 h-4 text-muted shrink-0" aria-hidden="true" />
                  )}
                  <span className="font-mono text-xs text-muted">0{idx + 1}</span>
                  <span className="font-sans text-sm font-medium text-ink">
                    {step.label}
                  </span>
                </div>
                {step.action}
              </div>
            ))}
          </div>
        </Window>
      )}

      {/* Ruled Stats Strip */}
      <Window filename="stats.summary" padding="none">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-line">
          <div className="p-5">
            <Stat
              label="Tests taken"
              value={totalTests}
              sublabel="Completed mock assessments"
              icon={Activity}
            />
          </div>
          <div className="p-5">
            <Stat
              label="LeetCode solved"
              value={hasLeetCode ? analytics?.leetcode?.totalSolved?.all ?? '-' : '-'}
              sublabel={
                hasLeetCode && analytics?.leetcode?.totalSolved
                  ? `E ${analytics.leetcode.totalSolved.easy} · M ${analytics.leetcode.totalSolved.medium} · H ${analytics.leetcode.totalSolved.hard}`
                  : 'Link LeetCode to sync'
              }
              icon={TrendingUp}
              tone={hasLeetCode ? 'good' : 'default'}
            />
          </div>
          <div className="p-5">
            <Stat
              label="Tests passed"
              value={totalPass}
              sublabel="Passing score threshold"
              icon={Award}
            />
          </div>
          <div className="p-5">
            <Stat
              label="Avg accuracy"
              value={accuracyDisplay}
              sublabel={totalTests > 0 ? 'Across recorded tests' : 'No tests recorded yet'}
              icon={BarChart2}
              tone={totalTests > 0 ? 'accent' : 'default'}
            />
          </div>
        </div>
      </Window>

      {/* LeetCode Analysis & Recommended Problems */}
      {hasLeetCode && analytics?.leetcode ? (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Window filename="analysis.report">
            {analytics.leetcode.analyzedTags?.length > 0 ? (
              <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
                {analytics.leetcode.analyzedTags.map((tag, idx) => {
                  const variant =
                    tag.status === 'Strong' ? 'good' : tag.status === 'Average' ? 'warn' : 'bad';
                  return (
                    <Progress
                      key={`${tag.tagName}-${idx}`}
                      label={tag.tagName}
                      value={tag.score * 10}
                      variant={variant}
                      statusText={`${tag.score}/10 ${tag.status?.toLowerCase() || ''}`}
                      statusVariant={variant}
                    />
                  );
                })}
              </div>
            ) : (
              <EmptyState
                icon={Activity}
                eyebrow="// no tags"
                title="No topic breakdown yet"
                description="Solve tagged problems on LeetCode to generate topic strength scores."
              />
            )}
          </Window>

          <Window filename="recommended.problems">
            {analytics.leetcode.recommendations?.length > 0 ? (
              <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
                {analytics.leetcode.recommendations.map((rec, i) => (
                  <div key={`${rec.topic}-${i}`} className="space-y-2">
                    <p className="font-mono text-xs text-muted">
                      weak topic: <span className="text-bad font-bold">{rec.topic}</span>
                    </p>
                    <div className="space-y-1.5">
                      {rec.problems.map((prob, j) => (
                        <a
                          key={`${prob.titleSlug}-${j}`}
                          href={`https://leetcode.com/problems/${prob.titleSlug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border border-line bg-panel-2 hover:border-accent transition-colors"
                        >
                          <span className="font-sans text-sm font-medium text-ink truncate">
                            {prob.title}
                          </span>
                          <Badge variant={difficultyVariant(prob.difficulty)}>
                            {prob.difficulty}
                          </Badge>
                        </a>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={CheckCircle2}
                eyebrow="// all clear"
                title="No weak topics detected"
                description="Keep maintaining accuracy across your current LeetCode tags."
              />
            )}
          </Window>
        </section>
      ) : (
        <Window filename="analysis.report">
          <EmptyState
            icon={Link2}
            eyebrow="// leetcode analysis"
            title="Link LeetCode to see your topic strengths"
            description="Once verified, Placement Saathi scores your DSA topics and recommends weak-area problems."
            actionLabel="Link LeetCode"
            onAction={focusLeetCodeInput}
          />
        </Window>
      )}

      {/* AI Insights Note Window */}
      <Window
        filename="ai.insights"
        headerRight={<Badge variant="info">note</Badge>}
      >
        <div className="flex items-start gap-3 border-l-2 border-info pl-4">
          <Lightbulb className="w-5 h-5 text-info shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1 min-w-0">
            {insightsLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ) : (
              <div className="space-y-1.5">
                {insightsNotice && (
                  <p role="alert" className="font-mono text-xs text-warn bg-warn-soft border border-warn/40 rounded px-2 py-1">
                    {insightsNotice}
                  </p>
                )}
                <p className="font-sans text-sm text-ink leading-relaxed">
                  {insights?.short_summary}
                </p>
                <p className="font-mono text-xs text-accent">
                  next: {insights?.action_item}
                </p>
              </div>
            )}
          </div>
        </div>
      </Window>

      {/* Performance Chart & Recommended Tests */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <Window
            filename="performance.chart"
            headerRight={
              !isNewUser && (
                <Tabs
                  size="sm"
                  value={graphType}
                  onChange={setGraphType}
                  items={[
                    { value: 'tests', label: 'Tests' },
                    { value: 'leetcode', label: 'LeetCode', disabled: !hasLeetCode },
                  ]}
                />
              )
            }
          >
            {isNewUser ? (
              <EmptyState
                icon={BarChart2}
                eyebrow="// no history yet"
                title="Take a test or link LeetCode to track progress"
                description="Your accuracy trend and daily solved counts appear here after your first session."
                actionLabel={tests.length > 0 ? 'Start first test' : 'Open learning'}
                onAction={() => navigate(firstTestPath)}
              />
            ) : hasChartData ? (
              <div className="h-72">
                <Line options={chartOptions} data={performanceData} />
              </div>
            ) : (
              <EmptyState
                icon={Activity}
                eyebrow="// empty series"
                title={
                  graphType === 'tests'
                    ? 'No mock test scores recorded yet'
                    : 'No recent LeetCode submissions found'
                }
                description="Switch tabs above or complete a new practice session."
                actionLabel="Start a test"
                onAction={() => navigate(firstTestPath)}
              />
            )}
          </Window>
        </div>

        <div className="lg:col-span-4">
          <Window
            filename="recommended.tests"
            headerRight={
              <Link
                to="/learning"
                className="font-mono text-xs text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
              >
                view all
              </Link>
            }
          >
            {tests.length === 0 ? (
              <EmptyState
                icon={FileText}
                eyebrow="// queue empty"
                title="No tests available yet"
                description="Review CS notes and AI practice quizzes while new mock tests are added."
                actionLabel="Open learning"
                onAction={() => navigate('/learning')}
              />
            ) : (
              <div className="space-y-3">
                {tests.slice(0, 3).map((test) => (
                  <Card key={test._id} padding="sm" hover className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-sans text-sm font-bold text-ink leading-snug">
                        {test.title}
                      </h3>
                      <Badge variant={difficultyVariant(test.difficulty)}>
                        {test.difficulty}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-4 font-mono text-xs text-muted">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        {test.duration}m
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                        {test.questions.length} Qs
                      </span>
                    </div>
                    <Link to={`/test/${test._id}/instructions`} className="block">
                      <Button variant="secondary" size="sm" className="w-full">
                        Start test
                      </Button>
                    </Link>
                  </Card>
                ))}
              </div>
            )}
          </Window>
        </div>
      </section>

      {/* Four Quick-Action Links */}
      <section aria-labelledby="quick-actions-heading" className="space-y-3">
        <p id="quick-actions-heading" className="font-mono text-xs text-accent">
          // quick actions
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <QuickActionCard
            to="/scan-resume"
            dataTour="scan-resume"
            icon={FileText}
            title="ATS Resume Scanner"
            desc="Compare resume keywords against a JD."
          />
          <QuickActionCard
            to="/roadmap"
            icon={Map}
            title="Study Roadmap"
            desc="Follow your weekly weak-subject plan."
          />
          <QuickActionCard
            to="/mock-interview"
            dataTour="mock-interview"
            icon={Mic}
            title="AI Mock Interview"
            desc="Practise voice answers with recording."
          />
          <QuickActionCard
            to="/learning"
            dataTour="learning"
            icon={BookOpen}
            title="Structured Learning"
            desc="Read CS notes and solve practice sets."
          />
        </div>
      </section>
    </div>
  );
};

const QuickActionCard = ({ to, dataTour, icon, title, desc }) => {
  const ActionIcon = icon;
  return (
    <Link
      to={to}
      data-tour={dataTour}
      className="block group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-xl"
    >
      <Card hover padding="sm" className="h-full flex items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg border border-line bg-panel-2 flex items-center justify-center text-accent shrink-0">
            <ActionIcon className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 className="font-sans text-sm font-bold text-ink group-hover:text-accent transition-colors">
              {title}
            </h3>
            <p className="font-sans text-xs text-muted mt-0.5">{desc}</p>
          </div>
        </div>
        <ArrowRight
          className="w-4 h-4 text-muted group-hover:text-accent transition-colors shrink-0"
          aria-hidden="true"
        />
      </Card>
    </Link>
  );
};

export default Dashboard;
