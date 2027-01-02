import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Badge, Button, Card, Input, useToast } from '../../shared/ui';

function AuthNotice() {
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning-soft/50 p-3 text-xs text-amber-200">
      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
      <p className="leading-relaxed">
        <strong>Visual preview only:</strong> Authentication, Argon2id password hashing, HttpOnly
        sessions, and CSRF protection will be wired in <strong>Phase 2</strong>. Submitting this
        form does not create a session or store credentials.
      </p>
    </div>
  );
}

export function LoginPage() {
  const { push } = useToast();

  return (
    <div className="mx-auto flex w-full max-w-md flex-col px-4 py-12 sm:py-20">
      <Card className="flex flex-col gap-5 p-6">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-xl font-semibold text-text-primary">Sign in to DevFlow</h1>
            <Badge tone="warning">Phase 2</Badge>
          </div>
          <p className="text-sm text-text-secondary">
            Access your personal developer workflow workspace.
          </p>
        </div>

        <AuthNotice />

        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            push({
              tone: 'info',
              title: 'Authentication not enabled yet',
              description: 'Sign-in will be connected to the API in Phase 2.',
            });
          }}
        >
          <Input label="Email" type="email" placeholder="you@example.com" autoComplete="email" />
          <Input
            label="Password"
            type="password"
            placeholder="Enter password"
            autoComplete="current-password"
          />
          <Button type="submit" size="lg" className="w-full">
            Sign in (Phase 2)
          </Button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
          <Link to="/forgot-password" className="hover:text-text-primary underline">
            Forgot password?
          </Link>
          <Link to="/register" className="hover:text-text-primary underline">
            Create an account
          </Link>
        </div>
      </Card>
    </div>
  );
}

export function RegisterPage() {
  const { push } = useToast();

  return (
    <div className="mx-auto flex w-full max-w-md flex-col px-4 py-12 sm:py-20">
      <Card className="flex flex-col gap-5 p-6">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-xl font-semibold text-text-primary">Create your workspace</h1>
            <Badge tone="warning">Phase 2</Badge>
          </div>
          <p className="text-sm text-text-secondary">
            One private workspace for your projects, tasks, and automations.
          </p>
        </div>

        <AuthNotice />

        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            push({
              tone: 'info',
              title: 'Registration not enabled yet',
              description: 'Account creation and email verification begin in Phase 2.',
            });
          }}
        >
          <Input label="Full name" type="text" placeholder="Your name" autoComplete="name" />
          <Input label="Email" type="email" placeholder="you@example.com" autoComplete="email" />
          <Input
            label="Password"
            type="password"
            placeholder="Minimum 12 characters"
            autoComplete="new-password"
            hint="Passwords will be hashed server-side with Argon2id in Phase 2."
          />
          <Button type="submit" size="lg" className="w-full">
            Create account (Phase 2)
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

export function AuthPlaceholderPage({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col px-4 py-12 sm:py-20">
      <Card className="flex flex-col gap-4 p-6">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-xl font-semibold text-text-primary">{title}</h1>
          <Badge tone="warning">Phase 2</Badge>
        </div>
        <p className="text-sm text-text-secondary">{description}</p>
        <AuthNotice />
        <Link to="/login">
          <Button variant="secondary" className="w-full">
            Back to sign in
          </Button>
        </Link>
      </Card>
    </div>
  );
}
