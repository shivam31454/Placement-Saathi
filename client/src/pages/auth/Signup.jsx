import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, UserPlus } from 'lucide-react';
import useAuthStore from '../../store/useAuthStore';
import { Button, Input, ThemeToggle, Window } from '../../components/ui';

const Signup = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const { register, isLoading, error } = useAuthStore();
  const navigate = useNavigate();

  const { name, email, password } = formData;

  const onChange = (e) => {
    const { name: fieldName, value } = e.target;
    setFormData((prev) => ({ ...prev, [fieldName]: value }));
    if (fieldErrors[fieldName]) {
      setFieldErrors((prev) => ({ ...prev, [fieldName]: '' }));
    }
  };

  const validate = () => {
    const nextErrors = {};
    if (!name.trim()) {
      nextErrors.name = 'Enter your full name.';
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!password || password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }
    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    const result = await register(formData);
    if (result.success) {
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      <header aria-label="Auth topbar" className="h-[60px] border-b border-line bg-panel px-4 sm:px-6 flex items-center justify-between">
        <Link
          to="/"
          className="font-mono text-base font-bold text-ink flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
        >
          <span className="text-accent">&gt;_</span>
          <span>placement-saathi</span>
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle variant="inline" />
          <Link to="/login">
            <Button variant="secondary" size="sm">
              Sign in
            </Button>
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-content w-full mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 min-[900px]:grid-cols-12 gap-8 items-center">
        <section className="hidden min-[900px]:flex min-[900px]:col-span-6 flex-col gap-5">
          <div>
            <p className="font-mono text-xs text-accent mb-2">// workspace.init</p>
            <h1 className="font-sans text-3xl lg:text-4xl font-bold tracking-tight text-ink">
              Build a focused preparation loop.
            </h1>
            <p className="font-sans text-base text-muted mt-3 max-w-md">
              Create your account to link LeetCode, practice weak topics, scan resumes against job descriptions, and rehearse interviews.
            </p>
          </div>

          <Window filename="saathi.setup">
            <div className="font-mono text-sm leading-relaxed space-y-2 text-ink">
              <p>
                <span className="text-good">$</span> saathi init --track placements
              </p>
              <p className="text-muted">01. link leetcode history for weak-topic targets</p>
              <p className="text-muted">02. run timed mcq and coding rounds</p>
              <p className="text-muted">03. practice voice mock interviews with replay</p>
              <p className="text-accent pt-1">ready when you are.</p>
            </div>
          </Window>
        </section>

        <section className="min-[900px]:col-span-6 w-full max-w-md mx-auto">
          <Window filename="auth.signup">
            <div className="mb-6">
              <h2 className="font-sans text-2xl font-bold text-ink tracking-tight">
                Create account
              </h2>
              <p className="font-sans text-sm text-muted mt-1">
                Start tracking your placement preparation.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 p-3 rounded-lg bg-bad-soft border border-bad text-bad font-mono text-xs flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={onSubmit} noValidate className="space-y-4">
              <Input
                label="Full name"
                type="text"
                placeholder="Aman Kumar"
                name="name"
                value={name}
                onChange={onChange}
                error={fieldErrors.name}
                autoComplete="name"
                required
              />

              <Input
                label="Email address"
                type="email"
                placeholder="name@example.com"
                name="email"
                value={email}
                onChange={onChange}
                error={fieldErrors.email}
                autoComplete="email"
                required
              />

              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                placeholder="At least 6 characters"
                name="password"
                value={password}
                onChange={onChange}
                error={fieldErrors.password}
                autoComplete="new-password"
                required
                endIcon={
                  showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )
                }
                endIconLabel={showPassword ? 'Hide password' : 'Show password'}
                onEndIconClick={() => setShowPassword((prev) => !prev)}
              />

              <Button
                type="submit"
                isLoading={isLoading}
                icon={UserPlus}
                className="w-full"
              >
                Create account
              </Button>
            </form>

            <p className="mt-6 pt-4 border-t border-line font-sans text-sm text-muted text-center">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-mono text-xs text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
              >
                Sign in
              </Link>
            </p>
          </Window>
        </section>
      </main>
    </div>
  );
};

export default Signup;
