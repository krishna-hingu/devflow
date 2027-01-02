import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import type { AuthMessageResponse, SessionResponse } from '@devflow/contracts';
import { ApiClientError, apiFetch } from '../../shared/api/client';
import { Badge, Button, Card, Input, useToast } from '../../shared/ui';
import { useAuth } from './authContextDef';

function FormErrorBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-danger/35 bg-danger-soft/60 p-3 text-xs text-red-200"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
      <p>{message}</p>
    </div>
  );
}

function getSafeNextPath(raw: string | null): string {
  if (raw && raw.startsWith('/app')) {
    return raw;
  }
  return '/app/today';
}

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const { setSessionData } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const response = await apiFetch<SessionResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setSessionData(response.data);
      push({ tone: 'success', title: 'Signed in', description: 'Welcome back to DevFlow.' });
      if (response.data.workspace && !response.data.workspace.onboardedAt) {
        navigate('/onboarding', { replace: true });
      } else {
        navigate(getSafeNextPath(searchParams.get('next')), { replace: true });
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to sign in right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col px-4 py-12 sm:py-20">
      <Card className="flex flex-col gap-5 p-6">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-xl font-semibold text-text-primary">Sign in to DevFlow</h1>
          <p className="text-sm text-text-secondary">
            Access your personal developer workflow workspace.
          </p>
        </div>

        <FormErrorBanner message={error} />

        <form className="flex flex-col gap-4" onSubmit={(e) => void handleSubmit(e)}>
          <Input
            label="Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
          />
          <Input
            label="Password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            autoComplete="current-password"
          />
          <Button type="submit" size="lg" loading={submitting} className="w-full">
            Sign in
          </Button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
          <Link to="/forgot-password" className="underline hover:text-text-primary">
            Forgot password?
          </Link>
          <Link to="/register" className="underline hover:text-text-primary">
            Create an account
          </Link>
        </div>
      </Card>
    </div>
  );
}

export function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const { setSessionData } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();

  const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (password.length < 12) {
      setError('Password must be at least 12 characters.');
      return;
    }
    setSubmitting(true);
    try {
      const response = await apiFetch<SessionResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, timezone: browserTz }),
      });
      setSessionData(response.data);
      push({
        tone: 'success',
        title: 'Account created',
        description: 'Check your email sink logs for the verification link.',
      });
      navigate('/onboarding', { replace: true });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to create account right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col px-4 py-12 sm:py-20">
      <Card className="flex flex-col gap-5 p-6">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-xl font-semibold text-text-primary">Create your workspace</h1>
          <p className="text-sm text-text-secondary">
            One private workspace for your projects, tasks, and automations.
          </p>
        </div>

        <FormErrorBanner message={error} />

        <form className="flex flex-col gap-4" onSubmit={(e) => void handleSubmit(e)}>
          <Input
            label="Full name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            autoComplete="name"
          />
          <Input
            label="Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
          />
          <Input
            label="Password"
            type="password"
            required
            minLength={12}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 12 characters"
            autoComplete="new-password"
            hint="Hashed server-side with Argon2id."
          />
          <Button type="submit" size="lg" loading={submitting} className="w-full">
            Create account
          </Button>
        </form>

        <p className="text-center text-xs text-text-secondary">
          Already have an account?{' '}
          <Link to="/login" className="text-text-primary underline">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const response = await apiFetch<AuthMessageResponse>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setSentMessage(response.data.message);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to send reset link.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col px-4 py-12 sm:py-20">
      <Card className="flex flex-col gap-5 p-6">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-xl font-semibold text-text-primary">Forgot password</h1>
          <p className="text-sm text-text-secondary">
            Enter your email and we will send a single-use reset link if an account exists.
          </p>
        </div>

        <FormErrorBanner message={error} />

        {sentMessage ? (
          <div className="flex items-start gap-2 rounded-lg border border-success/30 bg-success-soft/50 p-3 text-xs text-green-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
            <p>{sentMessage}</p>
          </div>
        ) : (
          <form className="flex flex-col gap-4" onSubmit={(e) => void handleSubmit(e)}>
            <Input
              label="Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
            />
            <Button type="submit" size="lg" loading={submitting} className="w-full">
              Send reset link
            </Button>
          </form>
        )}

        <Link to="/login" className="text-center text-xs text-text-secondary underline">
          Back to sign in
        </Link>
      </Card>
    </div>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const [token, setToken] = useState(searchParams.get('token') ?? '');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { refreshSession } = useAuth();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (newPassword.length < 12) {
      setError('Password must be at least 12 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch<AuthMessageResponse>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, newPassword }),
      });
      await refreshSession();
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col px-4 py-12 sm:py-20">
      <Card className="flex flex-col gap-5 p-6">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-xl font-semibold text-text-primary">Reset password</h1>
          <p className="text-sm text-text-secondary">
            All existing sessions will be signed out after your password is updated.
          </p>
        </div>

        <FormErrorBanner message={error} />

        {done ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-2 rounded-lg border border-success/30 bg-success-soft/50 p-3 text-xs text-green-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
              <p>Password updated. You can now sign in with your new password.</p>
            </div>
            <Link to="/login">
              <Button className="w-full">Go to sign in</Button>
            </Link>
          </div>
        ) : (
          <form className="flex flex-col gap-4" onSubmit={(e) => void handleSubmit(e)}>
            <Input
              label="Reset token"
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste token from reset link"
            />
            <Input
              label="New password"
              type="password"
              required
              minLength={12}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 12 characters"
              autoComplete="new-password"
            />
            <Button type="submit" size="lg" loading={submitting} className="w-full">
              Update password
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const [token, setToken] = useState(searchParams.get('token') ?? '');
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const { refreshSession } = useAuth();

  const handleVerify = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setStatus('idle');
    setMessage(null);
    try {
      const response = await apiFetch<AuthMessageResponse>('/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ token }),
      });
      await refreshSession();
      setStatus('success');
      setMessage(response.data.message);
    } catch (err) {
      setStatus('error');
      setMessage(err instanceof ApiClientError ? err.message : 'Unable to verify email.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col px-4 py-12 sm:py-20">
      <Card className="flex flex-col gap-5 p-6">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-xl font-semibold text-text-primary">Verify email</h1>
          {status === 'success' && <Badge tone="success">Verified</Badge>}
        </div>
        <p className="text-sm text-text-secondary">
          Confirm your email address using the single-use verification link from the email sink.
        </p>

        {status === 'error' && <FormErrorBanner message={message} />}
        {status === 'success' && message && (
          <div className="flex items-start gap-2 rounded-lg border border-success/30 bg-success-soft/50 p-3 text-xs text-green-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
            <p>{message}</p>
          </div>
        )}

        {status !== 'success' ? (
          <form className="flex flex-col gap-4" onSubmit={(e) => void handleVerify(e)}>
            <Input
              label="Verification token"
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste verification token"
            />
            <Button type="submit" size="lg" loading={submitting} className="w-full">
              Verify email
            </Button>
          </form>
        ) : (
          <Link to="/app/today">
            <Button className="w-full">Open workspace</Button>
          </Link>
        )}
      </Card>
    </div>
  );
}
