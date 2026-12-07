import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  Code2,
  Eye,
  EyeOff,
  FileText,
  Flame,
  Plus,
  Search,
  Terminal,
  Trash2,
} from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  LoadingSpinner,
  Modal,
  PageHeader,
  Progress,
  Select,
  Skeleton,
  Stat,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  Textarea,
  ThemeToggle,
  Tooltip,
  Window,
  useConfirm,
  useToast,
} from '../components/ui';

const surfaceTokens = [
  { name: 'canvas', cls: 'bg-canvas', cssVar: '--bg' },
  { name: 'panel', cls: 'bg-panel', cssVar: '--panel' },
  { name: 'panel-2', cls: 'bg-panel-2', cssVar: '--panel2' },
  { name: 'line', cls: 'bg-line', cssVar: '--line' },
  { name: 'ink', cls: 'bg-ink', cssVar: '--text' },
  { name: 'muted', cls: 'bg-muted', cssVar: '--muted' },
];

const semanticTokens = [
  {
    name: 'accent (cyan)',
    meaning: 'Primary actions, links, focus rings',
    cls: 'bg-accent',
    badge: 'accent',
    cssVar: '--cyan',
  },
  {
    name: 'good (green)',
    meaning: 'Strong, correct, passed, success',
    cls: 'bg-good',
    badge: 'good',
    cssVar: '--green',
  },
  {
    name: 'warn (amber)',
    meaning: 'Average, warning, marked for review',
    cls: 'bg-warn',
    badge: 'warn',
    cssVar: '--amber',
  },
  {
    name: 'bad (pink)',
    meaning: 'Weak, wrong, missing, error, danger',
    cls: 'bg-bad',
    badge: 'bad',
    cssVar: '--pink',
  },
  {
    name: 'info (violet)',
    meaning: 'Informational, secondary highlights',
    cls: 'bg-info',
    badge: 'info',
    cssVar: '--violet',
  },
];

const readLiveTokens = () => {
  if (typeof window === 'undefined') return {};
  const styles = getComputedStyle(document.documentElement);
  const vars = ['--bg', '--panel', '--panel2', '--line', '--text', '--muted', '--cyan', '--green', '--amber', '--pink', '--violet'];
  return Object.fromEntries(vars.map((v) => [v, styles.getPropertyValue(v).trim()]));
};

const sampleRows = [
  { id: 'TST-01', title: 'DBMS Normalization & Indexing', subject: 'DBMS', accuracy: '88%', status: 'Pass', duration: '42m' },
  { id: 'TST-02', title: 'Operating Systems Concurrency', subject: 'OS', accuracy: '64%', status: 'Review', duration: '55m' },
  { id: 'TST-03', title: 'Graph Algorithms & DP', subject: 'DSA', accuracy: '45%', status: 'Fail', duration: '60m' },
];

export default function DesignSystem() {
  const [activeTab, setActiveTab] = useState('all');
  const [tokenValues, setTokenValues] = useState(() => readLiveTokens());

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setTokenValues(readLiveTokens());
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);
  const [modalOpen, setModalOpen] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [emailVal, setEmailVal] = useState('');
  const [subjectVal, setSubjectVal] = useState('DBMS');
  const { toast } = useToast();
  const confirm = useConfirm();

  const handleConfirmDemo = async () => {
    const ok = await confirm({
      title: 'Delete mock test',
      description: 'This permanently removes the test and its associated questions.',
      confirmLabel: 'Delete test',
      cancelLabel: 'Cancel',
      variant: 'danger',
    });
    toast({
      title: ok ? 'Confirmed deletion' : 'Action cancelled',
      description: ok ? 'The confirm dialog returned true.' : 'No changes were applied.',
      variant: ok ? 'bad' : 'info',
    });
  };

  return (
    <div className="min-h-screen bg-canvas text-ink py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-content mx-auto space-y-10">
        <PageHeader
          eyebrow="// step 2 / design system"
          title="IDE UI Component Library"
          description="Tokens, status color semantics, and accessible primitives for Placement Saathi. Switch between dark (default) and light using the theme toggle."
          breadcrumbs={[
            { label: 'home', to: '/' },
            { label: 'design-system' },
          ]}
          actions={
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-xs text-muted">theme</span>
              <ThemeToggle variant="inline" />
            </div>
          }
        />

        {/* 01. Surface & Status Color Semantics */}
        <section aria-labelledby="tokens-heading" className="space-y-4">
          <p id="tokens-heading" className="font-mono text-xs text-accent">
            // 01. color tokens and status semantics
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {surfaceTokens.map((t) => (
              <Card key={t.name} padding="sm" className="space-y-2">
                <div className={`h-12 w-full rounded-lg border border-line ${t.cls}`} />
                <div>
                  <p className="font-mono text-xs font-bold text-ink">{t.name}</p>
                  <p className="font-mono text-[11px] text-muted">{t.cssVar}</p>
                  <p className="font-mono text-[11px] text-muted">{tokenValues[t.cssVar] || 'active'}</p>
                </div>
              </Card>
            ))}
          </div>

          <Window filename="status.semantics">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {semanticTokens.map((s) => (
                <div
                  key={s.name}
                  className="bg-panel-2 border border-line rounded-lg p-3.5 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`w-3 h-3 rounded-full ${s.cls}`} aria-hidden="true" />
                    <Badge variant={s.badge}>{s.name.split(' ')[0]}</Badge>
                  </div>
                  <p className="font-mono text-xs font-bold text-ink">{s.name}</p>
                  <p className="font-sans text-xs text-muted">{s.meaning}</p>
                  <p className="font-mono text-[11px] text-muted mt-auto">
                    {s.cssVar}: {tokenValues[s.cssVar] || 'active'}
                  </p>
                </div>
              ))}
            </div>
          </Window>
        </section>

        {/* 02. Typography, Stat, Progress & Avatar */}
        <section aria-labelledby="type-heading" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Window filename="typography.spec" className="lg:col-span-7">
            <p id="type-heading" className="font-mono text-xs text-accent mb-4">
              // 02. space grotesk + jetbrains mono
            </p>
            <div className="space-y-4 divide-y divide-line">
              <div>
                <p className="font-mono text-xs text-muted mb-1">Display / Space Grotesk 700</p>
                <p className="font-sans text-3xl sm:text-4xl font-bold tracking-tight text-ink">
                  Rehearse the interview. Practise what you are weak at.
                </p>
              </div>
              <div className="pt-4">
                <p className="font-mono text-xs text-muted mb-1">Heading &amp; Body / Space Grotesk</p>
                <h2 className="font-sans text-xl font-bold text-ink">Topic strength analysis</h2>
                <p className="font-sans text-sm text-muted mt-1">
                  Plain sentence case copy with 1px line borders and calm contrast across dark and light modes.
                </p>
              </div>
              <div className="pt-4">
                <p className="font-mono text-xs text-muted mb-1">Data &amp; Labels / JetBrains Mono</p>
                <p className="font-mono text-xs tabular-nums text-ink">
                  TIME LEFT 14:52 · SCORE 45/50 · ACCURACY 90.0%
                </p>
              </div>
            </div>
          </Window>

          <Window filename="metrics.panel" className="lg:col-span-5">
            <div className="grid grid-cols-2 border border-line rounded-lg bg-panel-2 divide-x divide-line mb-5">
              <div className="p-4">
                <Stat label="Tests taken" value="14" sublabel="3 this week" icon={FileText} />
              </div>
              <div className="p-4">
                <Stat label="Accuracy" value="84%" sublabel="Above target" icon={Flame} tone="good" />
              </div>
            </div>

            <div className="space-y-3 mb-5">
              <Progress label="Arrays" value={80} variant="good" statusText="8/10 strong" statusVariant="good" />
              <Progress label="Trees" value={50} variant="warn" statusText="5/10 average" statusVariant="warn" />
              <Progress label="Dynamic programming" value={20} variant="bad" statusText="2/10 weak" statusVariant="bad" />
            </div>

            <div className="pt-4 border-t border-line flex items-center gap-3">
              <Avatar name="Ananya Sharma" size="sm" status="good" />
              <Avatar name="Rohan Verma" size="md" status="warn" />
              <Avatar name="Priya Nair" size="lg" status="bad" />
              <Avatar name="Dev" size="xl" />
            </div>
          </Window>
        </section>

        {/* 03. Buttons, Badges, Tabs & Tooltips */}
        <section aria-labelledby="controls-heading" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-7 space-y-4">
            <p id="controls-heading" className="font-mono text-xs text-accent">
              // 03. buttons
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <Button variant="primary" icon={ArrowRight}>Primary action</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger" icon={Trash2}>Danger</Button>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-line">
              <Button size="sm">Small</Button>
              <Button size="md">Medium</Button>
              <Button size="lg">Large</Button>
              <Button size="icon" variant="secondary" aria-label="Add question">
                <Plus className="w-4 h-4" />
              </Button>
              <Button isLoading>Saving</Button>
              <Button disabled>Disabled</Button>
            </div>
          </Card>

          <Card className="lg:col-span-5 space-y-4">
            <p className="font-mono text-xs text-accent">// 04. badges, tabs, tooltips</p>
            <div className="flex flex-wrap gap-2">
              <Badge variant="neutral">Neutral</Badge>
              <Badge variant="accent">Primary</Badge>
              <Badge variant="good">Easy · Strong</Badge>
              <Badge variant="warn">Medium · Marked</Badge>
              <Badge variant="bad">Hard · Missing</Badge>
              <Badge variant="info">Info</Badge>
            </div>
            <div className="pt-3 border-t border-line">
              <Tabs
                value={activeTab}
                onChange={setActiveTab}
                items={[
                  { value: 'all', label: 'All tests', icon: BookOpen },
                  { value: 'coding', label: 'Coding', icon: Code2 },
                  { value: 'mcq', label: 'MCQ', icon: Terminal },
                ]}
              />
            </div>
            <div className="pt-3 border-t border-line flex items-center gap-4">
              <Tooltip content="Shortcut: Ctrl + Enter" position="top">
                <Button size="sm" variant="secondary">Hover or focus</Button>
              </Tooltip>
              <span className="font-mono text-xs text-muted">
                tab: <span className="text-accent">{activeTab}</span>
              </span>
            </div>
          </Card>
        </section>

        {/* 05. Form Controls */}
        <Window filename="form.controls">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-5">
            <Input
              label="Email address"
              type="email"
              placeholder="student@college.edu"
              value={emailVal}
              onChange={(e) => setEmailVal(e.target.value)}
              hint="Use your college placement email."
            />
            <Input
              label="Password"
              type={showPass ? 'text' : 'password'}
              defaultValue="secret123"
              endIcon={showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              onEndIconClick={() => setShowPass((v) => !v)}
              endIconLabel={showPass ? 'Hide password' : 'Show password'}
            />
            <Input
              label="LeetCode username"
              defaultValue="bad handle"
              error="Username cannot contain spaces."
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Select
              label="Subject"
              value={subjectVal}
              onChange={(e) => setSubjectVal(e.target.value)}
            >
              <option value="DBMS">DBMS — Database Management</option>
              <option value="OS">OS — Operating Systems</option>
              <option value="CN">CN — Computer Networks</option>
              <option value="DSA">DSA — Data Structures</option>
            </Select>
            <Textarea
              label="Job description"
              rows={3}
              placeholder="Paste role requirements here..."
            />
          </div>
        </Window>

        {/* 06. Table, Overlays & States */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Assessment</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead numeric>Accuracy</TableHead>
                  <TableHead numeric>Time</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sampleRows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-mono text-xs text-muted">{row.id}</TableCell>
                    <TableCell className="font-medium">{row.title}</TableCell>
                    <TableCell><Badge variant="info">{row.subject}</Badge></TableCell>
                    <TableCell numeric>{row.accuracy}</TableCell>
                    <TableCell numeric>{row.duration}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          row.status === 'Pass' ? 'good' : row.status === 'Review' ? 'warn' : 'bad'
                        }
                      >
                        {row.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <Card featured className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-mono text-xs text-accent mb-1">// overlays</p>
                <p className="font-sans text-sm text-muted">
                  Test Modal, ConfirmDialog, and semantic Toast notifications.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => setModalOpen(true)}>
                  Open modal
                </Button>
                <Button size="sm" variant="danger" onClick={handleConfirmDemo}>
                  Confirm dialog
                </Button>
                <Button
                  size="sm"
                  icon={Check}
                  onClick={() =>
                    toast({
                      title: 'Answer saved',
                      description: 'Question 04 synced to attempt state.',
                      variant: 'good',
                    })
                  }
                >
                  Trigger toast
                </Button>
              </div>
            </Card>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <Card className="space-y-2.5">
              <Skeleton className="h-3.5 w-1/3" />
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-3.5 w-full" />
            </Card>
            <EmptyState
              icon={Search}
              eyebrow="// no results"
              title="No experiences found"
              description="Clear your search filter or submit a new interview story."
              actionLabel="Reset filters"
              onAction={() => toast({ title: 'Filters reset', variant: 'info' })}
            />
          </div>
        </section>

        {/* 07. Loading, Error & Prose Preview */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-4">
            <LoadingSpinner fullScreen={false} message="Syncing test bank..." />
            <Window filename="runtime.error">
              <div className="flex items-center gap-2 text-bad font-mono text-xs mb-1.5">
                <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                <span>error boundary preview</span>
              </div>
              <p className="font-sans text-xs text-muted">
                Global ErrorBoundary uses the same window frame with stack details and a primary reload trigger.
              </p>
            </Window>
          </div>

          <Window filename="notes.md" className="lg:col-span-8">
            <div className="prose-ide">
              <h2>Normalization quick check</h2>
              <p>
                Ensure every non-prime attribute in <code>3NF</code> depends solely on the candidate key.
              </p>
              <pre>
                <code>{`SELECT student_id, AVG(accuracy) AS avg_acc\nFROM results\nGROUP BY student_id;`}</code>
              </pre>
            </div>
          </Window>
        </section>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        filename="summary.dialog"
        title="Mock test summary"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setModalOpen(false)}>
              Close
            </Button>
            <Button size="sm" onClick={() => setModalOpen(false)}>
              Continue
            </Button>
          </>
        }
      >
        <p className="font-sans text-sm text-muted">
          Modals reuse the IDE window bar, 1px line border, Escape key dismissal, and cyan focus rings.
        </p>
      </Modal>
    </div>
  );
}
