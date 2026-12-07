import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileCheck,
  FileText,
  Upload,
} from 'lucide-react';
import api from '../../services/api';
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  Skeleton,
  Textarea,
  Window,
  useToast,
} from '../../components/ui';

const ResumeScan = () => {
  const { toast } = useToast();
  const [file, setFile] = useState(null);
  const [jobDescription, setJobDescription] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (selected && selected.type === 'application/pdf') {
      setFile(selected);
      setError('');
    } else {
      console.error(e.target.files);
      setError('Select a valid PDF file.');
      toast({
        title: 'Invalid file type',
        description: 'Only PDF resumes are supported.',
        variant: 'bad',
      });
    }
  };

  const handleScan = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Resume PDF file is required.');
      return;
    }

    setLoading(true);
    setError('');
    const formData = new FormData();
    formData.append('resume', file);
    if (jobDescription) formData.append('jobDescription', jobDescription);

    try {
      const res = await api.post('/resume/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(res.data.data);
      toast({
        title: 'Resume scan complete',
        description: `ATS match score: ${res.data.data?.score ?? 0}%`,
        variant: 'good',
      });
    } catch (err) {
      console.error(err);
      const msg = err.response?.data?.error || 'Failed to analyze resume. Try again.';
      setError(msg);
      toast({
        title: 'Scan failed',
        description: msg,
        variant: 'bad',
      });
    } finally {
      setLoading(false);
    }
  };

  const stepperItems = [
    {
      num: '01',
      label: 'upload pdf',
      status: file ? 'good' : 'accent',
      detail: file ? file.name : 'select resume',
    },
    {
      num: '02',
      label: 'job description',
      status: jobDescription.trim() ? 'good' : file ? 'accent' : 'neutral',
      detail: jobDescription.trim() ? 'jd attached' : 'optional',
    },
    {
      num: '03',
      label: 'report',
      status: result ? 'good' : loading ? 'warn' : 'neutral',
      detail: result ? `${result.score}% match` : loading ? 'analyzing' : 'pending',
    },
  ];

  const scoreTone =
    result?.score >= 80
      ? { text: 'text-good', stroke: 'var(--green)', badge: 'good' }
      : result?.score >= 50
      ? { text: 'text-warn', stroke: 'var(--amber)', badge: 'warn' }
      : { text: 'text-bad', stroke: 'var(--pink)', badge: 'bad' };

  const circumference = 440;
  const ringOffset = result ? circumference - (circumference * result.score) / 100 : circumference;

  return (
    <div className="max-w-content mx-auto px-4 sm:px-6 py-8 space-y-6">
      <PageHeader
        eyebrow="// ats.scanner"
        title="ATS Resume Scanner"
        description="Upload a PDF resume and optionally paste a target job description to audit keyword match and gaps."
        breadcrumbs={[
          { label: 'dashboard', to: '/dashboard' },
          { label: 'resume' },
        ]}
      />

      {/* 3-Step Stepper */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" aria-label="Scan progress">
        {stepperItems.map((step) => (
          <div
            key={step.num}
            className="bg-panel border border-line rounded-xl px-4 py-3 flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="font-mono text-xs text-muted">
                <span className="text-accent mr-1.5">{step.num}</span>
                {step.label}
              </p>
              <p className="font-mono text-xs text-ink truncate mt-0.5">{step.detail}</p>
            </div>
            <Badge variant={step.status}>
              {step.status === 'good' ? 'done' : step.status === 'warn' ? 'running' : step.status === 'accent' ? 'active' : 'wait'}
            </Badge>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Input Window */}
        <Window filename="resume.input" className="lg:col-span-6">
          <form onSubmit={handleScan} className="space-y-5">
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-muted mb-1.5">
                Resume PDF
              </p>
              <div
                className={`relative border border-dashed rounded-xl p-7 text-center transition-colors ${
                  file
                    ? 'border-accent bg-accent-soft'
                    : 'border-line bg-panel-2 hover:border-accent'
                }`}
              >
                <input
                  type="file"
                  accept=".pdf"
                  onChange={handleFileChange}
                  aria-label="Upload PDF resume"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                {file ? (
                  <div className="flex flex-col items-center gap-1.5">
                    <div className="w-10 h-10 rounded-lg border border-accent bg-panel flex items-center justify-center text-accent mb-1">
                      <FileCheck className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <p className="font-sans text-sm font-bold text-ink break-all">
                      {file.name}
                    </p>
                    <p className="font-mono text-xs text-muted">
                      {(file.size / 1024 / 1024).toFixed(2)} MB · click to replace
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1.5">
                    <div className="w-10 h-10 rounded-lg border border-line bg-panel flex items-center justify-center text-muted mb-1">
                      <Upload className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <p className="font-sans text-sm font-medium text-ink">
                      Click to upload PDF
                    </p>
                    <p className="font-mono text-xs text-muted">
                      or drag and drop your resume here
                    </p>
                  </div>
                )}
              </div>
            </div>

            <Textarea
              label="Job description (optional)"
              rows={6}
              placeholder="Paste the target role description to check specific keyword matches..."
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
            />

            {error && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-bad-soft border border-bad text-bad font-mono text-xs flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <Button
              type="submit"
              isLoading={loading}
              className="w-full"
            >
              {loading ? 'Analyzing resume...' : 'Scan resume'}
            </Button>
          </form>
        </Window>

        {/* Right: Report Window */}
        <Window
          filename="ats.report"
          className="lg:col-span-6"
          headerRight={
            result && (
              <Badge variant={scoreTone.badge}>{result.score}% match</Badge>
            )
          }
        >
          {loading ? (
            <div className="space-y-5 py-4">
              <div className="flex justify-center">
                <Skeleton className="w-40 h-40 rounded-full" />
              </div>
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : result ? (
            <div className="space-y-6">
              <div className="flex flex-col items-center text-center pt-2">
                <p className="font-mono text-xs uppercase tracking-wider text-muted mb-3">
                  ATS match score
                </p>
                <div className="relative w-40 h-40 flex items-center justify-center">
                  <span className={`font-mono text-4xl font-bold tabular-nums ${scoreTone.text}`}>
                    {result.score}%
                  </span>
                  <svg className="absolute inset-0 w-full h-full -rotate-90" aria-hidden="true">
                    <circle
                      cx="80"
                      cy="80"
                      r="70"
                      fill="none"
                      stroke="var(--line)"
                      strokeWidth="8"
                    />
                    <circle
                      cx="80"
                      cy="80"
                      r="70"
                      fill="none"
                      stroke={scoreTone.stroke}
                      strokeWidth="8"
                      strokeDasharray={circumference}
                      strokeDashoffset={ringOffset}
                      strokeLinecap="round"
                      className="transition-all duration-500 ease-out"
                    />
                  </svg>
                </div>
              </div>

              <div className="border-l-2 border-info bg-panel-2 rounded-r-lg p-4">
                <p className="font-mono text-xs text-info mb-1">// feedback</p>
                <p className="font-sans text-sm text-ink leading-relaxed">
                  {result.feedback}
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-good inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    matched keywords ({result.matchedKeywords.length})
                  </span>
                </div>
                {result.matchedKeywords.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {result.matchedKeywords.map((kw, i) => (
                      <Badge key={`${kw}-${i}`} variant="good">
                        {kw}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="font-mono text-xs text-muted">
                    No target keywords matched yet.
                  </p>
                )}
              </div>

              <div className="space-y-2.5 pt-2 border-t border-line">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-bad inline-flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    missing keywords ({result.missingKeywords.length})
                  </span>
                </div>
                {result.missingKeywords.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {result.missingKeywords.map((kw, i) => (
                      <Badge key={`${kw}-${i}`} variant="bad">
                        {kw}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="font-mono text-xs text-good">
                    No critical keywords missing.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <EmptyState
              icon={FileText}
              eyebrow="// awaiting pdf"
              title="Ready to analyze"
              description="Upload your resume PDF on the left and click Scan resume to inspect keyword coverage."
            />
          )}
        </Window>
      </div>
    </div>
  );
};

export default ResumeScan;
